---
title: Parallel work
group: Programs
summary: Use all processors for one calculation, and wait for several things at the same time.
from: Other programs and parallel work
hidden: startProgram, programEnded, endStarted, replaceProgram, talkProgram, confineProgram
guide: Parallel work; Waiting for several things
---

## Use all processors

### parallelMap
Run a function for every item of a list on all processors at the same time.
Words: threads, thread pool, async, concurrent, multicore, parallel for, rayon, openmp, speed up, pthread

The results stand in the order of the items. The function has one parameter and may give a value of any type. It works on a copy of the data and changes no variable outside of itself, so there is nothing to lock. It can use files, shared memory, the clock, random numbers and a store, but no connections and no other programs. `item => work(item, limit)` lets it use the variables around it.

```duoryn
fn countPrimes(limit: Int) -> Int {
    var count = 0
    for n in 2..limit {
        var prime = true
        for d in 2..n {
            if d * d > n { break }
            if n % d == 0 {
                prime = false
                break
            }
        }
        if prime { count += 1 }
    }
    return count
}

fn main() {
    let counts = [1000, 10000, 100000].parallelMap(countPrimes)?
    print(counts.map(intText).join(", "))
}
```

```output
168, 1229, 9592
```

This helps when all items together need at least some milliseconds of work. For less, `map` is faster, because starting the processes takes time as well.

A record is as good a result as a number, so one function can work out several things together. Every result is copied back, so give back a sum and not all of its parts.

```duoryn
record Letters { word: Text, vowels: Int, others: Int }

fn count(word: Text) -> Letters {
    var vowels = 0
    for letter in word.chars() { if "aeiou".contains(letter) { vowels += 1 } }
    return Letters { word: word, vowels: vowels, others: word.chars().len - vowels }
}

fn main() {
    for l in ["teapot", "sky"].parallelMap(count)? { print(l.word, l.vowels, l.others) }
}
```

```output
teapot 3 3
sky 0 3
```

If the function fails for one item, the result is an error that names the item, counted from 0. The same happens when everything together takes more than 30 seconds. A second argument allows another number of milliseconds, and a third one says how many processes may work at the same time, as in `items.parallelMap(work, 30000, 4)`.

```duoryn
fn share(people: Int) -> Int { return 100 / people }

fn main() {
    match [4, 0, 5].parallelMap(share, 60000) {
        Ok(parts) { print(parts.len) }
        Err(reason) { print(reason) }
    }
}
```

```output
item 1 of parallelMap failed: main.duo:1: division by zero
```

```edges
uses console
fn double(n: Int) -> Int { return 2 * n }
fn name(n: Int) -> Text { return "item " + intText(n) }
fn check(n: Int) -> Result<Int> { return if n > 1 { Err("too large") } else { Ok(n) } }
fn quiet(n: Int) { }
fn slow(n: Int) -> Int {
    var sum = n
    for i in 0..9000000000000000 { sum = wrapAdd(sum, i) }
    return sum
}
let none: List<Int> = []
> none.parallelMap(double)
= Ok([])
> [5].parallelMap(double)
= Ok([10])
> [3, 1, 2].parallelMap(name)
= Ok(["item 3","item 1","item 2"])
> [1, 2].parallelMap(n => 2 * n)
# A function with => can stand here as well.
= Ok([2,4])
> [1, 2].parallelMap(check)?.map(r => r.isOk())
# When each item may fail alone, let the function give a Result.
= [true,false]
> [1, 2].parallelMap(quiet)
# A function without a result does not fit.
x E206  parallelMap needs a function from Int with a result, its name or x => ..., got fn quiet(n: Int)
> [1, 9223372036854775807].parallelMap(double)
# One failure is enough, and the other results are lost.
= Err("item 1 of parallelMap failed: main.duo:1: integer overflow, the result needs more than 64 bits")
> [1].parallelMap(slow, 50)
= Err("parallelMap timed out after 50 ms")
> [1].parallelMap(double, 0)
= Err("expected a time limit of 1 to 86400000 ms, found 0")
> [1].parallelMap(double, -1)
= Err("expected a time limit of 1 to 86400000 ms, found -1")
> ["a"].parallelMap(double)
x E206  parallelMap needs a function from Text with a result, its name or x => ..., got fn double(n: Int) -> Int
> [1, 2].parallelMap(double)
  double(2)
x E502  nothing looks at this Result, so a failure would go unnoticed, use match, or ? to pass it on, or let _ = to ignore it
> let numbers = [1, 2]
  let _ = numbers.parallelMap(double)?
  numbers
= [1,2]
> [1, 2].parallelMap(double)?[2]
! list index 2 outside range, the list has 2 items
```

