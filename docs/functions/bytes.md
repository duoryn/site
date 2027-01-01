---
title: Bytes
group: Values
summary: Raw data such as pictures, compressed files and network messages, byte by byte.
from: Bytes
guide: Files inside the program
---

`Bytes` is a row of numbers from 0 to 255. Use it for data that is no text. Everything that wants Bytes also takes a Text, so `"abc"` needs no conversion on the way in. On the way out, from Bytes to a Text, use `tryText`.

| You want | Use |
| --- | --- |
| Read or change one byte | `data[i]`, and `data[i] = 255` for a `var` |
| Join two values | `a + b` |
| Go through all bytes | `for byte in data { ... }` |
| Show them as text | `hexText(data)` or `base64(data)` from the module `crypto` |
| A file inside the finished program | `const LOGO: Bytes = embed("logo.png")` |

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

```edges
> bytes(3).len
= 3
> bytes(3)[2]
# Every byte is 0 at the start.
= 0
> bytes(3, 65).asText()
= "AAA"
> bytes(0).len
= 0
> bytes(-1).len
! expected a size of 0 to 1 GiB, found -1
> bytes(3, 256).len
! expected a byte from 0 to 255, found 256
> bytes(1073741825).len
! expected a size of 0 to 1 GiB, found 1073741825
> var data = bytes(2)
  data[2] = 1
  data[0]
! byte index 2 outside range, the buffer has 2 bytes
> var data = bytes(2)
  data[0] = 256
  data[0]
! expected a byte from 0 to 255, found 256
> let data = bytes(2)
  data[0] = 1
  data[0]
x E208  data cannot change, declare it with var in line 2
> var data = bytes(1)
  data += bytes(2)
  data.len
= 3
> bytes("tea")
# A text needs `"tea".asBytes()`.
x E205  wrong arguments to bytes: got (Text), write bytes(n: Int) -> Bytes or bytes(n: Int, value: Int) -> Bytes, text.asBytes() makes Bytes of a Text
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

```edges
> tryBytes(3)?.len
= 3
> tryBytes(0)?.len
= 0
> tryBytes(1073741825)?.len
# The `?` in `main` stops the program with the message.
! expected a size of 0 to 1 GiB, found 1073741825
> tryBytes(-1)?.len
! expected a size of 0 to 1 GiB, found -1
> tryBytes(2, 300)?.len
! expected a byte from 0 to 255, found 300
> tryBytes(2, 255)?[1]
= 255
> tryBytes(1073741825).getOr(bytes(0)).len
# With `getOr` the program goes on.
= 0
> tryBytes(2) == Ok(bytes(2))
= true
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

```edges
> bytes(0).len
= 0
> "ä".asBytes().len
= 2
> bytes(3).len - 1
# The position of the last byte.
= 2
> (bytes(2) + "abc").len
= 5
> let data = bytes(1000)
  data.slice(10, 20).len
= 10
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

```edges
let data = "hello".asBytes()
> data.take(2).asText()
= "he"
> data.take(0).len
= 0
> data.take(5).len
= 5
> data.take(6).len
# There is no error when there are fewer.
= 5
> bytes(0).take(3).len
= 0
> data.take(-1).len
! slice from 0 to -1 ends before it starts
> "hello".take(2)
# For a text write `"hello".slice(0, 2)`.
x E205  wrong arguments to take: got (Text, Int), write data.take(n: Int) -> Bytes, write text.slice(0, n)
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

