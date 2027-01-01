---
title: Input, output and time limits
group: Programs
summary: Print results, read what the user types, take arguments, wait and measure time.
from: Output, input and time
---

This page is about how a program talks to the person or the program that started it.

| You want | Use |
| --- | --- |
| Show something | `print("Hello")`, `print("total:", total)` |
| Read what the user types | `readLine()?` |
| Take words from the command line | `tryArg(0)` |
| Wait a second | `sleepMillis(1000)` |

A program that only prints needs no permission. For everything else, `main` lists what it uses, for example `fn main() uses input, console`. As soon as there is a list, `console` for `print` has to stand in it too.

## Print

### print
Show one or more values on a line.
Words: several values, comma, println, printf, cout, echo, console.log, write, output, hello world, puts, show

```duoryn
fn main() {
    print("Hello Ada")
    print(3 + 4)
    print(2.5)
    print(3 > 4)
}
```

```output
Hello Ada
7
2.5
false
```

Write several values with a comma between them. They can have different types, and `print` puts a blank between them.

```duoryn
fn main() {
    let count = 3
    let price = 2.5
    print(count, "cups of tea for", price)
    print("The total is", toFloat(count) * price)
}
```

```output
3 cups of tea for 2.5
The total is 7.5
```

Where you want no blank, or a text to keep, join the parts with `+`. A number becomes a text with `intText` or `floatText`, or with `fixed` for a number of digits.

```duoryn
fn main() {
    let price = 2.5
    print("Price: " + price.fixed(2) + "€")
}
```

```output
Price: 2.50€
```

`print()` without a value writes an empty line. Lists, maps and records need `toJson`.

```duoryn
fn main() {
    let tasks = ["buy milk", "call Bo"]
    print(toJson(tasks))
    print(tasks.join(", "))
}
```

```output
["buy milk","call Bo"]
buy milk, call Bo
```

```edges
> print("total", ["tea"])
  1
# Write `print("total", toJson(["tea"]))`.
x E206  print requires Int, Bool, Float, Decimal or Text, got List<Text>, write toJson(["tea"])
> print(["tea", "milk"])
  1
x E206  print requires Int, Bool, Float, Decimal or Text, got List<Text>, write print(toJson(["tea", "milk"]))
> print(["tea"].find(name => name == "milk"))
  1
x E206  print cannot show an Option<Text>, write print(value.getOr("")), or take the Option apart with match
> print("tea".asBytes())
  1
x E206  print cannot show Bytes, tryText(data) makes a Text, hexText(data) of the module crypto shows any bytes such as a digest, readText(path) reads a file as a Text
> print("total: " + 5)
  1
x E206  type mismatch: expected Text, got Int, intText(n) makes a Text, or give print several values, such as print("total", n)
> let line = print("tea")
  line
# It shows the value and gives nothing back.
x E206  print gives no value
> println("tea")
  1
x E205  unknown function: println, Duoryn has print
```

### writeBytes
Write a text or bytes without a line end behind it.
Words: print without newline, no newline, stdout, fwrite, putchar, binary output, prompt

```duoryn
fn main() {
    writeBytes("Loading")
    for _ in 0..3 { writeBytes(".") }
    writeBytes(" done\n")
}
```

```output
Loading... done
```

```edges
> writeBytes(5)
  1
# Write `writeBytes(intText(5))`.
x E205  wrong arguments to writeBytes: got (Int), write writeBytes(data: Bytes) uses console
> writeBytes("a", "b")
  1
x E205  wrong arguments to writeBytes: got (Text, Text), write writeBytes(data: Bytes) uses console
> writeBytes(["a", "b"])
  1
# Write `writeBytes(["a", "b"].join(""))`.
x E205  wrong arguments to writeBytes: got (List<Text>), write writeBytes(data: Bytes) uses console
> write("a")
  1
x E205  unknown function: write, Duoryn has print and writeBytes
```

### eprint
Write a line to the second output of a program, the one for errors.
Words: stderr, cerr, error message, log, warning, fprintf

Both outputs appear in the terminal. When somebody saves the output of your program in a file with `>`, the lines of `eprint` stay visible and do not get into the file. The box below shows only the normal output, so the warning is not in it.

```duoryn
fn main() {
    eprint("warning: no price for cake")
    print("total: 12")
}
```

```output
total: 12
```

```edges
> eprint("careful", 5)
  1
= 1
> eprint(["a"])
  1
x E206  eprint requires Int, Bool, Float, Decimal or Text, got List<Text>, write eprint(toJson(["a"]))
> let line = eprint("careful")
  line
x E206  eprint gives no value
```

### exitProgram
End the program at once, with a number that says how it went.
Words: exit, quit, abort, return code, exit status, stop program

