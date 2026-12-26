---
title: Tests
group: Programs
summary: Check that your program does what you want, automatically and again after every change.
from: Checks
---

A test is a small piece of code that calls your functions and compares the results with what you expect. Write it in the same file, behind the word `test` and a name. `duoryn test shop.duo` runs all tests of the file, and `duoryn run shop.duo` leaves them out.

```text
fn tax(cents: Int) -> Int { return cents * 19 / 100 }

test "tax of ten euros" {
    assert(tax(1000) == 190)
}
```

A test passes when it reaches its end. It fails when an `assert` is false or a `?` meets an error. A test that reads files or the time names its permissions like a function, such as `test "saving" uses files`.

Below each program with tests stands what `duoryn test` prints for it.

## Check a value

### assert
Stop the program when something is not true.
Words: check, expect, verify, assertEquals, should be, precondition, panic, unit test

A comparison shows both values when it fails. That is usually all you need to find the mistake. Here the second test expects the wrong number.

```duoryn test
fn tax(cents: Int) -> Int { return cents * 19 / 100 }

test "tax of ten euros" { assert(tax(1000) == 190) }

test "tax of nothing" { assert(tax(0) == 1) }

fn main() {}
```

```output
PASS tax of ten euros
FAIL tax of nothing
1 passed, 1 failed
main.duo:5: assertion failed: 0 == 1
```

`assert` also works outside of tests, for things that can only be wrong when the program has a mistake. A second argument says what is wrong.

```duoryn stops
fn average(numbers: List<Int>) -> Int {
    assert(numbers.len > 0, "average needs at least one number")
    return numbers.sum() / numbers.len
}

fn main() {
    print(average([4, 8]))
    print(average([]))
}
```

```output
6
main.duo:2: assertion failed: average needs at least one number (0 > 0)
```

Do not use it to check what a user types or what a file holds. Return an `Err` for that, so that the program can go on.

## Replace what changes

A test should give the same result every day. These functions put something fixed in the place of the clock, chance, the arguments and the environment. They work only inside of a test and hold for everything that the test calls. The next test starts with the real ones again.

### testFolder
Get a new empty folder for the files of a test.
Words: temp dir, temporary folder, mkdtemp, tmp, test files, clean up

It disappears with everything in it when the test ends, also when the test fails.

```duoryn test
fn save(folder: Text, note: Text) -> Result<Bool> uses files { return writeFile(folder + "/note.txt", note) }

test "a note can be read again" uses files {
    let folder = testFolder()
    save(folder, "buy milk")?
    assert(readText(folder + "/note.txt")? == "buy milk")
}

fn main() {}
```

```output
PASS a note can be read again
1 passed, 0 failed
```

### testClock
Give the test a clock that stands still at a time of your choice.
Words: fake time, mock clock, freeze time, sleep in tests, time travel

`sleepMillis` does not wait then. It only puts this clock forward, so a test for something that takes an hour is over at once.

```duoryn test
fn expired(start: Int) -> Bool uses clock { return unixMillis() - start > 3600000 }

test "a login ends after an hour" uses clock {
    testClock(1798102800000)
    let start = unixMillis()
    assert(!expired(start))
    sleepMillis(3600001)
    assert(expired(start))
}

fn main() {}
```

```output
PASS a login ends after an hour
1 passed, 0 failed
```

### testRandom
Give the test the same random numbers each time.
Words: seed, srand, fixed random, reproducible, mock random, deterministic

The number that you give chooses the row of random numbers. The same number leads to the same row.

```duoryn test
use math

fn dice() -> Int uses random { return randomInt(1, 6) }

test "the same seed gives the same dice" uses random {
    testRandom(7)
    let first = [dice(), dice(), dice()]
    testRandom(7)
    assert([dice(), dice(), dice()] == first)
}

fn main() {}
```

```output
PASS the same seed gives the same dice
1 passed, 0 failed
```

### testArgs
Set the arguments of the program for the test.
Words: argv, command line arguments, mock arguments, parameters

```duoryn test
fn greeting() -> Text uses args { return "Hello " + tryArg(0).getOr("world") }

test "the name comes from the arguments" uses args {
    testArgs(["Ada"])
    assert(greeting() == "Hello Ada")
    testArgs([])
    assert(greeting() == "Hello world")
}

fn main() {}
```

```output
PASS the name comes from the arguments
1 passed, 0 failed
```

### testEnvironment
Set the environment variables for the test.
Words: env, setenv, getenv, mock environment, configuration, settings

Each text has the form `NAME=value`. Together they are the whole environment, so all other variables are gone in this test.

```duoryn test
fn port() -> Int uses env { return parseInt(environment("PORT").getOr("")).getOr(8080) }

test "the port can be set" uses env {
    testEnvironment(["PORT=9000"])
    assert(port() == 9000)
    testEnvironment([])
    assert(port() == 8080)
}

fn main() {}
```

```output
PASS the port can be set
1 passed, 0 failed
```

## Test a server

### testServer
Start your server beside the test and send real requests to it.
Words: http test, integration test, api test, mock server, end to end, local server

The argument is the name of your handler, the function that answers a request. The result is the address, on a free port of your own computer. The server ends with the test.

```duoryn test
use client
use http

fn answer(request: Request) -> Response {
    if request.path == "/health" { return Response { body: "well" } }
    return Response { status: 404, body: "nothing here" }
}

test "the server is well" uses net, connect, files, clock, random {
    let address = testServer(answer)
    assert(fetch(FetchRequest { url: address + "/health" })?.body == "well".asBytes())
    assert(fetch(FetchRequest { url: address + "/other" })?.status == 404)
}

fn main() {}
```

```output
PASS the server is well
1 passed, 0 failed
```

Often you can do without a server and call the handler like any other function: `assert(answer(Request { path: "/health" }).status == 200)`. The second argument of `testServer` is the function for the messages of WebSocket connections, as for `serveHttp`.
