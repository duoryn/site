---
title: Background jobs
group: Data and queues
summary: Work that must not delay an answer, or that has to survive a restart. The queue is a file.
module: jobs, jobrules
hidden: jobPause, newJob, slotJob, lastSlot, jobTimeout, jobReason
---

A job is a small piece of work that is kept on the disk until it is done, such as a mail to send. If it fails, it comes up again later. A job that has failed too often becomes a dead letter: it stays in the queue, does not run any more, and waits for a person. When several machines share the work, see the topic Background jobs in PostgreSQL instead.

| You want | Use |
| --- | --- |
| Add work | `addJob` |
| Do the next piece of work | `takeJob`, then `finishJob` |
| Do something every night | `scheduleJob` |
| See what went wrong | `failedJobs`, then `restartJob` |

## Add work

A `JobQueue` names a store file and a queue in it. The file is made with the first job. The fields `attempts`, `delay` and `timeout` say how often a job is tried, how long it waits after a failure, and how long one attempt may take.

### addJob
Keep one piece of work until it is done.
Words: enqueue, queue, add task, background, push, async, later, delay, send mail

The payload is a text. `toJson` makes one from a record, a text or a number, and `fromJson` reads it later. A plain `ada` is no JSON, so write `toJson("ada")`.

```duoryn
use jobs

record Mail { to: Text, subject: Text }

const MAILS = JobQueue { store: "shop.db", name: "mail" }

fn main() uses database, clock, random, console {
    let mail = Mail { to: "ada@example.org", subject: "Thank you" }
    addJob(MAILS, Job { payload: toJson(mail) })?
    print(countJobs(MAILS)?.waiting)
}
```

```output
1
```

`runAt` starts a job later. A `key` keeps the same work from being added twice: while a job with this key waits or runs, `addJob` adds nothing and returns the id of that job.

```duoryn
use jobs

const REMINDERS = JobQueue { store: "shop.db", name: "reminder" }

fn main() uses database, clock, random, console {
    let inAnHour = unixMillis() + 3600000
    let first = addJob(REMINDERS, Job { payload: "17", key: "order 17", runAt: inAnHour })?
    let second = addJob(REMINDERS, Job { payload: "17", key: "order 17", runAt: inAnHour })?
    print(first == second)
    let counts = countJobs(REMINDERS)?
    print(intText(counts.waiting) + " waiting, " + intText(counts.due) + " due now")
}
```

```output
true
1 waiting, 0 due now
```

```edges
uses database, clock, random, console
const MAILS = JobQueue { store: "shop.db", name: "mail" }
> addJob(MAILS, Job { payload: "1" })?.len
# The result is the id of the job.
= 36
> addJob(MAILS, Job { payload: "1" })? == addJob(MAILS, Job { payload: "1" })?
# Without a `key` the same work is added twice.
= false
> addJob(MAILS, Job { payload: "1", key: "a" })? == addJob(MAILS, Job { payload: "2", key: "a" })?
# The first job stays, with its payload 1.
= true
> addJob(MAILS, Job { payload: "1", key: "a" })?
  match takeJob(MAILS)? { Some(job) { doneJob(MAILS, job)? } None {} }
  addJob(MAILS, Job { payload: "1", key: "a" })?
  countJobs(MAILS)?.waiting
# After its end the key is free again.
= 1
> addJob(MAILS, Job { payload: "" }).isOk()
= true
> addJob(MAILS, Job { payload: "ada" })?
  fromJson<Text>("ada")
# Nobody checks the payload before the work begins. Write `toJson("ada")`.
= Err("invalid JSON at byte 0: expected a value")
> addJob(MAILS, Job { payload: "1", runAt: 5 })?
  countJobs(MAILS)?.due
# A time that has passed means now.
= 1
> addJob(MAILS, Job { payload: "1", runAt: -1 })
= Err("expected runAt in Unix milliseconds of at most 13 digits, found -1")
> addJob(JobQueue { store: "shop.db", name: "" }, Job { payload: "1" })
= Err("a queue needs a name")
> addJob(JobQueue { store: "no/shop.db", name: "mail" }, Job { payload: "1" })
= Err("its folder does not exist: no/shop.db")
> addJob(MAILS, Job { payload: "x".repeat(1048577) })
# Keep large data in a file, and only its name in the job.
= Err("the payload of a job has at most 1048576 bytes, found 1048577")
> addJob(MAILS, Job { payload: "1", id: "a/b" })
= Err("the id of a job has at most 100 bytes without a slash or a quote, found \"a/b\"")
> addJob(MAILS, "1")
# The payload stands in a Job: `Job { payload: "1" }`.
x E206  wrong arguments to addJob: got (JobQueue, Text), it is declared as fn addJob(queue: JobQueue, job: Job) -> Result<Text>
```

