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

```edges
let day = 86400000
> isoDate(0)
= "1970-01-01"
> isoDate(day - 1)
# The last millisecond still belongs to the old day.
= "1970-01-01"
> isoDate(-1)
# Moments before 1970 are negative.
= "1969-12-31"
> isoDate(1798102800)
# These are seconds. Multiply them by 1000 first.
= "1970-01-21"
> isoDate(-62135596800000)
= "0001-01-01"
> isoDate(253402300799999)
= "9999-12-31"
> isoDate(253402300800000)
! assertion failed: expected milliseconds since 1970 in the years 1 to 9999, found 253402300800000
> isoDate("2026-12-24")
# A text becomes a moment with `parseTime`.
x E206  wrong arguments to isoDate: got (Text), it is declared as fn isoDate(millis: Int) -> Text, parseInt(text) reads a number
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

```edges
> isoTime(-1)
= "1969-12-31T23:59:59.999Z"
> isoTime(1798102800123)
= "2026-12-24T09:00:00.123Z"
> isoTime(1798102800123).slice(0, 19).replace("T", " ")
# A shorter form for people.
= "2026-12-24 09:00:00"
> isoTime(-62135596800000)
= "0001-01-01T00:00:00.000Z"
> isoTime(1798102800000000)
# These are microseconds. Divide them by 1000 first.
! assertion failed: expected milliseconds since 1970 in the years 1 to 9999, found 1798102800000000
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

```edges
let last = 253402300799999
> moment(0)
= {"year":1970,"month":1,"day":1,"hour":0,"minute":0,"second":0,"milli":0}
> moment(-1).year
= 1969
> moment(1798102800123).milli
= 123
> moment(1798102800000).weekday
# The day of the week comes from `weekday(millis)`.
x E210  unknown field weekday of Moment, it has year, month, day, hour, minute, second, milli
> moment(last)
= {"year":9999,"month":12,"day":31,"hour":23,"minute":59,"second":59,"milli":999}
> moment(last + 1).day
! assertion failed: expected milliseconds since 1970 in the years 1 to 9999, found 253402300800000
> var m = moment(0)
  m.day = 31
  momentMillis(m)
# A Moment is a value of its own. Change it and turn it back.
= Ok(2592000000)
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

```edges
let day = 86400000
> weekday(0)
# 1 January 1970 was a Thursday.
= 4
> weekday(3 * day)
# Sunday is 0, not 7.
= 0
> weekday(-1)
= 3
> (weekday(3 * day) + 6) % 7 + 1
# This counts from 1 for Monday to 7 for Sunday.
= 7
> weekday(253402300800000)
! assertion failed: expected milliseconds since 1970 in the years 1 to 9999, found 253402300800000
> weekday("2026-12-24")
# A text becomes a moment with `parseTime`.
x E206  wrong arguments to weekday: got (Text), it is declared as fn weekday(millis: Int) -> Int, parseInt(text) reads a number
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

```edges
> parseTime("1970-01-01")
= Ok(0)
> parseTime("1969-12-31T23:59:59Z")
= Ok(-1000)
> parseTime("2026-12-24T18:30Z")
# The seconds can be left out.
= Ok(1798137000000)
> parseTime("2026-12-24 18:30:00Z")
# A blank may stand for the `T`.
= Ok(1798137000000)
> parseTime("2026-12-24T18:30:00.5Z")
= Ok(1798137000500)
> parseTime("2026-12-24T18:30:00-0500")
= Ok(1798155000000)
> parseTime("2026-12-24T18:30:00")
# Add a `Z` for UTC, or read the local time with `localMillis`.
= Err("expected Z or an offset such as +01:00 at the end of \"2026-12-24T18:30:00\"")
> parseTime("2026-12-24T24:00:00Z")
= Err("the time 24:00:00.000 does not exist")
> parseTime("2027-02-29")
= Err("the date 2027-02-29 does not exist")
> parseTime("2026-1-5")
# Month and day have two digits.
= Err("expected a time such as 2026-12-22T16:34:05Z, found \"2026-1-5\"")
> parseTime(" 2026-12-24")
= Err("expected a time such as 2026-12-22T16:34:05Z, found \" 2026-12-24\"")
> parseTime("")
= Err("expected a time such as 2026-12-22T16:34:05Z, found \"\"")
> parseTime("12/24/2026")
= Err("expected a time such as 2026-12-22T16:34:05Z, found \"12/24/2026\"")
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

```edges
> momentMillis(Moment { year: 1970 })
= Ok(0)
> momentMillis(Moment { year: 2028, month: 2, day: 29 }).isOk()
= true
> momentMillis(Moment { year: 2027, month: 2, day: 29 })
= Err("the date 2027-02-29 does not exist")
> momentMillis(Moment { year: 2026, month: 0 })
# January is 1.
= Err("the date 2026-00-01 does not exist")
> momentMillis(Moment { year: 2026, month: 13 })
= Err("the date 2026-13-01 does not exist")
> momentMillis(Moment { year: 2026, hour: 24 })
= Err("the time 24:00:00.000 does not exist")
> momentMillis(Moment { year: 26 }).isOk()
# This is the year 26, not 2026.
= true
> momentMillis(Moment { month: 12, day: 24 })
x E210  missing field year of Moment
> momentMillis(moment(1798102800123))
= Ok(1798102800123)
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

