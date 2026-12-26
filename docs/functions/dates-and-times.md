---
title: Dates and times
group: Programs
summary: Show, read and calculate dates, work with time zones and repeat things on a schedule.
module: time, cron
---

A moment in time is an Int: the milliseconds since the start of 1970 in UTC, the common time of the world without summer time. `unixMillis()` gives the present moment. The module `time` turns such a number into a date and back.

| You want | Use |
| --- | --- |
| The date of today as a text | `isoDate(unixMillis())` |
| Read a date from a text | `parseTime("2026-12-24")?` |
| The year, the month or the hour | `moment(millis).year` |
| 30 days later | `millis + 30 * 86400000` |
| The time on the clocks of a city | `localTime(timeZone("Europe/Berlin")?, millis)` |

A program that asks for the present time needs the permission `clock`, as in `fn main() uses clock, console`. The examples here use a fixed moment, so that you see the same result.

## Show a time

### isoDate
Write the date of a moment as a text, such as 2026-12-24.
Words: format date, today, current date, date to string, strftime, year month day

The date is the one in UTC. Dates in this form also sort correctly as texts.

```duoryn
use time

fn main() {
    let ordered = 1798102800000
    print("Ordered on " + isoDate(ordered))
}
```

```output
Ordered on 2026-12-24
```

This is how you get the date of today:

```duoryn
use time

fn main() uses clock, console {
    let today = isoDate(unixMillis())
    print(today.len)
    print(today > "2026-01-01")
}
```

```output
10
true
```

### isoTime
Write date and time of a moment as a text, such as 2026-12-24T09:00:00.000Z.
Words: timestamp, now, format time, iso 8601, datetime to string, log time

The `Z` at the end says that the time is UTC. Other programs can read this form, so use it in files, logs and JSON.

```duoryn
use time

fn main() {
    print(isoTime(1798102800000))
    print(isoTime(0))
}
```

```output
2026-12-24T09:00:00.000Z
1970-01-01T00:00:00.000Z
```

### moment
Split a moment into year, month, day, hour, minute, second and milli.
Words: get year, get month, get day, hour, minute, date parts, gmtime, calendar

Months and days count from 1, so 12 is December. All values are in UTC.

```duoryn
use time

fn main() {
    let m = moment(1798102800000)
    print(m.year)
    print(m.month)
    print(intText(m.day) + "." + intText(m.month) + ".")
    print(intText(m.hour) + ":" + intText(m.minute).padStart(2, "0"))
}
```

```output
2026
12
24.12.
9:00
```

### weekday
Find the day of the week, from 0 for Sunday to 6 for Saturday.
Words: day of week, monday, sunday, weekend, day name

```duoryn
use time

const DAYS: List<Text> = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]

fn main() {
    let christmas = parseTime("2026-12-24")?
    print(DAYS[weekday(christmas)])
}
```

```output
Thursday
```

## Make a time

### parseTime
Read a date, or a date with a time, from a text.
Words: string to date, parse date, strptime, read date, iso 8601, from text

A date alone means midnight in UTC. A time needs `Z` for UTC or an offset such as `+01:00` at its end. The form is always year, month, day.

```duoryn
use time

fn main() {
    print(parseTime("2026-12-24")?)
    print(isoTime(parseTime("2026-12-24T18:30:00+01:00")?))
}
```

```output
1798070400000
2026-12-24T17:30:00.000Z
```

A date that does not exist and a time without `Z` or an offset are errors.

```duoryn
use time

fn main() {
    for text in ["2026-02-30", "2026-12-24 18:30", "24.12.2026"] {
        match parseTime(text) {
            Ok(millis) { print(millis) }
            Err(reason) { print(reason) }
        }
    }
}
```

```output
the date 2026-02-30 does not exist
expected Z or an offset such as +01:00 at the end of "2026-12-24 18:30"
expected a time such as 2026-12-22T16:34:05Z, found "24.12.2026"
```