### addJobs
Keep many pieces of work at once.
Words: bulk, batch, enqueue many, list of jobs, newsletter

This is much quicker than one `addJob` after the other, because the disk has to write only once.

```duoryn
use jobs

const MAILS = JobQueue { store: "shop.db", name: "mail" }

fn main() uses database, clock, random, console {
    let people = ["ada@example.org", "bo@example.org", "cy@example.org"]
    let ids = addJobs(MAILS, people.map(to => Job { payload: toJson(to) }))?
    print(ids.len)
}
```

```output
3
```

```edges
uses database, clock, random, console
const MAILS = JobQueue { store: "shop.db", name: "mail" }
> addJobs(MAILS, [])
= Ok([])
> addJobs(MAILS, [Job { payload: "1" }, Job { payload: "2" }])?.len
= 2
> let ids = addJobs(MAILS, [Job { payload: "1", key: "a" }, Job { payload: "2", key: "a" }])?
  ids[0] == ids[1]
# Both have the same key, so there is only one job.
= true
> let _ = addJobs(MAILS, [Job { payload: "1" }, Job { payload: "2", runAt: -1 }])
  countJobs(MAILS)?.waiting
# One job is wrong, so none is added.
= 0
> addJobs(MAILS, [Job { payload: "1" }, Job { payload: "2", runAt: -1 }])
= Err("expected runAt in Unix milliseconds of at most 13 digits, found -1")
```

### jobEntry, wakeJobs
Keep a job together with your own data, so that neither exists without the other.
Words: transaction, atomic, outbox, dbBatch, wake, notify, signal

`jobEntry` stores nothing. It returns a key and a text, and you store both with `dbBatch` in the store of the queue. `wakeJobs` then starts the waiting function of `runEvery` at once. After `addJob` you do not need it.

```duoryn
use jobs

const MAILS = JobQueue { store: "shop.db", name: "mail" }

fn main() uses database, clock, random, console {
    let entry = jobEntry(MAILS, Job { payload: toJson("order 17") })?
    dbBatch(MAILS.store, ["order 17", entry.key], ["3 x tea", entry.text])?
    wakeJobs(MAILS)
    print(dbGet(MAILS.store, "order 17")?.getOr("no order"))
    print(countJobs(MAILS)?.waiting)
}
```

```output
3 x tea
1
```

```edges
uses database, clock, random, console
const MAILS = JobQueue { store: "shop.db", name: "mail" }
> let _ = jobEntry(MAILS, Job { payload: "1" })?
  countJobs(MAILS)?.waiting
# It stores nothing by itself.
= 0
> jobEntry(MAILS, Job { payload: "1", key: "a" })?.id
! a job with a key needs addJob
> jobEntry(JobQueue { store: "shop.db", name: "" }, Job { payload: "1" })?.id
! a queue needs a name
> let entry = jobEntry(MAILS, Job { payload: "1" })?
  dbPut(MAILS.store, entry.key, entry.text)?
  match takeJob(MAILS)? { Some(job) { job.id == entry.id } None { false } }
= true
> wakeJobs(MAILS)
  true
# It does not matter when nobody waits.
= true
```

### scheduleJob
Add a job each time a schedule comes up, such as every night at 02:30.
Words: cron, timer, every day, nightly, daily, weekly, recurring, repeat, time zone

The five parts of a schedule are minute, hour, day of the month, month and day of the week. A star stands for every value.

