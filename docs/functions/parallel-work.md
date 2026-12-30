---
title: Parallel work
group: Programs
summary: Use all processors for one calculation.
from: Other programs and parallel work
hidden: startProgram, programEnded, endStarted, replaceProgram, talkProgram, confineProgram
guide: Parallel work
---

## Use all processors

### parallelMap
Run a function for every item of a list on all processors at the same time.
Words: threads, thread pool, async, concurrent, multicore, parallel for, rayon, openmp, speed up, pthread

The results stand in the order of the items. The function has one parameter, uses no permission, and may give a value of any type. It works on a copy of the data and changes nothing outside of itself, so there is nothing to lock. `item => work(item, limit)` lets it use the variables around it.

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

If the function fails for one item, the result is an error that names the item, counted from 0. The same happens when everything together takes more than 30 seconds. A second argument allows another number of milliseconds.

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