```edges
let last = parseTime("2028-01-31").getOr(0)
> isoDate(addMonths(last, 1))
# 2028 is a leap year.
= "2028-02-29"
> isoDate(addMonths(last, 13))
= "2029-02-28"
> isoDate(addMonths(last, 0))
= "2028-01-31"
> isoDate(addMonths(last, -2))
= "2027-11-30"
> isoDate(addMonths(addMonths(last, 1), 1))
# Two steps lose the 31. Add 2 months at once instead.
= "2028-03-29"
> isoDate(addMonths(last, 2))
= "2028-03-31"
> isoTime(addMonths(last + 3600000, 1))
# The time of day stays.
= "2028-02-29T01:00:00.000Z"
> isoDate(addMonths(last, 12 * 7971))
= "9999-01-31"
> addMonths(last, 100000)
! assertion failed: 100000 months from 2028-01-31 are outside the years 1 to 9999
```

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

```edges
> daysInMonth(2026, 4)
= 30
> daysInMonth(2000, 2)
= 29
> daysInMonth(1900, 2)
# A full century has a leap day only every 400 years.
= 28
> daysInMonth(2026, 0)
# A month that does not exist has 0 days.
= 0
> daysInMonth(2026, 13)
= 0
> daysInMonth(12, 2026)
# The year comes first.
= 0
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

```edges
uses files, console
> timeZone("Europe/Berlin").isOk()
= true
> timeZone("UTC").isOk()
# UTC works without the files of the system.
= true
> timeZone("Berlin")
= Err("unknown time zone: Berlin")
> timeZone("europe/berlin")
# Upper and lower case count.
= Err("unknown time zone: europe/berlin")
> timeZone("")
= Err("invalid name of a time zone: ")
> timeZone("+01:00")
= Err("invalid name of a time zone: +01:00")
> timeZone("../passwd")
= Err("invalid name of a time zone: ../passwd")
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

```edges
uses files, console
let berlin = timeZone("Europe/Berlin")?
> localTime(berlin, 0)
= "1970-01-01T01:00:00.000+01:00"
> localTime(Zone { name: "UTC" }, 0)
# UTC has the offset +00:00 and no `Z`.
= "1970-01-01T00:00:00.000+00:00"
> localTime(berlin, parseTime("2026-10-25T00:00:00Z")?)
= "2026-10-25T02:00:00.000+02:00"
> localTime(berlin, parseTime("2026-10-25T01:00:00Z")?)
# The clocks went back, so 02:00 comes twice. The offset tells them apart.
= "2026-10-25T02:00:00.000+01:00"
> parseTime(localTime(berlin, 1798102800000))
# `parseTime` reads the text back.
= Ok(1798102800000)
> localTime(berlin, 253402300799999)
# In Berlin this is the year 10000 already.
! assertion failed: expected milliseconds since 1970 in the years 1 to 9999, found 253402304399999
> localTime("Europe/Berlin", 0)
# The name becomes a zone with `timeZone`.
x E206  wrong arguments to localTime: got (Text, Int), it is declared as fn localTime(zone: Zone, millis: Int) -> Text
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

```edges
uses files, console
let berlin = timeZone("Europe/Berlin")?
> localMoment(berlin, 0).hour
= 1
> localMoment(berlin, parseTime("2026-12-31T23:30:00Z")?).year
# In Berlin the new year has begun already.
= 2027
> localMoment(Zone { name: "UTC" }, 0) == moment(0)
= true
> momentMillis(localMoment(berlin, 0))
# This reads the local values as UTC. Go back with `localMillis`.
= Ok(3600000)
> localMillis(berlin, localMoment(berlin, 0))
= Ok(0)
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