| Schedule | Comes up |
| --- | --- |
| `30 2 * * *` | Every day at 02:30 |
| `*/15 8-17 * * MON-FRI` | Every 15 minutes from 08:00 to 17:45, Monday to Friday |
| `0 6 1 * *` | At 06:00 on the first day of each month |
| `@hourly`, `@daily`, `@weekly`, `@monthly` | At the start of each |

One call is not enough. Call it again and again, in front of `takeJob`. The first call only notes the schedule. A later one returns `true` when the time has come and it has added the job.

```duoryn
use jobs

const REPORTS = JobQueue { store: "shop.db", name: "report" }

fn main() uses database, files, clock, random, console {
    print(scheduleJob(REPORTS, "0 0 1 1 *", "Europe/Berlin", Job { payload: "\"year\"" })?)
    match scheduleJob(REPORTS, "0 25 * * *", "Europe/Berlin", Job { payload: "\"day\"" }) {
        Ok(added) { print(added) }
        Err(reason) { print(reason) }
    }
}
```

```output
false
hour: 25 is not from 0 to 23
```

In a server, the function of `runEvery` does both.

```duoryn check
use http
use jobs

const REPORTS = JobQueue { store: "shop.db", name: "report" }

fn next() -> Result<Bool> uses database, files, clock, random, console {
    scheduleJob(REPORTS, "30 2 * * *", "Europe/Berlin", Job { payload: "\"day\"" })?
    match takeJob(REPORTS)? {
        Some(job) {
            print("report " + job.payload)
            return doneJob(REPORTS, job)
        }
        None { return Ok(false) }
    }
}

fn work() uses database, files, clock, random, console {
    match next() { Ok(_done) {} Err(reason) { eprint(reason) } }
}

fn handle(_req: Request) -> Response { return Response { body: "ready" } }

fn main() uses net, database, files, clock, random, console {
    listen(8080)?
    runEvery(1000, work)
    serveHttp(handle, 8)
}
```

```edges
uses database, files, clock, random, console
const REPORTS = JobQueue { store: "shop.db", name: "report" }
let job = Job { payload: "1" }
> scheduleJob(REPORTS, "@daily", "UTC", job)
# The first call only notes the schedule.
= Ok(false)
> scheduleJob(REPORTS, "0 2 * *", "UTC", job)
= Err("a cron expression has five fields, not 4: 0 2 * *")
> scheduleJob(REPORTS, "0 0 30 2 *", "UTC", job)
= Err("this schedule never comes up: 0 0 30 2 *")
> scheduleJob(REPORTS, "@daily", "Berlin", job)
= Err("unknown time zone: Berlin")
> scheduleJob(JobQueue { store: "shop.db", name: "" }, "@daily", "UTC", job)
= Err("a queue needs a name")
> scheduleJob(REPORTS, "@daily", "UTC", Job { payload: "1", runAt: 5 })
# The schedule decides about the time, `runAt` does not count.
= Ok(false)
```

## Do the work

Take a job, do its work, and report how it ended. A job can run twice when the machine stops between the work and the report. If that matters, give `job.id` to the receiver, so that it can recognize the second one.

### takeJob
Get the next piece of work, or `None` when nothing is due.
Words: dequeue, pop, worker, consume, next task, poll, receive

The job then belongs to this process. Report within `timeout`, 60 seconds unless you change it. After that the process ends without a message, and the job comes up again some seconds later.

```duoryn
use jobs

const MAILS = JobQueue { store: "shop.db", name: "mail" }

fn main() uses database, clock, random, console {
    addJob(MAILS, Job { payload: toJson("ada@example.org") })?
    match takeJob(MAILS)? {
        Some(job) {
            print("mail to " + fromJson<Text>(job.payload)? + ", attempt " + intText(job.attempt))
            doneJob(MAILS, job)?
        }
        None { print("nothing to do") }
    }
    print(takeJob(MAILS)?.isNone())
}
```

```output
mail to ada@example.org, attempt 1
true
```

A server does this beside its answers. `addJob` wakes the function `work`, so a job starts within some milliseconds.