```edges
let data = "hello".asBytes()
> data.slice(1, 3).asText()
= "el"
> data.slice(5).len
= 0
> data.slice(6).len
! slice from 6 to 5 outside range, the buffer has 5 bytes
> data.slice(0, 6).len
# `take(6)` gives what is there.
! slice from 0 to 6 outside range, the buffer has 5 bytes
> data.slice(3, 1).len
! slice from 3 to 1 ends before it starts
> data.slice(-1).len
! slice from -1 to 5 outside range, the buffer has 5 bytes
> data.slice(2, 2).len
= 0
> let part = "ä".asBytes().slice(0, 1)
  part[0]
# Bytes can be cut anywhere, only `asText` minds half a character.
= 195
> var greeting = "hello".asBytes()
  let part = greeting.slice(0, 2)
  greeting[0] = 74
  part.asText() + " " + greeting.asText()
# A part keeps its bytes when the data changes later.
= "he Jello"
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

```edges
let data = "abc".asBytes()
> data.tryByte(0)
= Ok(97)
> data.tryByte(3)
= Err("byte index 3 outside range, the buffer has 3 bytes")
> data.tryByte(-1)
= Err("byte index -1 outside range, the buffer has 3 bytes")
> bytes(0).tryByte(0).getOr(0)
= 0
> data.trySlice(1, 3)?.asText()
= "bc"
> data.trySlice(1, 9)?.len
# The `?` in `main` stops the program with the message.
! slice from 1 to 9 outside range, the buffer has 3 bytes
> data.trySlice(3, 3)?.len
= 0
> data.trySlice(2, 1)?.len
! slice from 2 to 1 ends before it starts
> data.trySlice(1)?.asText()
= "bc"
> data[3]
# Without `try` the program stops.
! byte index 3 outside range, the buffer has 3 bytes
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

```edges
let data = "banana".asBytes()
> data.indexOf("an")
= 1
> data.indexOf("an", 2)
= 3
> data.indexOf(97)
# 97 is the byte of the letter `a`.
= 1
> data.indexOf("x")
# Not found gives the length, not -1.
= 6
> data.indexOf("")
= 0
> data.indexOf("a", 6)
= 6
> data.indexOf("a", 7)
! search from 7 outside range, the text has 6 bytes
> data.indexOf(300)
! expected a byte from 0 to 255, found 300
> data.indexOf(-1)
! expected a byte from 0 to 255, found -1
> bytes(0).indexOf(0)
= 0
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

```edges
var data = bytes(8)
> data[0] = 1
  data[1] = 1
  data.numberAt(0, 2)
# The first byte counts 1, the second 256.
= 257
> data[7] = 1
  data.intAt(0)
= 72057594037927936
> bytes(8, 255).intAt(0)
= -1
> bytes(8, 255).numberAt(0, 4)
# There are no negative numbers here.
= 4294967295
> bytes(8, 255).numberAt(0, 7)
= 72057594037927935
> data.numberAt(0, 8)
# For eight bytes use `intAt`.
! expected 1 to 7 bytes for a number, intAt and putInt take 8, found 8
> data.numberAt(0, 0)
! expected 1 to 7 bytes for a number, intAt and putInt take 8, found 0
> data.intAt(1)
! 8 bytes from 1 outside range, the buffer has 8 bytes
> data.numberAt(7, 2)
! 2 bytes from 7 outside range, the buffer has 8 bytes
> data.numberAt(-1, 1)
! 1 bytes from -1 outside range, the buffer has 8 bytes
> data.numberAt(7, 1)
= 0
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

```edges
var data = "hello".asBytes()
> data.put(0, "J")
  data.asText()
= "Jello"
> data.put(3, "p!")
  data.asText()
= "help!"
> data.put(3, "p!!")
  data.asText()
! 3 bytes from 3 outside range, the buffer has 5 bytes
> data.put(5, "")
  data.asText()
= "hello"
> data.put(-1, "J")
  data.asText()
! 1 bytes from -1 outside range, the buffer has 5 bytes
> let next = data.put(0, "J")
  data.asText() + " " + next.asText()
# As a value it leaves the data alone.
= "hello Jello"
> let fixed = "hello".asBytes()
  fixed.put(0, "J")
  fixed.asText()
x E208  fixed cannot change, declare it with var in line 2
> var copy = data
  copy.put(0, "J")
  data.asText() + " " + copy.asText()
# A copy is independent.
= "hello Jello"
> data.put(0, "ä")
  data.asText()
# This letter takes the place of two bytes.
= "ällo"
> data.put(0, 74)
  data.asText()
# For a single number use `data[0] = 74`.
x E206  type mismatch: expected Bytes, got Int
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

```edges
var data = bytes(8)
> data.putNumber(0, 2, 258)
  [data[0], data[1]]
= [2,1]
> data.putNumber(0, 1, 255)
  data[0]
= 255
> data.putNumber(0, 1, 256)
  data[0]