### momentMillis
Turn year, month, day and time into a moment.
Words: make date, create date, new date, mktime, timegm, date from numbers

Only the year is needed in a `Moment`. Everything that you leave out stands at its start: month 1, day 1 and midnight.

```duoryn
use time

fn main() {
    let start = momentMillis(Moment { year: 2026, month: 12, day: 24, hour: 9 })?
    print(start)
    print(isoTime(start))
    print(momentMillis(Moment { year: 2026, month: 2, day: 30 }).isErr())
}
```

```output
1798102800000
2026-12-24T09:00:00.000Z
true
```

## Calculate

A moment is a number, so `+`, `-` and `<` work on it. An hour has 3600000 milliseconds and a day 86400000.

```text
later = now + 2 * 3600000
days = (end - start) / 86400000
```

### addMonths
Go some calendar months forward or back.
Words: next month, add month, subtract month, one year later, subscription, due date, monthly

Months have different lengths, so you cannot do this with a fixed number of days. In a month that is too short, the result is its last day. For a year, add 12 months.

```duoryn
use time

fn main() {
    let start = parseTime("2026-01-31")?
    print(isoDate(addMonths(start, 1)))
    print(isoDate(addMonths(start, 12)))
    print(isoDate(addMonths(start, -1)))
}
```

```output
2026-02-28
2027-01-31
2025-12-31
```

Count from the first date each time. If you add one month to 28 February, you get 28 March and not 31 March.

### daysInMonth
Find out how many days a month has.
Words: leap year, last day of month, end of month, february, month length

```duoryn
use time

fn main() {
    print(daysInMonth(2026, 2))
    print(daysInMonth(2028, 2))
    let leapYear = daysInMonth(2100, 2) == 29
    print(leapYear)
}
```

```output
28
29
false
```

## Time zones

The clocks of a place differ from UTC by an offset, which can change twice a year for summer time. Keep moments as numbers, and use a zone only to show a time or to read what a person means.

### timeZone
Load the rules for the clocks of a place, such as Europe/Berlin.
Words: timezone, tz, local time, summer time, daylight saving, dst, tzdata, city

This reads a file of the system, so it needs the permission `files`. If your system has no such files, install the package `tzdata`. Keep the zone in a constant when you need it often.

```duoryn
use time

const TOKYO: Result<Zone> uses files = timeZone("Asia/Tokyo")

fn main() uses files, console {
    let zone = TOKYO?
    print(localTime(zone, 1798102800000))
    print(timeZone("Europe/Atlantis").isErr())
}
```

```output
2026-12-24T18:00:00.000+09:00
true
```

### localTime
Write the local date and time of a place as a text.
Words: format local time, show time in timezone, convert timezone, utc to local

The end of the text shows how far the clocks are ahead of UTC.

```duoryn
use time

fn main() uses files, console {
    let start = parseTime("2026-07-01T12:00:00Z")?
    for name in ["Europe/Berlin", "America/New_York", "Asia/Kolkata"] {
        print(localTime(timeZone(name)?, start))
    }
}
```

```output
2026-07-01T14:00:00.000+02:00
2026-07-01T08:00:00.000-04:00
2026-07-01T17:30:00.000+05:30
```

### localMoment
Split a moment into the year, month, day and hour that clocks in a place show.
Words: local hour, local date, localtime, get hour in timezone, opening hours

```duoryn
use time

fn main() uses files, console {
    let berlin = timeZone("Europe/Berlin")?
    let m = localMoment(berlin, parseTime("2026-12-24T08:05:00Z")?)
    print(intText(m.hour) + ":" + intText(m.minute).padStart(2, "0"))
    if m.hour >= 9 && m.hour < 18 { print("the shop is open") }
}
```

```output
9:05
the shop is open
```

### localMillis
Find the moment at which clocks in a place show a date and time.
Words: local to utc, appointment, meeting time, mktime, convert timezone

