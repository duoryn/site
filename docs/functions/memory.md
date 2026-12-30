---
title: Memory
group: Programs
summary: Measure how much memory your values take, and keep a value from one request to the next.
from: Memory
guide: Variables of the process
programs: future, blocks, retention
---

You never ask for memory and never give it back. A value takes memory when it is made, and the memory is free again after its last use. There is no `malloc`, no `free` and no `delete`.

The functions under Measure change nothing. They help when a program takes more memory than you expect, or when it is slow because it copies large values. Only `memoryUsed` counts the memory of the whole process, the others count the bytes in texts, Bytes and lists. For a finished report without changes to the program, run `duoryn profile FILE` or `duoryn simulate FILE`.

## Measure

### memoryLive, memoryPeak
Get the bytes that all values take now, and the most that they took so far.
Words: memory usage, heap size, malloc, free, garbage collection, memory leak, ram, sizeof

```duoryn
fn main() {
    let photo = bytes(5000000, 200)
    print(photo.len)
    print(memoryLive() >= 5000000)
    print(photo[0])
    print(memoryLive() < 1000)
    print(memoryPeak() >= 5000000)
}
```

```output
5000000
true
200
true
true
```

The second line is `true` because a line below still needs the photo. After the last use of `photo` its memory is free, although `main` still runs.

```edges
> memoryLive()
# Nothing takes memory yet.
= 0
> let n = 5
  memoryLive() + n - n
# An Int takes none, only texts, Bytes, lists and the like do.
= 0
> let photo = bytes(1000000)
  memoryLive() >= photo.len
= true
> let photo = bytes(1000000)
  let size = photo.len
  memoryLive() < size
# No later line uses the photo, so its memory is free again.
= true
> let photo = bytes(1000000)
  let size = photo.len
  memoryPeak() >= size
# The peak never goes down.
= true
> memoryLive
x E205  memoryLive is a function, a call is written memoryLive(...)
```

### memoryCopied, memoryShared
Get how many bytes the program copied so far, and how many it could share instead.
Words: copy, memcpy, clone, reference, slow program, performance, copy on write, move

A second variable for the same value copies nothing. Only when one of the two changes, a copy is made, so that the other one keeps its value. This is called copy on write.

```duoryn
fn main() {
    var draft = bytes(200000, 65)
    let original = draft
    print(memoryCopied())
    draft[0] = 66
    print(memoryCopied())
    print(original[0])
    print(draft[0])
}
```

```output
0
200000
65
66
```

A `slice` of a large value shares the memory of the whole, apart from small pieces at its ends. The last line of this program is there so that both values are still needed.

```duoryn
fn main() {
    let film = bytes(10000000, 7)
    let scene = film.slice(1000000, 5000000)
    print(memoryShared() > 3900000)
    print(memoryCopied() < 10000)
    print(scene.len + film.len)
}
```

```output
true
true
14000000
```

```edges
> memoryCopied()
= 0
> var list = filledList(1000, 0)
  list[0] = 1
  memoryCopied() + list[1]
# Nobody else holds the list, so it changes in place.
= 0
> var list = filledList(1000, 0)
  let other = list
  memoryCopied() + list[0] + other[0]
# A second name alone copies nothing.
= 0
> var list = filledList(1000, 0)
  let other = list
  list[0] = 1
  list[1] = 1
  memoryCopied() + other[0] + list[2]
# Only the first change copies: 1000 items of 8 bytes.
= 8000
> let film = bytes(1000000)
  let scene = film.slice(0, 10)
  memoryShared() + film[0] + scene[0]
# Such a small part is copied and not shared.
= 0
> let film = bytes(1000000)
  let scene = film.slice(0, 500000)
  memoryShared() + film[0] + scene[0] > 400000
= true
```

### memoryUsed
See how much memory the program has from the system now.
Words: rss, heap size, out of memory, limit, usage

This counts all values, also lists, records and maps, in whole pages. A program that takes in what others send can refuse more before the machine is full.

```duoryn
fn main() {
    let before = memoryUsed()
    let data = bytes(10000000, 1)
    print(memoryUsed() - before >= data.len)
}
```

```output
true
```

```edges
> memoryUsed() >= 0
= true
> memoryUsed(1)
x E205  wrong arguments to memoryUsed: got (Int), write memoryUsed() -> Int
```

## Remember something

### exchange
Take the value out of a variable of the process and put another one there.
Words: global variable, static, cache, module state, memoize, swap, replace

A `var` outside of functions keeps its value as long as the process runs, so a worker of a server remembers what it has worked out. It changes only as a whole. Take a list or a map out with `exchange` before you change it, then nothing is copied.

```duoryn
var prices: Map<Text, Int> = emptyMap()

fn price(name: Text) -> Int uses workspace {
    match prices.get(name) {
        Some(known) { return known }
        None {}
    }
    let found = 3 * name.len
    var all = exchange(prices, emptyMap())
    all[name] = found
    prices = all
    return found
}

fn main() uses workspace, console {
    print(price("tea"), price("tea"), prices.len)
}
```

```output
9 9 1
```

Each process has a value of its own. What all workers have to know belongs into `workSet`, the shared memory or a store.

```edges
uses workspace
> let x = 1
  exchange(x, 2)
x E205  wrong arguments to exchange: got (Int, Int), write exchange(variable, value: T) -> T uses workspace
```
