---
title: Input, output and time limits
group: Programs
summary: Print results, read what the user types, take arguments, wait and measure time.
from: Output, input and time
---

This page is about how a program talks to the person or the program that started it.

| You want | Use |
| --- | --- |
| Show something | `print("Hello")` |
| Read what the user types | `readLine()?` |
| Take words from the command line | `tryArg(0)` |
| Wait a second | `sleepMillis(1000)` |

A program that only prints needs no permission. For everything else, `main` lists what it uses, for example `fn main() uses input, console`. As soon as there is a list, `console` for `print` has to stand in it too.

## Print

### print
Show a text, a number or a Bool, and end the line.
Words: println, printf, cout, echo, console.log, write, output, hello world, puts, show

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

To put a number into a text, turn it into a text first with `intText`. For a Float it is `floatText`, or `fixed` for a number of digits.

```duoryn
fn main() {
    let count = 3
    let price = 2.5
    print(intText(count) + " cups of tea for " + price.fixed(2) + " each")
}
```

```output
3 cups of tea for 2.50 each
```

Lists, maps and records need `toJson`.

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
        Ok(age) { print("Next year you are " + intText(age + 1)) }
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

## Time

### unixMillis
Get the present time, in milliseconds since the start of 1970.
Words: now, current time, timestamp, date, time, clock, epoch, unix time

The module `time` turns the number into a date, see [Dates and times](/docs/functions/dates-and-times).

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

### timeLimit
End the program if it is not ready after some time.
Words: timeout, deadline, watchdog, alarm, hang, kill after

When the time is over, the program ends at once and without a message. `timeLimit(0)` takes the limit back. In a server the limit holds for the current request.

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