```duoryn check
use http
use jobs

const MAILS = JobQueue { store: "shop.db", name: "mail" }

fn handle(_req: Request) -> Response uses database, clock, random, console {
    match addJob(MAILS, Job { payload: toJson("ada@example.org") }) {
        Ok(_id) { return jsonResponse(202, toJson("accepted")) }
        Err(reason) {
            eprint(reason)
            return jsonResponse(500, toJson("try again later"))
        }
    }
}

fn send(job: Job) -> Result<Bool> uses console {
    print("mail to " + fromJson<Text>(job.payload)?)
    return Ok(true)
}

// The result is false when no job is due.
fn sendNext() -> Result<Bool> uses database, clock, random, console {
    match takeJob(MAILS)? {
        Some(job) { return finishJob(MAILS, job, send(job)) }
        None { return Ok(false) }
    }
}

fn work() uses database, clock, random, console {
    while true {
        match sendNext() {
            Ok(more) { if !more { return } }
            Err(reason) {
                eprint(reason)
                return
            }
        }
    }
}

fn main() uses net, database, clock, random, console {
    listen(8080)?
    runEvery(1000, work)
    serveHttp(handle, 8)
}
```

```edges
uses database, clock, random, console
const MAILS = JobQueue { store: "shop.db", name: "mail" }
> takeJob(MAILS)?.isNone()
# A missing store is an empty queue.
= true
> addJob(MAILS, Job { payload: "1" })?
  match takeJob(MAILS)? { Some(job) { job.payload } None { "nothing" } }
= "1"
> addJob(MAILS, Job { payload: "1", runAt: unixMillis() + 60000 })?
  takeJob(MAILS)?.isNone()
= true
> addJob(MAILS, Job { payload: "1" })?
  let first = takeJob(MAILS)?
  let second = takeJob(MAILS)?
  [first.isSome(), second.isSome()]
# Nobody else gets the job while it runs.
= [true,false]
> addJob(MAILS, Job { payload: "1" })?
  takeJob(JobQueue { store: "shop.db", name: "Mail" })?.isNone()
# Another name is another queue.
= true
> takeJob(JobQueue { store: "shop.db", name: "" })?.isNone()
! a queue needs a name
> takeJob(JobQueue { store: "shop.db", name: "mail", timeout: 0 })?.isNone()
! expected a timeout of the queue from 1 to 86400000 ms, found 0
```

### finishJob
Report the result of the work, whether it went well or not.
Words: ack, acknowledge, complete, done, retry on error, result

Give it the `Result` of the function that did the work. After `Ok` the job is gone. After `Err` it comes up again later, or becomes a dead letter after the last attempt. Here `delay: 0` leaves out the pause between the attempts.

```duoryn
use jobs

const MAILS = JobQueue { store: "shop.db", name: "mail", attempts: 2, delay: 0 }

fn send(job: Job) -> Result<Bool> {
    let address = fromJson<Text>(job.payload)?
    if !address.contains("@") { return Err("no address: " + address) }
    return Ok(true)
}

fn main() uses database, clock, random, console {
    addJobs(MAILS, [Job { payload: toJson("ada@example.org") }, Job { payload: toJson("bo") }])?
    for _ in 0..3 {
        match takeJob(MAILS)? {
            Some(job) { finishJob(MAILS, job, send(job))? }
            None {}
        }
    }
    for job in failedJobs(MAILS, 10)? { print(intText(job.attempt) + " attempts, " + job.error) }
}
```

```output
2 attempts, no address: bo
```

```edges
uses database, clock, random, console
const MAILS = JobQueue { store: "shop.db", name: "mail", attempts: 1 }
fn next() -> Job uses database, clock, random {
    let _ = addJob(MAILS, Job { payload: "1" })
    match takeJob(MAILS) { Ok(found) { return found.getOr(Job { payload: "" }) } Err(_) { return Job { payload: "" } } }
}
> finishJob(MAILS, next(), Ok(true))
= Ok(true)
> finishJob(MAILS, next(), Ok(false))?
  countJobs(MAILS)?.failed
# Every `Ok` is a success, also `Ok(false)`.
= 0
> finishJob(MAILS, next(), parseInt("x"))?
  failedJobs(MAILS, 1)?[0].error
= "expected an Int, found \"x\""
> finishJob(MAILS, next(), true)
# It wants a Result, such as `Ok(true)`.
x E206  wrong arguments to finishJob: got (JobQueue, Job, Bool), it is declared as fn finishJob<T>(queue: JobQueue, job: Job, outcome: Result<T>) -> Result<Bool>
> let job = next()
  finishJob(MAILS, job, Ok(true))?
  finishJob(MAILS, job, Ok(true))
# The second report comes too late.
= Ok(false)
```