0 means success and any other number up to 255 a failure. A program that reaches the end of `main` ends with 0 by itself, and one that stops with an error ends with 1.

```duoryn stops
fn main() {
    let files = 0
    if files == 0 {
        eprint("nothing to copy")
        exitProgram(2)
    }
    print("copied")
}
```

```output
nothing to copy
```

```edges
> exitProgram()
  1
x E205  wrong arguments to exitProgram: got (), write exitProgram(status: Int) uses console
> exitProgram("2")
  1
x E205  wrong arguments to exitProgram: got (Text), write exitProgram(status: Int) uses console, parseInt(text) reads a number
> exit(2)
  1
x E205  unknown function: exit, Duoryn has exitProgram
```

## Read what the user types

### readLine
Read the next line that the user types.
Words: input, scanf, cin, gets, getline, stdin, ask user, keyboard, read input

The result is an Option inside of a Result. The `?` takes care of errors, and `None` means that there is no more input. The simplest way is `getOr` with a text for that case.

```input
Ada
```

```duoryn
fn main() uses input, console {
    print("What is your name?")
    let name = readLine()?.getOr("nobody")
    print("Hello " + name)
}
```

```output
What is your name?
Hello Ada
```

What you get is always a Text. Turn it into a number with `parseInt`, which fails when the user types something else.

```input
seven
```

```duoryn
fn main() uses input, console {
    print("How old are you?")
    match parseInt(readLine()?.getOr("")) {
        Ok(age) { print("Next year you are", age + 1) }
        Err(_) { print("Please type a number") }
    }
}
```

```output
How old are you?
Please type a number
```

This loop reads all lines until the input ends.

```input
12
30
8
```

```duoryn
fn main() uses input, console {
    var sum = 0
    while true {
        match readLine()? {
            Some(line) { sum += parseInt(line)? }
            None { break }
        }
    }
    print(sum)
}
```

```output
50
```

```edges
uses input
> readLine()
# These programs have no input, so there is no line to read.
= Ok(None)
> readLine()?.getOr("nobody")
= "nobody"
> let _ = readLine()?
  readLine()?
# Asking again at the end of the input does no harm.
= None
> parseInt(readLine()?.getOr(""))
= Err("expected an Int, found \"\"")
> readLine()?.trim()
# `?` takes away the Result, the Option is still there.
x E205  wrong arguments to trim: got (Option<Text>), write text.trim() -> Text, take the Option apart with match or getOr(value)
> readLine().getOr("")
# The `?` is missing in front of `.getOr`.
x E206  this Result has an Option inside, write ?.getOr(value) behind the call, the ? passes its failure on and getOr replaces a missing value
> readLine("What is your name?")
# Show the question with `print` first.
x E205  wrong arguments to readLine: got (Text), write readLine() -> Result<Option<Text>> uses input or readLine(most: Int) -> Result<Option<Text>> uses input, parseInt(text) reads a number
```

### readUpTo, readExact
Read so many bytes of the input, whatever they are.
Words: read stdin, read all input, binary input, fread, pipe, read bytes

`readUpTo` waits for this number of bytes, but takes fewer when the input ends. So it is also the way to read a whole input up to a limit. `readExact` gives an error when the input ends too early.

```input
tea and cake
```

```duoryn
fn main() uses input, console {
    print(readExact(3)?.asText())
    print(readUpTo(1000)?.asText().trim())
    print(readExact(1).isErr())
}
```

```output
tea
and cake
true
```

```edges
uses input
> readUpTo(10)?.len
# The input is empty here, and that is no error.
= 0
> readExact(1).isErr()
= true
> readExact(1)?.len
! incomplete input
> readExact(0)?.len
= 0
> readUpTo(-1)?.len
! input length outside 0..16 MiB
> readUpTo(16777217)?.len
# The most is 16 MiB for each call.
! input length outside 0..16 MiB
> readUpTo("10")?.len
x E205  wrong arguments to readUpTo: got (Text), write readUpTo(n: Int) -> Result<Bytes> uses input, parseInt(text) reads a number
```

### inputWaiting
Ask whether there is something to read, without waiting for it.
Words: non blocking input, kbhit, poll, select, key pressed, stdin ready

The answer is also `true` when the input is over, because the next read returns at once.

```input
stop
```

```duoryn
fn main() uses input, clock, console {
    while !inputWaiting() { sleepMillis(100) }
    print(readLine()?.getOr("the input is over"))
}
```

```output
stop
```

```edges
uses input
> inputWaiting()
# The input is over, so a read returns at once.
= true
> inputWaiting(100)
# It never waits. Use `sleepMillis` between two questions.
x E205  wrong arguments to inputWaiting: got (Int), write inputWaiting() -> Bool uses input
```