## Wait for several things at once

### together, togetherMap
Call several functions, and while one of them waits, let the others go on.
Words: async, await, promise.all, join, concurrent, goroutine, tasks, gather, io

Use it when your program mostly waits: for a server, a database or a time. Three questions of one second then take one second together. The results stand in the order of the functions.

```duoryn
fn price(item: Text) -> Int uses clock {
    // As if a server needed some time for the answer
    sleepMillis(20)
    return 100 * item.len
}

fn main() uses clock, console {
    let both = together([() => price("tea"), () => price("coffee")])
    print(both[0], both[1])
    print(["bread", "salt", "rice"].togetherMap(price).sum())
}
```

```output
300 600
1300
```

`togetherMap` hands every item of a list to one function. All results have the same type. When one function may fail, let it give a `Result`, so the others keep theirs.

Everything runs in one process, one function at a time, and another one gets its turn only while one waits. Heavy calculations do not get faster this way, `parallelMap` is for them. At most 32 functions are at work at the same time, and a second value such as `together(functions, 100)` allows more.

```edges
uses clock
fn double(n: Int) -> Int { return 2 * n }
fn later(n: Int) -> Int uses clock { sleepMillis(20 - 5 * n) return n }
fn check(n: Int) -> Result<Int> { return if n > 1 { Err("too large") } else { Ok(n) } }
let none: List<Int> = []
> none.togetherMap(double)
= []
> [1, 2, 3].togetherMap(later)
# The third one is ready first, and the order stays.
= [1,2,3]
> [1, 2].togetherMap(check).map(r => r.isOk())
= [true,false]
> together([() => double(1), () => double(5)])
= [2,10]
> [1, 2, 3].togetherMap(later, 1)
# One after the other.
= [1,2,3]
> [1, 2].togetherMap(double, 0)
! expected at least one function at a time, found 0
> [1, 9223372036854775807].togetherMap(double)
! integer overflow, the result needs more than 64 bits
> ["a"].togetherMap(double)
x E206  togetherMap needs a function from Text with a result, its name or x => ..., got fn double(n: Int) -> Int
```

### waitForOthers, wakeOthers
Let one function of `together` sleep until another one has something for it.
Words: condition variable, event, signal, notify, channel, await event, producer consumer, wake up, queue
Form: `waitForOthers(timeoutMillis: Int) -> Bool uses clock`, `wakeOthers() uses clock`

One function makes something and another one waits for it. Put the work into a variable outside of functions and call `wakeOthers()`. All others that sleep in `waitForOthers` then go on and look whether there is something to do.

```duoryn
var orders: List<Text> = []
var done = false

fn main() uses clock, console, workspace {
    together([() => cook(), () => take()])
}

fn take() -> Int uses clock, workspace {
    for order in ["tea", "soup"] {
        sleepMillis(20)
        orders = orders + [order]
        wakeOthers()
    }
    done = true
    wakeOthers()
    return 0
}

fn cook() -> Int uses clock, console, workspace {
    while !done || orders.len > 0 {
        if orders.len == 0 {
            waitForOthers(-1)
            continue
        }
        print("cooking", orders[0])
        orders = orders.slice(1, orders.len)
    }
    return 0
}
```

```output
cooking tea
cooking soup
```

The number says for how many milliseconds to sleep at most, and -1 means as long as it takes. The result is `true` when somebody has called `wakeOthers`, and `false` when the time is over. A call that came since the last wait counts too, so none gets lost. Always look again after waking, as `cook` does, because the call may have been for somebody else.

With -1 and nobody left who could call `wakeOthers` the program waits forever. `wakeOthers` also wakes a window of the module [ui](/docs/libraries/ui), so its next picture shows the new values.

```edges
uses clock
> together([() => waitForOthers(10)])
# Nobody calls `wakeOthers`, so the time runs out.
= [false]
> together([() => waitForOthers(1000), () => { wakeOthers() return false }])
= [true,false]
> waitForOthers(10)
! waitForOthers belongs into a function of together, where another one can call wakeOthers
```