### doneJob, failJob
Report success or failure yourself, without a `Result`.
Words: ack, nack, success, failure, error, retry, complete

`failJob` leads to the next attempt after a pause. The pause starts with `delay`, 10 seconds unless you change it, and doubles each time.

```duoryn
use jobs

const PICTURES = JobQueue { store: "shop.db", name: "picture" }

fn main() uses database, clock, random, console {
    addJobs(PICTURES, [Job { payload: "\"cat.png\"" }, Job { payload: "\"dog.txt\"" }])?
    for _ in 0..2 {
        match takeJob(PICTURES)? {
            Some(job) { if job.payload.contains(".png") { doneJob(PICTURES, job)? } else { failJob(PICTURES, job, "not a picture")? } }
            None {}
        }
    }
    let counts = countJobs(PICTURES)?
    print(intText(counts.waiting) + " waiting, " + intText(counts.due) + " due now")
}
```

```output
1 waiting, 0 due now
```

```edges
uses database, clock, random, console
const MAILS = JobQueue { store: "shop.db", name: "mail", attempts: 2, delay: 0 }
fn next() -> Job uses database, clock, random {
    let _ = addJob(MAILS, Job { payload: "1" })
    match takeJob(MAILS) { Ok(found) { return found.getOr(Job { payload: "" }) } Err(_) { return Job { payload: "" } } }
}
> doneJob(MAILS, next())
= Ok(true)
> let job = next()
  doneJob(MAILS, job)?
  doneJob(MAILS, job)
= Ok(false)
> doneJob(MAILS, Job { payload: "1" })
# Only a job from `takeJob` can be reported.
= Ok(false)
> failJob(MAILS, next(), "no network")?
  countJobs(MAILS)?.waiting
# One attempt is left.
= 1
> failJob(MAILS, next(), "no network")?
  match takeJob(MAILS)? { Some(job) { job.error } None { "" } }
# The next attempt sees the last reason.
= "no network"
> failJob(MAILS, next(), "one")?
  match takeJob(MAILS)? { Some(job) { failJob(MAILS, job, "two")? } None {} }
  failedJobs(MAILS, 5)?.map(job => job.error)
# The second failure was the last attempt.
= ["two"]
> failJob(MAILS, next(), "")
= Ok(true)
```

### retryJob
Report a failure and choose the time of the next attempt yourself.
Words: retry after, backoff, try again, reschedule, rate limit, 429

Use it when the other side has told you when to come back. The time is in milliseconds since 1970, so add to `unixMillis()`. The attempt counts, but `retryJob` does not look at `attempts`. Compare `job.attempt` yourself to stop at some point.

```duoryn
use jobs

const MAILS = JobQueue { store: "shop.db", name: "mail" }

fn main() uses database, clock, random, console {
    addJob(MAILS, Job { payload: toJson("ada@example.org") })?
    match takeJob(MAILS)? {
        Some(job) { print(retryJob(MAILS, job, "the mail server is busy", unixMillis() + 60000)?) }
        None {}
    }
    print(countJobs(MAILS)?.due)
}
```

```output
true
0
```