Use this when somebody types a time and means the clock on the wall.

```duoryn
use time

fn main() uses files, console {
    let berlin = timeZone("Europe/Berlin")?
    let meeting = localMillis(berlin, Moment { year: 2026, month: 7, day: 1, hour: 9 })?
    print(isoTime(meeting))
}
```

```output
2026-07-01T07:00:00.000Z
```

Two hours of the year are special. When the clocks go back, one hour occurs twice, and you get the first one. When they go forward, one hour is left out, and a time inside of it moves one hour on.

```duoryn
use time

fn main() uses files, console {
    let berlin = timeZone("Europe/Berlin")?
    let missing = localMillis(berlin, Moment { year: 2026, month: 3, day: 29, hour: 2, minute: 30 })?
    print(localTime(berlin, missing))
}
```

```output
2026-03-29T03:30:00.000+02:00
```

### addLocalDays
Go some days forward or back and keep the time on the clock.
Words: tomorrow, yesterday, next week, add days, daily appointment, same time

A day with a change of the clocks has 23 or 25 hours. Adding 86400000 milliseconds would then give another hour on the clock.

```duoryn
use time

fn main() uses files, console {
    let berlin = timeZone("Europe/Berlin")?
    let saturday = parseTime("2026-03-28T09:00:00+01:00")?
    print(localTime(berlin, addLocalDays(berlin, saturday, 1)))
    print(localTime(berlin, saturday + 86400000))
}
```

```output
2026-03-29T09:00:00.000+02:00
2026-03-29T10:00:00.000+02:00
```

### addLocalMonths
Go some months forward or back and keep the time on the clock.
Words: next month, monthly appointment, add month, rent, same time

```duoryn
use time

fn main() uses files, console {
    let berlin = timeZone("Europe/Berlin")?
    let rent = parseTime("2026-01-31T09:00:00+01:00")?
    print(localTime(berlin, addLocalMonths(berlin, rent, 1)))
    print(localTime(berlin, addLocalMonths(berlin, rent, 3)))
}
```

```output
2026-02-28T09:00:00.000+01:00
2026-04-30T09:00:00.000+02:00
```

### zoneOffset
Find out how far the clocks of a place are ahead of UTC, in milliseconds.
Words: utc offset, gmt offset, time difference, hours ahead, local weekday

West of London the number is mostly negative. Add it to a moment, and `isoDate` and `weekday` tell the local day.

```duoryn
use time

fn main() uses files, console {
    let tokyo = timeZone("Asia/Tokyo")?
    let evening = parseTime("2026-12-24T20:00:00Z")?
    print(zoneOffset(tokyo, evening) / 3600000)
    print(isoDate(evening))
    print(isoDate(evening + zoneOffset(tokyo, evening)))
}
```

```output
9
2026-12-24
2026-12-25
```

### zoneChange
Find the next moment at which the clocks of a place are set forward or back.
Words: daylight saving, dst change, summer time starts, winter time, clock change

The result is `None` for a place that never changes its clocks.

```duoryn
use time

fn main() uses files, console {
    let berlin = timeZone("Europe/Berlin")?
    match zoneChange(berlin, parseTime("2026-12-24")?) {
        Some(change) { print(localTime(berlin, change)) }
        None { print("never") }
    }
}
```

```output
2027-03-28T03:00:00.000+02:00
```

### readZone
Make a zone from the bytes of a time zone file that you bring along.
Words: tzfile, tzdata, container without tzdata, embed timezone, zoneinfo

Most programs use `timeZone`. This function helps where the system has no such files, for example in a small container. The file has to be one of the compiled files from `tzdata`.

```duoryn
use time

fn main() uses files, console {
    let data = readFile("/usr/share/zoneinfo/Asia/Tokyo")?
    let zone = readZone("Asia/Tokyo", data)?
    print(localTime(zone, 1798102800000))
}
```

```output
2026-12-24T18:00:00.000+09:00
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