## Arguments and settings

### arg, tryArg
Get a word that stands behind the name of the program on the command line.
Words: argv, command line arguments, parameters, options, flags, sys.argv

`duoryn run hello.duo -- Ada` gives this program the word `Ada`. A finished program takes it directly: `./hello Ada`. The count starts at 0, and the name of the program does not count.

```duoryn
fn main() uses args, console {
    let name = tryArg(0).getOr("world")
    print("Hello " + name)
}
```

```output
Hello world
```

`arg` stops the program when the word is missing. Use `tryArg` when that can happen.

```duoryn stops
fn main() uses args, console {
    print("Hello " + arg(0))
}
```

```output
main.duo:2: argument index 0 outside range, the program got 0 arguments
```

```edges
uses args
> tryArg(0)
= Err("argument index 0 outside range, the program got 0 arguments")
> tryArg(-1)
= Err("argument index -1 outside range, the program got 0 arguments")
> tryArg(0).getOr("world")
= "world"
> arg(0)
! argument index 0 outside range, the program got 0 arguments
> arg("name")
# An argument has a position and no name.
x E205  wrong arguments to arg: got (Text), write arg(i: Int) -> Text uses args, parseInt(text) reads a number
> args[0]
x E205  unknown variable: args, did you mean arg?
```

### argCount
Get the number of words on the command line.
Words: argc, number of arguments, usage, count parameters

```duoryn
fn main() uses args, console {
    if argCount() == 0 {
        print("usage: total NUMBER...")
        return
    }
    var sum = 0
    for i in 0..argCount() { sum += parseInt(arg(i))? }
    print(sum)
}
```

```output
usage: total NUMBER...
```

```edges
uses args
> argCount()
# These programs start without arguments.
= 0
> argCount
x E205  argCount is a function, a call is written argCount(...)
> var words: List<Text> = []
  for i in 0..argCount() { words.push(arg(i)) }
  words
# This puts all arguments into a list.
= []
```

### environment
Read a setting from the environment, such as PATH or PORT.
Words: getenv, env, environment variable, configuration, config, secret, api key

The environment is a list of names with texts that every program gets from the one that starts it. In a terminal, `PORT=9000 ./server` sets one. It is a good place for passwords, which should not stand in the source.

```duoryn
fn main() uses env, console {
    let port = parseInt(environment("PORT").getOr("8080"))?
    print(port)
}
```

```output
8080
```

```edges
uses env
> environment("TZ")
= Ok("UTC")
> environment("tz")
# Capital and small letters are different.
= Err("the environment variable is not set: tz")
> environment("$TZ")
# Write the name without the `$`.
= Err("the environment variable is not set: $TZ")
> environment("")
= Err("the environment variable is not set: ")
> environment("NO_SUCH_NAME").getOr("none")
= "none"
> parseInt(environment("TZ")?)
# Every value is a text, also a number such as "8080".
= Err("expected an Int, found \"UTC\"")
> parseInt(environment("TZ"))
x E205  wrong arguments to parseInt: got (Result<Text>), write parseInt(text: Text) -> Result<Int>, a ? behind the call passes its failure on, getOr(value) replaces it and match handles it
> getenv("TZ")
x E205  unknown function: getenv, Duoryn has environment
```

### systemName
Ask for which system the program is built.
Words: platform, os, process.platform, sys.platform, runtime.GOOS, uname, windows or linux, operating system

The answer is `"linux"` or `"windows"`. Use it where the two differ, such as the folder for settings. Most programs never need it, because paths with `/` and all usual functions work on both.

```duoryn
fn main() uses console, env {
    let folder = if systemName() == "windows" {
        environment("APPDATA").getOr("C:/")
    } else {
        environment("HOME").getOr("/tmp") + "/.config"
    }
    print(folder != "")
    print(systemName())
}
```

```output
true
linux
```

```edges
> systemName() == "linux"
= true
> ["linux", "windows"].contains(systemName())
= true
```

## Time

### unixMillis
Get the present time, in milliseconds since the start of 1970.
Words: now, current time, timestamp, date, time, clock, epoch, unix time

The module `time` turns the number into a date, see [Dates and times](/docs/libraries/time).

```duoryn
use time

fn main() uses clock, console {
    let now = unixMillis()
    let today = isoDate(now)
    print(today.len)
    print(moment(now).year >= 2026)
}
```

```output
10
true
```

```edges
use time
uses clock
> unixMillis() > 1700000000000
# It has 13 digits, for a time in this century.
= true
> unixMillis() / 1000 > 1700000000
# Other programs often count in seconds.
= true
> isoDate(0)
# Where the count begins.
= "1970-01-01"
> now()
x E205  unknown function: now, Duoryn has unixMillis
```