```edges
uses database, clock, random, console
const MAILS = JobQueue { store: "shop.db", name: "mail", attempts: 1 }
fn next() -> Job uses database, clock, random {
    let _ = addJob(MAILS, Job { payload: "1" })
    match takeJob(MAILS) { Ok(found) { return found.getOr(Job { payload: "" }) } Err(_) { return Job { payload: "" } } }
}
> retryJob(MAILS, next(), "busy", 0)?
  match takeJob(MAILS)? { Some(job) { job.attempt } None { 0 } }
# A time that has passed means at once. `attempts: 1` does not stop it.
= 2
> retryJob(MAILS, next(), "busy", 60000)?
  countJobs(MAILS)?.due
# This is a moment in 1970. Add the pause to `unixMillis()`.
= 1
> retryJob(MAILS, next(), "busy", unixMillis() + 60000)?
  countJobs(MAILS)?.due
= 0
> retryJob(MAILS, Job { payload: "1" }, "busy", 0)
= Ok(false)
```

### dropJob
Give up on a job that can never succeed.
Words: dead letter, abort, reject, poison message, cancel, give up

It becomes a dead letter at once, without further attempts.

```duoryn
use jobs

const MAILS = JobQueue { store: "shop.db", name: "mail" }

fn main() uses database, clock, random, console {
    addJob(MAILS, Job { payload: toJson("nobody") })?
    match takeJob(MAILS)? {
        Some(job) { dropJob(MAILS, job, "this customer is gone")? }
        None {}
    }
    print(failedJobs(MAILS, 10)?[0].error)
}
```

```output
this customer is gone
```

```edges
uses database, clock, random, console
const MAILS = JobQueue { store: "shop.db", name: "mail" }
fn next() -> Job uses database, clock, random {
    let _ = addJob(MAILS, Job { payload: "1", key: "a" })
    match takeJob(MAILS) { Ok(found) { return found.getOr(Job { payload: "" }) } Err(_) { return Job { payload: "" } } }
}
> let job = next()
  dropJob(MAILS, job, "gone")?
  dropJob(MAILS, job, "gone")
= Ok(false)
> dropJob(MAILS, next(), "gone")?
  addJob(MAILS, Job { payload: "2", key: "a" })?
  countJobs(MAILS)?.waiting
# A dead letter gives its key free.
= 1
> dropJob(MAILS, next(), "x".repeat(5000))?
  failedJobs(MAILS, 1)?[0].error.len
# A long reason is cut off.
= 4003
> dropJob(MAILS, Job { payload: "1" }, "gone")
= Ok(false)
```

### releaseJob
Give a job back untouched, as if nobody had taken it.
Words: put back, requeue, unlock, return, skip

The attempt does not count. The job is due again at once, so do not take it again in the same loop.

```duoryn
use jobs

const MAILS = JobQueue { store: "shop.db", name: "mail" }

fn main() uses database, clock, random, console {
    addJob(MAILS, Job { payload: toJson("ada@example.org") })?
    for _ in 0..2 {
        match takeJob(MAILS)? {
            Some(job) {
                print("attempt " + intText(job.attempt))
                releaseJob(MAILS, job)?
            }
            None {}
        }
    }
}
```

```output
attempt 1
attempt 1
```

```edges
uses database, clock, random, console
const MAILS = JobQueue { store: "shop.db", name: "mail" }
fn next() -> Job uses database, clock, random {
    let _ = addJob(MAILS, Job { payload: "1" })
    match takeJob(MAILS) { Ok(found) { return found.getOr(Job { payload: "" }) } Err(_) { return Job { payload: "" } } }
}
> releaseJob(MAILS, next())?
  countJobs(MAILS)?.due
= 1
> let job = next()
  releaseJob(MAILS, job)?
  releaseJob(MAILS, job)
= Ok(false)
> let job = next()
  releaseJob(MAILS, job)?
  doneJob(MAILS, job)
# The job is no longer yours, so the report does not count.
= Ok(false)
```

### keepJob
Get the full time once more for a long piece of work.
Words: heartbeat, extend, timeout, lease, keep alive, long running

Without it, the process ends when one attempt takes longer than `timeout`. Call it after each part of the work. The result is `false` when the job no longer belongs to this process. Stop working on it then.

