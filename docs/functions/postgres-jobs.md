---
title: Background jobs in PostgreSQL
group: Data and queues
summary: A queue of work in a database table, for programs that run on several machines.
module: pgjobs
---

A job is a small piece of work that is kept until it is done, such as a mail to send. Here the jobs stand in a table of a PostgreSQL database, so several machines can share the work. A program on one machine needs no database: the topic Background jobs keeps them in a file, with functions of the same names.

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

## Add work

### addJob
Keep one piece of work until it is done.
Words: enqueue, queue, add task, background, push, async, later, delay, send mail

The payload is a text. `toJson` makes one from a record, and `fromJson` reads it later. `runAt` starts a job later. While a job with the same `key` waits or runs, `addJob` adds nothing and returns the id of that job.
The topic Background jobs shows all fields of a `Job`.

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
    print(intText(ids.len) + " mails are waiting")
}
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

### finishJob
Report the result of the work, whether it went well or not.
Words: ack, acknowledge, complete, done, retry on error, result

Give it the `Result` of the function that did the work. After `Ok` the job is gone. After `Err` it comes up again later, or becomes a dead letter after the last attempt. A dead letter does not run any more and waits for a person.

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
                print("part " + intText(part))
                if !keepJob(videos, job)? { return }
            }
            doneJob(videos, job)?
        }
        None { print("nothing to do") }
    }
}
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