### monotonicNanos
Measure how long something takes.
Words: stopwatch, benchmark, timer, elapsed time, duration, performance, steady clock, chrono

Take the number before and after, and subtract. The result is in billionths of a second, so divide by 1000000 for milliseconds. A single number has no meaning. Do not measure with `unixMillis`: somebody may set the clock of the computer meanwhile.

```duoryn
fn main() uses clock, console {
    let start = monotonicNanos()
    sleepMillis(50)
    let millis = (monotonicNanos() - start) / 1000000
    print(millis >= 50 && millis < 5000)
}
```

```output
true
```

```edges
uses clock
> let start = monotonicNanos()
  monotonicNanos() >= start
# It never goes back.
= true
> monotonicNanos() < unixMillis() * 1000000
# It does not count from 1970, so it cannot be turned into a date.
= true
> let start = monotonicNanos()
  sleepMillis(20)
  (monotonicNanos() - start) / 1000000000
# The time in whole seconds, the decimals are cut off.
= 0
```

### sleepMillis
Wait for some time.
Words: sleep, delay, pause, wait, usleep, timeout, seconds

1000 is one second. The longest wait of one call is a day.

```duoryn
fn main() uses clock, console {
    for n in [3, 2, 1] {
        print(n)
        sleepMillis(100)
    }
    print("go")
}
```

```output
3
2
1
go
```

```edges
uses clock
> let start = monotonicNanos()
  sleepMillis(20)
  monotonicNanos() - start >= 20000000
# It waits a little longer, but never shorter.
= true
> sleepMillis(-1)
  1
! expected a pause of 0 to 86400000 ms, found -1
> sleepMillis(86400001)
  1
! expected a pause of 0 to 86400000 ms, found 86400001
> sleepMillis(0.5)
  1
# Write 500 for half a second.
x E205  wrong arguments to sleepMillis: got (Float), write sleepMillis(n: Int) uses clock, toFloat(n) turns the Int into a Float, x.toInt() drops the decimals of the Float
> sleep(1)
  1
x E205  unknown function: sleep, Duoryn has sleepMillis
```

### timeLimit
End the program if it is not ready after some time.
Words: timeout, deadline, watchdog, alarm, hang, kill after

When the time is over, the program ends at once and without a message. `timeLimit(0)` takes the limit back. In a server the limit holds for the current request, and it can only shorten the time that `serveHttp` allows.

```duoryn
fn main() uses clock, console {
    timeLimit(5000)
    var sum = 0
    for n in 0..1000000 { sum += n }
    timeLimit(0)
    print(sum)
}
```

```output
499999500000
```

```edges
uses clock
> timeLimit(20)
  timeLimit(0)
  sleepMillis(50)
  "goes on"
# 0 takes the limit back.
= "goes on"
> timeLimit(20)
  timeLimit(5000)
  sleepMillis(50)
  "goes on"
# The second limit takes the place of the first.
= "goes on"
> timeLimit(-1)
  1
! expected a time limit of 0 to 86400000 ms, found -1
> timeLimit(86400001)
  1
# The longest limit is a day.
! expected a time limit of 0 to 86400000 ms, found 86400001
> timeLimit("5s")
  1
x E205  wrong arguments to timeLimit: got (Text), write timeLimit(millis: Int) uses clock, parseInt(text) reads a number
```

## Chance

### randomBytes
Get random bytes that nobody can guess, for keys and codes.
Words: random, rand, secure random, token, password, key, nonce, urandom, uuid

For a random number, such as a dice, use `randomInt(1, 6)` from the module `math`.

```duoryn
use math

fn main() uses random, console {
    let key = randomBytes(32)?
    print(key.len)
    print(key == randomBytes(32)?)
    let dice = randomInt(1, 6)
    print(dice >= 1 && dice <= 6)
}
```

```output
32
false
true
```

```edges
uses random
> randomBytes(16)?.len
= 16
> randomBytes(0)?.len
= 0
> randomBytes(-1)?.len
! expected 0 to 16777216 random bytes, found -1
> randomBytes(16777217)?.len
# The most is 16 MiB for each call.
! expected 0 to 16777216 random bytes, found 16777217
> randomBytes(16)? == randomBytes(16)?
= false
> randomBytes(16).len
x E210  unknown field len of Result<Bytes>, a ? behind the call passes its failure on, getOr(value) replaces it and match handles it
> let code = randomBytes(1)?[0]
  code >= 0 && code <= 255
# Each byte is a number from 0 to 255.
= true
```
