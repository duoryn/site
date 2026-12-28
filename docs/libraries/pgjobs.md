---
title: Background jobs in PostgreSQL
group: Background work
summary: A queue of work in a database table, for programs that run on several machines.
module: pgjobs, jobrules
hidden: jobPause, newJob, slotJob, lastSlot, jobTimeout, jobReason
guide: Jobs in PostgreSQL
---

A job is a small piece of work that is kept until it is done, such as a mail to send. Here the jobs stand in a table of a PostgreSQL database, so several machines can share the work. A program on one machine needs no database: [Background jobs](/docs/libraries/jobs) keeps them in a file, with functions of the same names.

| You want | Use |
| --- | --- |
| Make the table | `createJobs` |
| Add work | `addJob` |
| Do the next piece of work | `takeJob`, then `finishJob` |
| Do something every night | `scheduleJob` |

Every example needs a running server. It expects the address in the variable `DATABASE_URL` of the environment and the table from `createJobs`.

## Prepare

### createJobs
Make the table for the jobs, unless it is there already.
Words: create table, setup, migration, install, schema, init

Call it once when the program starts. Many queues with different names can share the table `duoryn_jobs`. The field `table` of the queue names another one.

```duoryn check
use pgjobs
use postgres

fn main() uses env, connect, files, clock, random, console {
    let mails = JobQueue { db: postgresAt(environment("DATABASE_URL")?)?, name: "mail" }
    createJobs(mails)?
    print("the queue is ready")
}
```

```edges
use postgres
uses connect, files, clock, random
var mails = JobQueue { db: postgresAt("postgres://ada@127.0.0.1:1/shop")?, name: "mail" }
> createJobs(mails)
# No server answers at this address.
= Err("connection refused: 127.0.0.1:1")
> mails.table = "mail jobs"
  createJobs(mails)
# A name has letters, digits and `_`, and no digit at its start.
= Err("invalid name of a table: mail jobs")
> mails.table = "shop.mail_jobs"
  createJobs(mails)
# A schema in front of the name is fine. It has to exist already.
= Err("connection refused: 127.0.0.1:1")
> mails.table = ""
  createJobs(mails)
= Err("invalid name of a table: ")
> createJobs("mail")
x E206  wrong arguments to createJobs: got (Text), it is declared as fn createJobs(queue: JobQueue) -> Result<Bool>
```

## Add work

### addJob
Keep one piece of work until it is done.
Words: enqueue, queue, add task, background, push, async, later, delay, send mail