```edges
uses files, console
let berlin = timeZone("Europe/Berlin")?
> localMillis(berlin, Moment { year: 1970, hour: 1 })
= Ok(0)
> localTime(berlin, localMillis(berlin, Moment { year: 2026, month: 10, day: 25, hour: 2 })?)
# This hour occurs twice, and the result is the first one.
= "2026-10-25T02:00:00.000+02:00"
> localTime(berlin, localMillis(berlin, Moment { year: 2026, month: 3, day: 29, hour: 2 })?)
# This hour does not exist, so the result is one hour later.
= "2026-03-29T03:00:00.000+02:00"
> localMillis(berlin, Moment { year: 2026, month: 2, day: 30 })
= Err("the date 2026-02-30 does not exist")
> localMillis(berlin, "2026-07-01 09:00")
x E206  wrong arguments to localMillis: got (Zone, Text), it is declared as fn localMillis(zone: Zone, local: Moment) -> Result<Int>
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

```edges
uses files, console
let berlin = timeZone("Europe/Berlin")?
let before = parseTime("2026-03-28T02:30:00+01:00")?
> localTime(berlin, addLocalDays(berlin, before, 1))
# 02:30 does not exist on this day.
= "2026-03-29T03:30:00.000+02:00"
> localTime(berlin, addLocalDays(berlin, before, 2))
= "2026-03-30T02:30:00.000+02:00"
> addLocalDays(berlin, before, 0) == before
= true
> localTime(berlin, addLocalDays(berlin, before, -28))
= "2026-02-28T02:30:00.000+01:00"
> (addLocalDays(berlin, before, 2) - before) / 3600000
# These two days have only 47 hours.
= 47
> isoDate(addLocalDays(berlin, before, 10000000))
! assertion failed: expected milliseconds since 1970 in the years 1 to 9999, found 865774661400000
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

```edges
uses files, console
let berlin = timeZone("Europe/Berlin")?
let start = parseTime("2026-01-31T09:00:00+01:00")?
> localTime(berlin, addLocalMonths(berlin, start, 1))
= "2026-02-28T09:00:00.000+01:00"
> localTime(berlin, addLocalMonths(berlin, start, 6))
# In July the clocks show summer time, and it is still 09:00.
= "2026-07-31T09:00:00.000+02:00"
> localTime(berlin, addLocalMonths(berlin, start, -2))
= "2025-11-30T09:00:00.000+01:00"
> addLocalMonths(berlin, start, 100000)
! assertion failed: 100000 months from 2026-01-31 are outside the years 1 to 9999
> addLocalMonths(berlin, start, 0) == start
= true
> localTime(berlin, addLocalMonths(berlin, addLocalMonths(berlin, start, 1), 1))
# Two steps lose the 31. Add 2 months at once instead.
= "2026-03-28T09:00:00.000+01:00"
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

```edges
uses files, console
let berlin = timeZone("Europe/Berlin")?
> zoneOffset(berlin, parseTime("2026-07-01")?) / 3600000
= 2
> zoneOffset(berlin, parseTime("2026-01-01")?) / 3600000
# The offset depends on the day.
= 1
> zoneOffset(timeZone("America/New_York")?, 0) / 3600000
= -5
> toFloat(zoneOffset(timeZone("Asia/Kolkata")?, 0)) / 3600000.0
# Some places differ by half an hour. An Int would lose it.
= 5.5
> zoneOffset(Zone { name: "UTC" }, 0)
= 0
> zoneOffset(berlin, parseTime("1850-01-01")?)
# Each town had its own time then.
= 3208000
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

```edges
uses files, console
let berlin = timeZone("Europe/Berlin")?
> isoTime(zoneChange(berlin, 0).getOr(0))
# After 1970, summer time began there in 1980.
= "1980-04-06T01:00:00.000Z"
> isoTime(zoneChange(berlin, parseTime("2026-03-29T01:00:00Z")?).getOr(0))
# This moment is a change itself, and the result is the next one.
= "2026-10-25T01:00:00.000Z"
> zoneChange(timeZone("Asia/Tokyo")?, 1798102800000)
= None
> zoneChange(Zone { name: "UTC" }, 0)
= None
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

```edges
uses files, console
> readZone("x", "")
= Err("not a time zone file: x")
> readZone("x", "Europe/Berlin")
# The second value is the contents of the file, not its name.
= Err("not a time zone file: x")
> readZone("Home", readFile("/usr/share/zoneinfo/Asia/Tokyo")?)?.name
# You can choose the name.
= "Home"
> readZone("Tokyo", readFile("/usr/share/zoneinfo/Asia/Tokyo")?.take(100))
= Err("not a time zone file: Tokyo")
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