```duoryn
use jobs

const VIDEOS = JobQueue { store: "shop.db", name: "video", timeout: 2000 }

fn main() uses database, clock, random, console {
    addJob(VIDEOS, Job { payload: "\"holiday.mp4\"" })?
    match takeJob(VIDEOS)? {
        Some(job) {
            for part in 1..4 {
                sleepMillis(100)
                print("part " + intText(part) + ", still ours: " + toJson(keepJob(VIDEOS, job)?))
            }
            doneJob(VIDEOS, job)?
        }
        None {}
    }
}
```

```output
part 1, still ours: true
part 2, still ours: true
part 3, still ours: true
```

```edges
uses database, clock, random, console
const MAILS = JobQueue { store: "shop.db", name: "mail", timeout: 1000 }
fn next() -> Job uses database, clock, random {
    let _ = addJob(MAILS, Job { payload: "1" })
    match takeJob(MAILS) { Ok(found) { return found.getOr(Job { payload: "" }) } Err(_) { return Job { payload: "" } } }
}
> let job = next()
  for _ in 0..5 {
      sleepMillis(250)
      keepJob(MAILS, job)?
  }
  doneJob(MAILS, job)
# Together this takes longer than the timeout of 1000 ms.
= Ok(true)
> let job = next()
  doneJob(MAILS, job)?
  keepJob(MAILS, job)
= Ok(false)
> keepJob(MAILS, Job { payload: "1" })
= Ok(false)
```

## Look after a queue

These four functions are for the people who run the program. A queue with the name `""` stands for all queues of the store here.

### countJobs
Count the jobs that wait, run or have failed.
Words: queue length, size, statistics, metrics, monitoring, how many

`due` counts those of the waiting jobs that could start now. `oldest` is the time since which the first of them could run, or 0. If it is long ago, the work is too slow or has stopped.

```duoryn
use jobs

const MAILS = JobQueue { store: "shop.db", name: "mail" }

fn main() uses database, clock, random, console {
    addJobs(MAILS, [Job { payload: "1" }, Job { payload: "2" }, Job { payload: "3", runAt: unixMillis() + 60000 }])?
    let taken = takeJob(MAILS)?
    let counts = countJobs(MAILS)?
    print("waiting " + intText(counts.waiting) + ", due " + intText(counts.due))
    print("running " + intText(counts.running) + ", failed " + intText(counts.failed))
    print(taken.isSome())
}
```

```output
waiting 2, due 1
running 1, failed 0
true
```

```edges
uses database, clock, random, console
const MAILS = JobQueue { store: "shop.db", name: "mail" }
const ALL = JobQueue { store: "shop.db", name: "" }
> countJobs(MAILS)
# A queue without a store yet is empty.
= Ok({"waiting":0,"due":0,"running":0,"failed":0,"oldest":0})
> addJob(MAILS, Job { payload: "1" })?
  addJob(JobQueue { store: "shop.db", name: "report" }, Job { payload: "2" })?
  [countJobs(MAILS)?.waiting, countJobs(ALL)?.waiting]
# The empty name stands for all queues of the store.
= [1,2]
> addJob(MAILS, Job { payload: "1" })?
  match takeJob(MAILS)? { Some(job) { doneJob(MAILS, job)? } None {} }
  countJobs(MAILS)?
# Jobs that are done leave nothing behind.
= {"waiting":0,"due":0,"running":0,"failed":0,"oldest":0}
> countJobs(JobQueue { store: ".", name: "mail" })
= Err("expected a file, found a folder: .")
```

### failedJobs
List the dead letters, the newest first.
Words: dead letter queue, errors, failures, list failed, inspect

Each one has its `payload`, the number of the last `attempt` and the `error`.

```duoryn
use jobs

const MAILS = JobQueue { store: "shop.db", name: "mail", attempts: 1 }

fn main() uses database, clock, random, console {
    addJob(MAILS, Job { payload: toJson("ada@example.org") })?
    match takeJob(MAILS)? {
        Some(job) { failJob(MAILS, job, "the mailbox is full")? }
        None {}
    }
    for job in failedJobs(MAILS, 100)? { print(job.payload + ": " + job.error) }
}
```

```output
"ada@example.org": the mailbox is full
```

