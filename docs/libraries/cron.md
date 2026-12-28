---
title: Schedules
group: Background work
summary: Read a cron expression and find its next time.
module: cron
guide: Schedules
---

```duoryn
use cron
use time

fn main() uses files, console {
    // At 9:30 from Monday to Friday, after noon of 24 December 2026.
    let schedule = parseCron("30 9 * * 1-5")?
    match nextRun(schedule, timeZone("UTC")?, 1798113600000) {
        Some(time) { print(isoTime(time)) }
        None { print("never") }
    }
}
```

```output
2026-12-25T09:30:00.000Z
```

## Schedules

A cron expression is a short text that says when something repeats. It has five fields with spaces between them:

| Field | Values | Example |
| --- | --- | --- |
| Minute | 0 to 59 | `*/15` is every 15 minutes |
| Hour | 0 to 23 | `8-18` is each hour from 8 to 18 |
| Day of the month | 1 to 31 | `1,15` is the 1st and the 15th |
| Month | 1 to 12, or `JAN` to `DEC` | `*` is every month |
| Day of the week | 0 to 7, or `SUN` to `SAT` | `MON-FRI`, and both 0 and 7 are Sunday |

These functions only calculate the times. To run work on a schedule, use `scheduleJob` from the module `jobs`.

### parseCron
Read a cron expression and check it.
Words: cron, crontab, schedule, repeat, every day, every monday, recurring

There are short forms as well: `@hourly`, `@daily`, `@weekly`, `@monthly` and `@yearly`.

```duoryn
use cron

fn main() {
    print(parseCron("30 9 * * MON-FRI").isOk())
    match parseCron("30 25 * * *") {
        Ok(_) { print("fine") }
        Err(reason) { print(reason) }
    }
}
```

```output
true
hour: 25 is not from 0 to 23
```

When you name both a day of the month and a day of the week, one of them is enough. `0 9 1 * MON` comes up on the 1st and on every Monday.

```edges
> parseCron("0 9 * * mon-fri").isOk()
# Upper and lower case do not matter.
= true
> parseCron("*/15 * * * *").isOk()
= true
> parseCron("0 9 * *")
= Err("a cron expression has five fields, not 4: 0 9 * *")
> parseCron("0 0 9 * * *")
# There is no field for seconds.
= Err("a cron expression has five fields, not 6: 0 0 9 * * *")
> parseCron("60 * * * *")
= Err("minute: 60 is not from 0 to 59")
> parseCron("0 24 * * *")
# Midnight is hour 0.
= Err("hour: 24 is not from 0 to 23")
> parseCron("0 9 0 * *")
= Err("day of the month: 0 is not from 1 to 31")
> parseCron("0 9 * * FRI-MON")
# Write `FRI,SAT,SUN,MON` instead.
= Err("day of the week: fri-mon runs backwards")
> parseCron("*/0 * * * *")
= Err("minute: the step must be a number from 1, not 0")
> parseCron("0 9 * * Monday")
= Err("day of the week: expected a number, not monday")
> parseCron("0 9 L * *")
= Err("day of the month: expected a number, not l")
> parseCron("@every 5m")
= Err("a cron expression has five fields, not 2: @every 5m")
> parseCron("")
= Err("a cron expression has five fields, not 0: ")
```

### nextRun
Find the next time at which a cron expression comes up.
Words: next execution, cron next, when does it run, schedule preview, upcoming

Give the last result as the third argument to get the time after it. `None` means never, as for 30 February.

```duoryn
use cron
use time

fn main() uses files, console {
    let berlin = timeZone("Europe/Berlin")?
    let cron = parseCron("30 9 * * MON-FRI")?
    var at = parseTime("2026-12-24T12:00:00Z")?
    for _ in 0..3 {
        at = nextRun(cron, berlin, at).getOr(0)
        print(localTime(berlin, at))
    }
}
```

```output
2026-12-25T09:30:00.000+01:00
2026-12-28T09:30:00.000+01:00
2026-12-29T09:30:00.000+01:00
```

```edges
let utc = Zone { name: "UTC" }
let start = parseTime("2026-12-24T09:00:00Z").getOr(0)
> isoTime(nextRun(parseCron("0 9 * * *")?, utc, start).getOr(0))
# A run at this very moment does not count, so the next one is tomorrow.
= "2026-12-25T09:00:00.000Z"
> isoTime(nextRun(parseCron("0 9 * * *")?, utc, start - 1).getOr(0))
= "2026-12-24T09:00:00.000Z"
> nextRun(parseCron("0 0 30 2 *")?, utc, start)
= None
> isoDate(nextRun(parseCron("0 0 29 2 *")?, utc, start).getOr(0))
= "2028-02-29"
> isoDate(nextRun(parseCron("0 0 13 * FRI")?, utc, start).getOr(0))
# This is every 13th and every Friday, not only Friday the 13th.
= "2026-12-25"
> isoDate(nextRun(parseCron("0 0 31 * *")?, utc, parseTime("2027-01-31")?).getOr(0))
# Months without a 31st are left out.
= "2027-03-31"
> isoTime(nextRun(parseCron("*/40 * * * *")?, utc, start + 2400000).getOr(0))
# The steps start again with each hour.
= "2026-12-24T10:00:00.000Z"
> nextRun("0 9 * * *", utc, start)
# The text has to go through `parseCron` first.
x E206  wrong arguments to nextRun: got (Text, Zone, Int), it is declared as fn nextRun(cron: Cron, zone: Zone, after: Int) -> Option<Int>
```
