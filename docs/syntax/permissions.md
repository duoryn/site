---
title: Permissions and promises
group: Syntax
summary: See and limit what a function may reach, and what it may keep in memory.
from: Syntax
guide: Contracts
---

## Permissions and promises

A function says in its head what it may touch: files, the network, the clock. So you see from the first line what it can do. The promises about memory further down are for programs with narrow limits. You can leave them out while you learn.

### uses
Name what a function may do besides calculating, such as reading files.
Words: permission, capability, effect, E303, access, allow, files, network, console
Form: `fn NAME() uses PERMISSION, PERMISSION { ... }`

Without `uses` a function may only print. With it, the list is complete, so add `console` when the function prints too. Whoever calls the function needs the same permissions. The compiler prints the list that you have to write.

| Permission | Allows |
| --- | --- |
| `console` | Print |
| `input`, `args`, `env` | Read what the user types, the arguments, the environment |
| `files`, `database` | Read and write files, or the store |
| `clock`, `random` | Read the time and wait, get random numbers |
| `net`, `connect` | Be a server, call other servers |
| `process` | Start other programs |

```duoryn
fn save(path: Text, note: Text) -> Result<Text> uses files {
    writeFile(path, note)?
    return readText(path)
}

fn main() uses files, console {
    print(save("note.txt", "buy milk")?)
}
```

```output
buy milk
```

```edges
fn save(note: Text) -> Result<Bool> uses files { return writeFile("note.txt", note) }
> save("milk")?
# Who calls the function needs the same permission.
x E303  missing permission files in function main, save in line 3 needs files. Write uses console, files, or run duoryn check --fix
> readText("note.txt")?
x E303  missing permission files in function main, readText in line 3 needs files. Write uses console, files, or run duoryn check --fix
> readLine()?.getOr("")
x E303  missing permission input in function main, readLine in line 3 needs input. Write uses console, input, or run duoryn check --fix
> unixMillis() > 0
x E303  missing permission clock in function main, unixMillis in line 3 needs clock. Write uses console, clock, or run duoryn check --fix
> environment("PORT")
x E303  missing permission env in function main, environment in line 3 needs env. Write uses console, env, or run duoryn check --fix
> tryArg(0)
x E303  missing permission args in function main, tryArg in line 3 needs args. Write uses console, args, or run duoryn check --fix
> randomBytes(4)?.len
x E303  missing permission random in function main, randomBytes in line 3 needs random. Write uses console, random, or run duoryn check --fix
```

### none
Promise that a function only calculates and touches nothing outside.
Words: pure function, no side effects, permission, cannot print
Form: `fn NAME() uses none { ... }`

Then it cannot even print. The same arguments give the same result every time.

```duoryn
fn netPrice(gross: Int) -> Int uses none {
    return gross * 100 / 119
}

fn main() {
    print(netPrice(11900))
}
```

```output
10000
```

```edges
fn netPrice(gross: Int) -> Int uses none { return gross * 100 / 119 }
fn shown<T>(value: T) -> T uses none {
    print(toJson(value))
    return value
}
> netPrice(11900)
= 10000
> netPrice(1)
= 0
> shown(5)
# `print` is not allowed there.
x E303  missing permission console in function shown, print in line 3 needs console. Write uses console, or run duoryn check --fix
```

### noalloc
Promise that a function takes no new memory.
Words: no allocation, heap, malloc, free, allocator, performance, garbage collection
Form: `fn NAME() noalloc { ... }`

The compiler checks the promise. It fits functions that read and calculate. Building a text or a list needs memory, so that is refused.

```duoryn
fn total(prices: List<Int>) -> Int noalloc uses none {
    var sum = 0
    for price in prices { sum += price }
    return sum
}

fn main() {
    print(total([250, 390, 120]))
}
```

```output
760
```

```edges
fn total(prices: List<Int>) -> Int noalloc uses none {
    var sum = 0
    for price in prices { sum += price }
    return sum
}
> total([])
= 0
> total([9223372036854775807, 1])
# A promise about memory does not prevent other mistakes.
! integer overflow, the result needs more than 64 bits
```

### retains
Limit how much memory the result of a function keeps in use.
Words: memory limit, keep alive, memory leak, slice, lifetime, release, free, reference
Form: `fn NAME() -> TYPE retains 16B { ... }`

You never free memory yourself. A small part of a large file can still keep more in use than you expect, and with `retains` the compiler proves that it does not. The units are `B`, `KiB` and `MiB`.

```duoryn
fn header(message: Bytes) -> Bytes retains 3B {
    return message.take(3)
}

fn main() {
    let message = "GET /orders/17 and a lot of other bytes"
    print(header(message).asText())
}
```

```output
GET
```

```edges
fn header(message: Bytes) -> Bytes retains 3B { return message.take(3) }
fn all<T>(message: Bytes, _more: T) -> Bytes retains 3B { return message }
> header("GET /orders").asText()
= "GET"
> header("GO").asText()
# Less than the limit is fine.
= "GO"
> header("").len
= 0
> all("GET /orders", 0).len
# The compiler refuses a function that may keep more.
x E301  the result may keep more than 3 bytes of a larger value, return a part with a known end such as data.take(3)
```

### peak
Set the most memory that may be in use while a function runs.
Words: memory limit, maximum memory, cap, budget, ulimit, out of memory
Form: `fn NAME() peak 8MiB { ... }`

It counts all memory of the program, also that of its callers. A program that needs more stops with a message.

```duoryn
fn main() peak 8MiB {
    let page = "duoryn ".repeat(1000)
    print(page.len)
}
```

```output
7000
```

```edges
fn page(times: Int) -> Int peak 1MiB { return "duoryn ".repeat(times).len }
> page(0)
= 0
> page(100000)
= 700000
> page(1000000)
! managed memory peak limit exceeded
> let photo = bytes(2000000)
  page(1) + photo.len
# The photo of the caller counts as well.
! managed memory peak limit exceeded
```
