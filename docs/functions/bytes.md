---
title: Bytes
group: Values
summary: Raw data such as pictures, compressed files and network messages, byte by byte.
from: Bytes
---

`Bytes` is a row of numbers from 0 to 255. Use it for data that is no text. Everything that wants Bytes also takes a Text, so `"abc"` needs no conversion on the way in. On the way out, from Bytes to a Text, use `tryText`.

| You want | Use |
| --- | --- |
| Read or change one byte | `data[i]`, and `data[i] = 255` for a `var` |
| Join two values | `a + b` |
| Go through all bytes | `for byte in data { ... }` |
| Show them as text | `hexText(data)` or `base64(data)` from the module `crypto` |

## Make and measure

### bytes
Make a row of bytes, all zeros or all the same.
Words: buffer, byte array, malloc, calloc, new char[], memset, allocate, zeros, vec![0; n]

The length never changes afterwards. To get more bytes, join two values with `+`.

```duoryn
fn main() {
    var data = bytes(4)
    data[0] = 255
    data[3] = 7
    for byte in data { print(byte) }
    print(bytes(3, 65).asText())
}
```

```output
255
0
0
7
AAA
```

### tryBytes
Make a row of bytes, with an error when the size or the value is not allowed.
Words: checked allocation, buffer size from outside, malloc failure, out of memory, limit

Use it when the size comes from a file or from the network.

```duoryn
fn main() {
    let wanted = 5000000000
    match tryBytes(wanted) {
        Ok(data) { print(data.len) }
        Err(reason) { print(reason) }
    }
    print(tryBytes(16)?.len)
}
```

```output
expected a size of 0 to 1 GiB, found 5000000000
16
```

### len
Get the number of bytes.
Words: length, size, count, sizeof, file size

```duoryn
fn main() {
    let message = "GET".asBytes() + bytes(5)
    print(message.len)
}
```

```output
8
```

## Read

### take
Get the first bytes, or all of them when there are fewer.
Words: first n, prefix, head, beginning, header, truncate, limit

`slice` would stop the program when the data is too short.

```duoryn
fn main() {
    let file = "PNG and the picture".asBytes()
    print(file.take(3).asText())
    print(file.take(1000).len)
}
```

```output
PNG
19
```

### slice
Cut out a part by its positions.
Words: subarray, part, range, sub, memcpy, span, [2..5]

The second position is the first byte that is left out. Without it, everything up to the end follows. Positions outside stop the program.

```duoryn
fn main() {
    let message = "LEN5hello".asBytes()
    print(message.slice(4).asText())
    print(message.slice(0, 3).asText())
}
```

```output
hello
LEN
```

### trySlice, tryByte
Get a part or a single byte, with an error for a position outside.
Words: bounds check, out of range, safe access, checked index, get, malformed input

Use them for data from outside, which can be shorter than it says.

```duoryn
fn main() {
    let message = "abc".asBytes()
    print(message.tryByte(0)?)
    match message.trySlice(1, 9) {
        Ok(part) { print(part.len) }
        Err(reason) { print(reason) }
    }
}
```

```output
97
slice from 1 to 9 outside range, the buffer has 3 bytes
```

### indexOf
Find the position of a byte or of several bytes.
Words: find, search, memchr, memmem, position, separator, not found

Without a match the result is the length of the data, not -1. A second argument says where to start.

```duoryn
fn main() {
    let message = "name=Ada;city=Rome".asBytes()
    let end = message.indexOf(";")
    print(message.slice(0, end).asText())
    print(message.indexOf("=", end))
    print(message.indexOf(0) == message.len)
}
```

```output
name=Ada
13
true
```

### intAt, numberAt
Read a number that is stored in several bytes.
Words: read int, uint16, uint32, int64, little endian, decode, binary format, unpack, from_le_bytes, memcpy

`numberAt(at, 4)` reads four bytes, `intAt(at)` always eight. The lowest byte comes first. For the other order, which many network protocols use, reverse the bytes of `intAt` with `swapBytes`, or add them up yourself.

```duoryn
fn main() {
    var header = bytes(12)
    header.putNumber(0, 4, 1920)
    header.putInt(4, -5)
    print(header.numberAt(0, 4))
    print(header.intAt(4))
}
```

```output
1920
-5
```

This reads two bytes with the highest one first.

```duoryn
fn main() {
    var port = bytes(2)
    port[0] = 31
    port[1] = 144
    print(port[0] * 256 + port[1])
}
```

```output
8080
```

## Change

A change needs a `var`. On a line of its own, `data.put(...)` changes the bytes in place. As a value, such as in `let next = data.put(...)`, it gives a changed copy.

### put
Write other bytes over a part of the data.
Words: overwrite, copy into, memcpy, set, patch, write at position, replace bytes

The length stays the same, so the part has to fit in.

```duoryn
fn main() {
    var ticket = "SEAT-00-OPEN".asBytes()
    ticket.put(5, "17")
    ticket.put(8, "SOLD")
    print(ticket.asText())
}
```

```output
SEAT-17-SOLD
```

### putInt, putNumber
Store a number in several bytes.
Words: write int, uint16, uint32, int64, little endian, encode, binary format, pack, to_le_bytes, serialize

`putNumber(at, size, value)` takes 1 to 7 bytes and no negative numbers, `putInt(at, value)` always 8 bytes. The lowest byte comes first.

```duoryn
fn main() {
    var entry = bytes(10)
    entry.putNumber(0, 2, 513)
    entry.putInt(2, 1000)
    print(entry[0])
    print(entry[1])
    print(entry.intAt(2))
}
```

```output
1
2
1000
```

### tryPut
Change one byte in a copy, with an error for a wrong position or value.
Words: checked write, set byte, out of range, bounds check, safe

```duoryn
fn main() {
    let light = bytes(3)
    match light.tryPut(0, 300) {
        Ok(next) { print(next[0]) }
        Err(reason) { print(reason) }
    }
    print(light.tryPut(0, 200)?[0])
}
```

```output
expected a byte from 0 to 255, found 300
200
```

## Bytes and text

### tryText
Turn bytes into a text, with an error when they are none.
Words: bytes to string, decode, utf-8, from_utf8, invalid utf-8, convert, toString

Use this one for everything from outside: files, requests, other programs.

```duoryn
fn main() {
    print(tryText("caf\u00e9".asBytes())?)
    match tryText(bytes(2, 255)) {
        Ok(text) { print(text) }
        Err(reason) { print(reason) }
    }
}
```

```output
café
invalid UTF-8 at byte 0
```

### asText
See bytes as a text when you know that they are one.
Words: bytes to string, decode, utf-8, from_utf8_unchecked, convert, toString

Other bytes stop the program. When you cut in the middle of a character such as `é`, this happens too.

```duoryn
fn main() {
    let line = "id=17;".asBytes()
    print(line.slice(3, 5).asText())
}
```

```output
17
```