! 256 does not fit into 1 byte without a sign
> data.putNumber(0, 4, -1)
  data[0]
! -1 does not fit into 4 bytes without a sign
> data.putNumber(0, 8, 1)
  data[0]
! expected 1 to 7 bytes for a number, intAt and putInt take 8, found 8
> data.putInt(0, -1)
  [data[0], data[7]]
= [255,255]
> data.putInt(1, 5)
  data[1]
! 8 bytes from 1 outside range, the buffer has 8 bytes
> data.putNumber(7, 2, 5)
  data[7]
! 2 bytes from 7 outside range, the buffer has 8 bytes
> data.putInt(0, 9223372036854775807)
  data.intAt(0)
= 9223372036854775807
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

```edges
let data = bytes(2)
> data.tryPut(0, 255)?[0]
= 255
> data.tryPut(0, 256)?.len
# The `?` in `main` stops the program with the message.
! expected a byte from 0 to 255, found 256
> data.tryPut(2, 1)?.len
! byte index 2 outside range, the buffer has 2 bytes
> data.tryPut(-1, 1)?.len
! byte index -1 outside range, the buffer has 2 bytes
> let next = data.tryPut(0, 7)?
  [data[0], next[0]]
# The original keeps its bytes.
= [0,7]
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

```edges
> tryText("tea".asBytes())
= Ok("tea")
> tryText(bytes(0))
= Ok("")
> tryText("ä".asBytes().slice(0, 1))
# Half a character is no text.
= Err("invalid UTF-8 at byte 0")
> tryText("tea".asBytes() + bytes(1, 255))
= Err("invalid UTF-8 at byte 3")
> tryText(bytes(1))
# A zero byte is allowed in a text.
= Ok("\u0000")
> tryText(bytes(3, 195)).getOr("?")
= "?"
> tryText("already a text")
= Ok("already a text")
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

```edges
> "tea".asBytes().asText()
= "tea"
> bytes(0).asText()
= ""
> bytes(2, 255).asText()
! invalid UTF-8 at byte 0
> "ä".asBytes().slice(1).asText()
! invalid UTF-8 at byte 0
> bytes(2, 65).asText() == "AA"
= true
> bytes(1).asText().len
= 1
```

## A file inside the program

### embed
Put a file into the program when it is built, such as a picture, a font or a page.
Words: include bytes, include_bytes, go:embed, embedFile, resource file, assets, bundle, xxd, static file, single file, ship with the program

The finished program then needs no file beside it and no permission for files. Give the bytes a name with `const`, because every place with `embed` has all of them once more. This small program has its own source inside:

```duoryn
const SOURCE: Bytes = embed("main.duo")

fn main() {
    let lines = tryText(SOURCE)?.lines()
    print("My source has", lines.len, "lines and begins with", lines[0])
}
```

```output
My source has 6 lines and begins with const SOURCE: Bytes = embed("main.duo")
```

The file lies beside the source file or in a folder below it. Its name is a text that stands right there, and not a variable.

```file shop/page.html
<h1>Open until six</h1>
```

```file shop/main.duo
const PAGE: Bytes = embed("page.html")

fn main() uses console { print(PAGE.asText().trim()) }
```

```console
$ duoryn build shop/main.duo -o shop.bin
shop.bin
$ rm shop/page.html
$ ./shop.bin
<h1>Open until six</h1>
```

After a change of the file build the program again. `duoryn lock` does not watch these files.

| You want | Write |
| --- | --- |
| A page of a server | `Response { contentType: "text/html; charset=utf-8", body: PAGE }` |
| A picture in a window | `readPng(embed("logo.png"), 1000000)?` |
| A font of your own | `readFont(embed("font.ttf"), 400)?` |

```edges
> embed("missing.png").len
x E112  cannot open missing.png, no such file or folder
> let name = "main.duo"
  embed(name).len
x E112  embed takes the name of a file as a text that stands here, such as embed("logo.png"), because the build reads it
> embed("../main.duo").len
x E112  embed takes a file beside this one or in a folder below it, such as embed("pictures/logo.png")
> embed("/etc/hostname").len
x E112  embed takes a file beside this one or in a folder below it, such as embed("pictures/logo.png")
> embed("main.duo").len > 20
= true
```