The payload is a text. `toJson` makes one from a record, and `fromJson` reads it later. `runAt` starts a job later. While a job with the same `key` waits or runs, `addJob` adds nothing and returns the id of that job.
[Job](#type-Job) lists all its fields.

```duoryn check
use pgjobs
use postgres

fn main() uses env, connect, files, clock, random, console {
    let mails = JobQueue { db: postgresAt(environment("DATABASE_URL")?)?, name: "mail" }
    addJob(mails, Job { payload: toJson("ada@example.org") })?
    let tomorrow = unixMillis() + 86400000
    let id = addJob(mails, Job { payload: toJson("bo@example.org"), key: "reminder 17", runAt: tomorrow })?
    print("reminder " + id)
}
```

A server adds the job, answers at once, and does the work beside its answers.

```duoryn check
use http
use pgjobs
use postgres

const MAILS: Result<JobQueue> uses env = mails()

fn mails() -> Result<JobQueue> uses env {
    return Ok(JobQueue { db: postgresAt(environment("DATABASE_URL")?)?, name: "mail" })
}

fn handle(_req: Request) -> Response uses env, connect, files, clock, random, console {
    match accept("ada@example.org") {
        Ok(_id) { return jsonResponse(202, toJson("accepted")) }
        Err(reason) {
            eprint(reason)
            return jsonResponse(500, toJson("try again later"))
        }
    }
}

fn accept(address: Text) -> Result<Text> uses env, connect, files, clock, random { return addJob(MAILS?, Job { payload: toJson(address) }) }

fn send(job: Job) -> Result<Bool> uses console {
    print("mail to " + fromJson<Text>(job.payload)?)
    return Ok(true)
}

// The result is false when no job is due.
fn sendNext() -> Result<Bool> uses env, connect, files, clock, random, console {
    let queue = MAILS?
    match takeJob(queue)? {
        Some(job) { return finishJob(queue, job, send(job)) }
        None { return Ok(false) }
    }
}

fn work() uses env, connect, files, clock, random, console {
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

fn main() uses net, env, connect, files, clock, random, console {
    createJobs(MAILS?)?
    listen(8080)?
    runEvery(1000, work)
    serveHttp(handle, 8)
}
```

```edges
use postgres
uses connect, files, clock, random
var mails = JobQueue { db: postgresAt("postgres://ada@127.0.0.1:1/shop")?, name: "mail" }
> addJob(mails, Job { payload: toJson("ada@example.org") })
= Err("connection refused: 127.0.0.1:1")
> addJob(mails, toJson("ada@example.org"))
# The payload stands in a `Job`.
x E206  wrong arguments to addJob: got (JobQueue, Text), it is declared as fn addJob(queue: JobQueue, job: Job) -> Result<Text>
> addJob(mails, Job { key: "reminder 17" })
x E210  missing field payload of Job
> addJob("mail", Job { payload: "17" })
x E206  wrong arguments to addJob: got (Text, Job), it is declared as fn addJob(queue: JobQueue, job: Job) -> Result<Text>
> mails.db.timeoutMillis = 0
  addJob(mails, Job { payload: "17" })
= Err("expected timeoutMillis from 1 to 3600000, found 0")
```

### addJobs
Keep many pieces of work with one statement.
Words: bulk, batch, enqueue many, list of jobs, newsletter

The ids have the order of the jobs.

```duoryn check
use pgjobs
use postgres

fn main() uses env, connect, files, clock, random, console {
    let mails = JobQueue { db: postgresAt(environment("DATABASE_URL")?)?, name: "mail" }
    let people = ["ada@example.org", "bo@example.org", "cy@example.org"]
    let ids = addJobs(mails, people.map(to => Job { payload: toJson(to) }))?
    print(ids.len, "mails are waiting")
}
```

```edges
use postgres
uses connect, files, clock, random
var mails = JobQueue { db: postgresAt("postgres://ada@127.0.0.1:1/shop")?, name: "mail" }
> addJobs(mails, [])
# Without a job it does not even connect.
= Ok([])
> addJobs(mails, [Job { payload: "17" }])
= Err("connection refused: 127.0.0.1:1")
> addJobs(mails, [Job { payload: "17" }, Job { payload: "18", runAt: -1 }])
# One wrong job, and none of them is added.
= Err("expected runAt in Unix milliseconds of at most 13 digits, found -1")
> addJobs(mails, [Job { payload: "x".repeat(1048577) }])
# 1 MiB is the most. Keep larger data elsewhere and give the job its name.
= Err("the payload of a job has 1048577 bytes, and maxBytes of its queue allows 1048576")
> addJobs(mails, [Job { payload: "17", key: "k".repeat(1001) }])
= Err("the key of a job has at most 1000 bytes, found 1001")
> addJobs(mails, [Job { payload: "17", id: "mail/17" }])
= Err("the id of a job has at most 100 bytes without a slash or a quote, found \"mail/17\"")
> mails.name = ""
  addJobs(mails, [Job { payload: "17" }])
= Err("a queue needs a name")
> addJobs(mails, ["17", "18"])
x E206  wrong arguments to addJobs: got (JobQueue, List<Text>), it is declared as fn addJobs(queue: JobQueue, jobs: List<Job>) -> Result<List<Text>>
```

### addJobOn, wakeJobs
Add a job in the same transaction as your other changes.
Words: transaction, atomic, outbox, together, commit, wake, notify

So there is never an order without its mail, and no mail without an order. The first value is the number from `pgBegin`. After the commit, `wakeJobs` starts the waiting function of `runEvery` on this machine at once. After `addJob` you do not need it.

```duoryn check
use pgjobs
use postgres

fn main() uses env, connect, files, clock, random, console {
    let mails = JobQueue { db: postgresAt(environment("DATABASE_URL")?)?, name: "mail" }
    let id = pgBegin(mails.db)?
    let result = order(id, mails, "tea")
    pgFinish(id, mails.db)
    print("order with the job " + result?)
    wakeJobs(mails)
}

fn order(id: Int, mails: JobQueue, item: Text) -> Result<Text> uses connect, files, clock, random {
    pgQueryOn(id, mails.db, "begin", [])?
    pgQueryOn(id, mails.db, "insert into orders (item) values ($1)", [Some(item)])?
    let job = addJobOn(id, mails, Job { payload: toJson(item) })?
    pgQueryOn(id, mails.db, "commit", [])?
    return Ok(job)
}
```

```edges
use postgres
uses connect, files, clock, random
var mails = JobQueue { db: postgresAt("postgres://ada@127.0.0.1:1/shop")?, name: "mail" }
> addJobOn(0, mails, Job { payload: "17" })
# 0 is no connection. The number comes from `pgBegin`.
= Err("connection is not open: 127.0.0.1:1")
> addJobOn(0, mails, Job { payload: "17", runAt: 99999999999999 })
# `runAt` is in milliseconds.
= Err("expected runAt in Unix milliseconds of at most 13 digits, found 99999999999999")
> mails.name = ""
  addJobOn(0, mails, Job { payload: "17" })
= Err("a queue needs a name")
> wakeJobs(mails)
  "nobody was waiting"
# It is no error when no function waits.
= "nobody was waiting"
```

### scheduleJob
Add a job each time a schedule comes up, once for all machines.
Words: cron, timer, every day, nightly, daily, weekly, recurring, repeat, time zone

The five parts are minute, hour, day of the month, month and day of the week, so `30 2 * * *` is every day at 02:30. One call is not enough: call it in the function of `runEvery`, in front of `takeJob`. All machines may do so, and only one of them adds the job. The result is `true` for the call that has added it.

```duoryn check
use pgjobs
use postgres

fn main() uses env, connect, files, clock, random, console {
    let mails = JobQueue { db: postgresAt(environment("DATABASE_URL")?)?, name: "mail" }
    if scheduleJob(mails, "30 2 * * *", "Europe/Berlin", Job { payload: toJson("nightly report") })? { print("the report is due") }
    match takeJob(mails)? {
        Some(job) { doneJob(mails, job)? }
        None { print("nothing to do") }
    }
}
```

```edges
use postgres
uses connect, files, clock, random
var mails = JobQueue { db: postgresAt("postgres://ada@127.0.0.1:1/shop")?, name: "mail" }
> scheduleJob(mails, "30 2 * * *", "UTC", Job { payload: "17" })
= Err("connection refused: 127.0.0.1:1")
> scheduleJob(mails, "every day", "UTC", Job { payload: "17" })
# `every day` is `0 0 * * *`: at 0:00 on each day.
= Err("a cron expression has five fields, not 2: every day")
> scheduleJob(mails, "30 2 * * *", Job { payload: "17" })
# The time zone belongs to every schedule, such as `"UTC"`.
x E206  wrong arguments to scheduleJob: got (JobQueue, Text, Job), it is declared as fn scheduleJob(queue: JobQueue, cron: Text, zone: Text, job: Job) -> Result<Bool>
> mails.name = ""
  scheduleJob(mails, "30 2 * * *", "UTC", Job { payload: "17" })
= Err("a queue needs a name")
```

## Do the work

Take a job, do its work, and report how it ended. A job can run twice when a machine stops between the work and the report. If the work only changes this database, `doneJobOn` prevents that.

### takeJob
Get the next piece of work, or `None` when nothing is due.
Words: dequeue, pop, worker, consume, next task, poll, skip locked, receive

No other machine gets the same job meanwhile. Report within `timeout`, 60 seconds unless you change it. After that the process ends without a message, and the job comes up again some seconds later.

```duoryn check
use pgjobs
use postgres

fn main() uses env, connect, files, clock, random, console {
    let mails = JobQueue { db: postgresAt(environment("DATABASE_URL")?)?, name: "mail" }
    match takeJob(mails)? {
        Some(job) {
            print("mail to " + fromJson<Text>(job.payload)? + ", attempt " + intText(job.attempt))
            doneJob(mails, job)?
        }
        None { print("nothing to do") }
    }
}
```

```edges
use postgres
uses connect, files, clock, random
var mails = JobQueue { db: postgresAt("postgres://ada@127.0.0.1:1/shop")?, name: "mail" }
> takeJob(mails)
= Err("connection refused: 127.0.0.1:1")
> mails.name = ""
  takeJob(mails)
# To take jobs, a queue needs its name.
= Err("a queue needs a name")
> mails.timeout = 0
  takeJob(mails)
= Err("expected a timeout of the queue from 1 to 86400000 ms, found 0")
> mails.timeout = 86400001
  takeJob(mails)
# One day at most. Call `keepJob` for longer work.
= Err("expected a timeout of the queue from 1 to 86400000 ms, found 86400001")
> takeJob(mails)?.payload
# The queue can be empty, so look with `match` first.
x E210  unknown field payload of Option<Job>, take the Option apart with match or getOr(value)
```

### finishJob
Report the result of the work, whether it went well or not.
Words: ack, acknowledge, complete, done, retry on error, result

Give it the `Result` of the function that did the work. After every `Ok` the job is gone, also after `Ok(false)`. After `Err` it comes up again later, or becomes a dead letter after the last attempt. A dead letter does not run any more and waits for a person.

```duoryn check
use pgjobs
use postgres

fn send(job: Job) -> Result<Bool> {
    let address = fromJson<Text>(job.payload)?
    if !address.contains("@") { return Err("no address: " + address) }
    return Ok(true)
}

fn main() uses env, connect, files, clock, random, console {
    let mails = JobQueue { db: postgresAt(environment("DATABASE_URL")?)?, name: "mail" }
    match takeJob(mails)? {
        Some(job) { finishJob(mails, job, send(job))? }
        None { print("nothing to do") }
    }
}
```

```edges
use postgres
uses connect, files, clock, random
let mails = JobQueue { db: postgresAt("postgres://ada@127.0.0.1:1/shop")?, name: "mail" }
let job = Job { payload: "17", id: "a", attempt: 1 }
> finishJob(mails, job, Ok(true))
= Err("connection refused: 127.0.0.1:1")
> finishJob(mails, job, Err("no address"))
# It needs its type, or give it the result of a function.
x E209  use Err<T>(message) outside a Result function
> finishJob(mails, job, Err<Bool>("no address"))
= Err("connection refused: 127.0.0.1:1")
> finishJob(mails, job, true)
x E206  wrong arguments to finishJob: got (JobQueue, Job, Bool), it is declared as fn finishJob<T>(queue: JobQueue, job: Job, outcome: Result<T>) -> Result<Bool>
```

### doneJob, failJob
Report success or failure yourself, without a `Result`.
Words: ack, nack, success, failure, error, retry, complete

`failJob` leads to the next attempt after a pause. The pause starts with `delay`, 10 seconds unless you change it, and doubles each time.

```duoryn check
use pgjobs
use postgres

fn main() uses env, connect, files, clock, random, console {
    let mails = JobQueue { db: postgresAt(environment("DATABASE_URL")?)?, name: "mail" }
    match takeJob(mails)? {
        Some(job) { if job.payload.contains("@") { doneJob(mails, job)? } else { failJob(mails, job, "no address")? } }
        None { print("nothing to do") }
    }
}
```

```edges
use postgres
uses connect, files, clock, random
let mails = JobQueue { db: postgresAt("postgres://ada@127.0.0.1:1/shop")?, name: "mail" }
let job = Job { payload: "17", id: "a", attempt: 1 }
> doneJob(mails, job)
# The job stays and runs again later, so its work can happen twice.
= Err("connection refused: 127.0.0.1:1")
> failJob(mails, job, "no address")
= Err("connection refused: 127.0.0.1:1")
> failJob(mails, job)
# The reason belongs to every failure.
x E206  wrong arguments to failJob: got (JobQueue, Job), it is declared as fn failJob(queue: JobQueue, job: Job, reason: Text) -> Result<Bool>
> doneJob(mails, job.id)
x E206  wrong arguments to doneJob: got (JobQueue, Text), it is declared as fn doneJob(queue: JobQueue, job: Job) -> Result<Bool>
```

### doneJobOn
End a job in the same transaction as the changes that it has made.
Words: exactly once, transaction, atomic, commit, idempotent

So the changes happen exactly once, even when the machine stops in the middle. The result is `false` when the job no longer belongs to this process. Then leave without `commit`, and `pgFinish` takes the changes back.

```duoryn check
use pgjobs
use postgres

fn main() uses env, connect, files, clock, random, console {
    let points = JobQueue { db: postgresAt(environment("DATABASE_URL")?)?, name: "points" }
    match takeJob(points)? {
        Some(job) {
            let id = pgBegin(points.db)?
            let result = give(id, points, job)
            pgFinish(id, points.db)
            print(result?)
        }
        None { print("nothing to do") }
    }
}

fn give(id: Int, points: JobQueue, job: Job) -> Result<Bool> uses connect, files, clock, random {
    let customer = fromJson<Text>(job.payload)?
    pgQueryOn(id, points.db, "begin", [])?
    pgQueryOn(id, points.db, "update customers set points = points + 10 where name = $1", [Some(customer)])?
    if !doneJobOn(id, points, job)? { return Err("somebody else has this job now") }
    pgQueryOn(id, points.db, "commit", [])?
    return Ok(true)
}
```

```edges
use postgres
uses connect, files, clock, random
let points = JobQueue { db: postgresAt("postgres://ada@127.0.0.1:1/shop")?, name: "points" }
let job = Job { payload: "17", id: "a", attempt: 1 }
> doneJobOn(0, points, job)
# 0 is no connection. The number comes from `pgBegin`.
= Err("connection is not open: 127.0.0.1:1")
> doneJobOn(points, job)
x E206  wrong arguments to doneJobOn: got (JobQueue, Job), it is declared as fn doneJobOn(id: Int, queue: JobQueue, job: Job) -> Result<Bool>
```

### retryJob
Report a failure and choose the time of the next attempt yourself.
Words: retry after, backoff, try again, reschedule, rate limit, 429

The time is in milliseconds since 1970, so add to `unixMillis()`. The attempt counts, but `retryJob` does not look at `attempts`. Compare `job.attempt` yourself to stop at some point.

```duoryn check
use pgjobs
use postgres

fn main() uses env, connect, files, clock, random, console {
    let mails = JobQueue { db: postgresAt(environment("DATABASE_URL")?)?, name: "mail" }
    match takeJob(mails)? {
        Some(job) { retryJob(mails, job, "the mail server is busy", unixMillis() + 60000)? }
        None { print("nothing to do") }
    }
}
```

```edges
use postgres
uses connect, files, clock, random
let mails = JobQueue { db: postgresAt("postgres://ada@127.0.0.1:1/shop")?, name: "mail" }
let job = Job { payload: "17", id: "a", attempt: 1 }
> retryJob(mails, job, "busy", unixMillis() + 60000)
= Err("connection refused: 127.0.0.1:1")
> retryJob(mails, job, "busy")
# The time belongs to it. `failJob` chooses one by itself.
x E206  wrong arguments to retryJob: got (JobQueue, Job, Text), it is declared as fn retryJob(queue: JobQueue, job: Job, reason: Text, runAt: Int) -> Result<Bool>
> retryJob(mails, job, unixMillis() + 60000, "busy")
x E206  wrong arguments to retryJob: got (JobQueue, Job, Int, Text), it is declared as fn retryJob(queue: JobQueue, job: Job, reason: Text, runAt: Int) -> Result<Bool>, intText(n) makes a Text
```

### dropJob
Give up on a job that can never succeed.
Words: dead letter, abort, reject, poison message, cancel, give up

It becomes a dead letter at once, without further attempts.

```duoryn check
use pgjobs
use postgres

fn main() uses env, connect, files, clock, random, console {
    let mails = JobQueue { db: postgresAt(environment("DATABASE_URL")?)?, name: "mail" }
    match takeJob(mails)? {
        Some(job) { dropJob(mails, job, "this customer is gone")? }
        None { print("nothing to do") }
    }
}
```

```edges
use postgres
uses connect, files, clock, random
let mails = JobQueue { db: postgresAt("postgres://ada@127.0.0.1:1/shop")?, name: "mail" }
let job = Job { payload: "17", id: "a", attempt: 1 }
> dropJob(mails, job, "this customer is gone")
= Err("connection refused: 127.0.0.1:1")
> dropJob(mails, job)
# The reason belongs to it, and `failedJobs` shows it later.
x E206  wrong arguments to dropJob: got (JobQueue, Job), it is declared as fn dropJob(queue: JobQueue, job: Job, reason: Text) -> Result<Bool>
```

### releaseJob
Give a job back untouched, as if nobody had taken it.
Words: put back, requeue, unlock, return, skip

The attempt does not count, and the job is due again at once.

```duoryn check
use pgjobs
use postgres

fn main() uses env, connect, files, clock, random, console {
    let mails = JobQueue { db: postgresAt(environment("DATABASE_URL")?)?, name: "mail" }
    match takeJob(mails)? {
        Some(job) { releaseJob(mails, job)? }
        None { print("nothing to do") }
    }
}
```

```edges
use postgres
uses connect, files, clock, random
let mails = JobQueue { db: postgresAt("postgres://ada@127.0.0.1:1/shop")?, name: "mail" }
> releaseJob(mails, Job { payload: "17", id: "a", attempt: 1 })
= Err("connection refused: 127.0.0.1:1")
> releaseJob(mails, "a")
# It takes the whole job, not only its id.
x E206  wrong arguments to releaseJob: got (JobQueue, Text), it is declared as fn releaseJob(queue: JobQueue, job: Job) -> Result<Bool>
```

### keepJob
Get the full time once more for a long piece of work.
Words: heartbeat, extend, timeout, lease, keep alive, long running

Without it, the process ends when one attempt takes longer than `timeout`. Call it after each part of the work. The result is `false` when the job no longer belongs to this process. Stop working on it then.

```duoryn check
use pgjobs
use postgres

fn main() uses env, connect, files, clock, random, console {
    let videos = JobQueue { db: postgresAt(environment("DATABASE_URL")?)?, name: "video" }
    match takeJob(videos)? {
        Some(job) {
            for part in 1..4 {
                print("part", part)
                if !keepJob(videos, job)? { return }
            }
            doneJob(videos, job)?
        }
        None { print("nothing to do") }
    }
}
```

```edges
use postgres
uses connect, files, clock, random
var videos = JobQueue { db: postgresAt("postgres://ada@127.0.0.1:1/shop")?, name: "video" }
let job = Job { payload: "17", id: "a", attempt: 1 }
> keepJob(videos, job)
= Err("connection refused: 127.0.0.1:1")
> keepJob(videos, job).getOr(false)
# After an error stop working as well. The job may belong to another one soon.
= false
> keepJob(videos, job, 60000)
# The time stands in the field `timeout` of the queue.
x E206  wrong arguments to keepJob: got (JobQueue, Job, Int), it is declared as fn keepJob(queue: JobQueue, job: Job) -> Result<Bool>
```

## Look after a queue

These four functions are for the people who run the program. A queue with the name `""` stands for all queues of the table here.

### countJobs
Count the jobs that wait, run or have failed.
Words: queue length, size, statistics, metrics, monitoring, how many

`due` counts those of the waiting jobs that could start now. `oldest` is the time since which the first of them could run, or 0.

```duoryn check
use pgjobs
use postgres

fn main() uses env, connect, files, clock, random, console {
    let mails = JobQueue { db: postgresAt(environment("DATABASE_URL")?)?, name: "mail" }
    let counts = countJobs(mails)?
    print("waiting " + intText(counts.waiting) + ", due " + intText(counts.due))
    print("running " + intText(counts.running) + ", failed " + intText(counts.failed))
}
```

```edges
use postgres
uses connect, files, clock, random
var mails = JobQueue { db: postgresAt("postgres://ada@127.0.0.1:1/shop")?, name: "mail" }
> countJobs(mails)
= Err("connection refused: 127.0.0.1:1")
> countJobs("mail")
x E206  wrong arguments to countJobs: got (Text), it is declared as fn countJobs(queue: JobQueue) -> Result<JobCounts>
> mails.table = "1st_jobs"
  countJobs(mails)
= Err("invalid name of a table: 1st_jobs")
> JobCounts {}
# The answer for an empty queue.
= {"waiting":0,"due":0,"running":0,"failed":0,"oldest":0}
```

### failedJobs
List the dead letters, the newest first.
Words: dead letter queue, errors, failures, list failed, inspect

Each one has its `payload`, the number of the last `attempt` and the `error`. The last value is the largest number of jobs that you want.

```duoryn check
use pgjobs
use postgres

fn main() uses env, connect, files, clock, random, console {
    let mails = JobQueue { db: postgresAt(environment("DATABASE_URL")?)?, name: "mail" }
    for job in failedJobs(mails, 100)? { print(job.id + ": " + job.error) }
}
```

```edges
use postgres
uses connect, files, clock, random
let mails = JobQueue { db: postgresAt("postgres://ada@127.0.0.1:1/shop")?, name: "mail" }
> failedJobs(mails, 100)
= Err("connection refused: 127.0.0.1:1")
> failedJobs(mails)
# The largest number belongs to it. A negative one counts as 0.
x E206  wrong arguments to failedJobs: got (JobQueue), it is declared as fn failedJobs(queue: JobQueue, limit: Int) -> Result<List<Job>>
```

### restartJob
Run a dead letter again, with all of its attempts.
Words: retry failed, replay, requeue, run again, redo

Use it after you have repaired the reason. The result is `false` when there is no dead letter with this id.

```duoryn check
use pgjobs
use postgres

fn main() uses env, connect, files, clock, random, console {
    let mails = JobQueue { db: postgresAt(environment("DATABASE_URL")?)?, name: "mail" }
    for job in failedJobs(mails, 100)? { if restartJob(mails, job.id)? { print("again: " + job.payload) } }
}
```

```edges
use postgres
uses connect, files, clock, random
let mails = JobQueue { db: postgresAt("postgres://ada@127.0.0.1:1/shop")?, name: "mail" }
> restartJob(mails, "a")
= Err("connection refused: 127.0.0.1:1")
> restartJob(mails, Job { payload: "17", id: "a" })
# It takes the id, here `job.id`.
x E206  wrong arguments to restartJob: got (JobQueue, Job), it is declared as fn restartJob(queue: JobQueue, id: Text) -> Result<Bool>, toJson(value) makes a Text
```

### removeJob
Take out a job that waits or has failed.
Words: delete, cancel, remove from queue, unschedule, discard

A job that runs right now stays, and the result is `false`.

```duoryn check
use pgjobs
use postgres

fn main() uses env, connect, files, clock, random, console {
    let mails = JobQueue { db: postgresAt(environment("DATABASE_URL")?)?, name: "mail" }
    let id = addJob(mails, Job { payload: toJson("ada@example.org"), runAt: unixMillis() + 3600000 })?
    if removeJob(mails, id)? { print("this mail is not sent") }
}
```

```edges
use postgres
uses connect, files, clock, random
let mails = JobQueue { db: postgresAt("postgres://ada@127.0.0.1:1/shop")?, name: "mail" }
> removeJob(mails, "a")
= Err("connection refused: 127.0.0.1:1")
> removeJob(mails, 17)
# The id is a text.
x E206  wrong arguments to removeJob: got (JobQueue, Int), it is declared as fn removeJob(queue: JobQueue, id: Text) -> Result<Bool>, intText(n) makes a Text
```