```edges
uses database, clock, random, console
const MAILS = JobQueue { store: "shop.db", name: "mail" }
fn fail(reason: Text) uses database, clock, random {
    let _ = addJob(MAILS, Job { payload: "1" })
    match takeJob(MAILS) { Ok(found) { let _ = dropJob(MAILS, found.getOr(Job { payload: "" }), reason) } Err(_) {} }
    sleepMillis(5)
}
> failedJobs(MAILS, 10)
= Ok([])
> fail("one")
  fail("two")
  failedJobs(MAILS, 10)?.map(job => job.error)
= ["two","one"]
> fail("one")
  fail("two")
  failedJobs(MAILS, 1)?.map(job => job.error)
= ["two"]
> fail("one")
  failedJobs(MAILS, 0)?.len
= 0
> fail("one")
  failedJobs(JobQueue { store: "shop.db", name: "" }, 10)?.map(job => job.name)
= ["mail"]
```

### restartJob
Run a dead letter again, with all of its attempts.
Words: retry failed, replay, requeue, run again, redo

Use it after you have repaired the reason. The result is `false` when there is no dead letter with this id.

```duoryn
use jobs

const MAILS = JobQueue { store: "shop.db", name: "mail", attempts: 1 }

fn main() uses database, clock, random, console {
    addJob(MAILS, Job { payload: toJson("ada@example.org") })?
    match takeJob(MAILS)? {
        Some(job) { failJob(MAILS, job, "no network")? }
        None {}
    }
    for job in failedJobs(MAILS, 100)? { print(restartJob(MAILS, job.id)?) }
    let counts = countJobs(MAILS)?
    print(intText(counts.failed) + " failed, " + intText(counts.waiting) + " waiting")
}
```

```output
true
0 failed, 1 waiting
```

```edges
uses database, clock, random, console
const MAILS = JobQueue { store: "shop.db", name: "mail" }
> restartJob(MAILS, "nobody")
= Ok(false)
> let id = addJob(MAILS, Job { payload: "1" })?
  restartJob(MAILS, id)
# It still waits and has not failed.
= Ok(false)
> let id = addJob(MAILS, Job { payload: "1" })?
  match takeJob(MAILS)? { Some(job) { dropJob(MAILS, job, "gone")? } None {} }
  restartJob(MAILS, id)?
  restartJob(MAILS, id)
= Ok(false)
> let id = addJob(MAILS, Job { payload: "1" })?
  match takeJob(MAILS)? { Some(job) { dropJob(MAILS, job, "gone")? } None {} }
  restartJob(MAILS, id)?
  match takeJob(MAILS)? { Some(job) { job.attempt } None { 0 } }
# The attempts count from the start again.
= 1
```

### removeJob
Take out a job that waits or has failed.
Words: delete, cancel, remove from queue, unschedule, discard

A job that runs right now stays, and the result is `false`.

```duoryn
use jobs

const REMINDERS = JobQueue { store: "shop.db", name: "reminder" }

fn main() uses database, clock, random, console {
    let id = addJob(REMINDERS, Job { payload: "17", runAt: unixMillis() + 3600000 })?
    print(removeJob(REMINDERS, id)?)
    print(removeJob(REMINDERS, id)?)
}
```

```output
true
false
```

```edges
uses database, clock, random, console
const MAILS = JobQueue { store: "shop.db", name: "mail" }
> removeJob(MAILS, "nobody")
= Ok(false)
> let id = addJob(MAILS, Job { payload: "1" })?
  let _ = takeJob(MAILS)?
  removeJob(MAILS, id)
# It runs right now.
= Ok(false)
> let id = addJob(MAILS, Job { payload: "1" })?
  match takeJob(MAILS)? { Some(job) { dropJob(MAILS, job, "gone")? } None {} }
  removeJob(MAILS, id)
= Ok(true)
> let id = addJob(MAILS, Job { payload: "1", key: "a" })?
  removeJob(MAILS, id)?
  addJob(MAILS, Job { payload: "1", key: "a" })? == id
# The key was free again, so this is a new job.
= false
> let id = addJob(MAILS, Job { payload: "1" })?
  removeJob(JobQueue { store: "shop.db", name: "report" }, id)
= Ok(false)
```
