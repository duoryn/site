---
title: Numbers in file formats
group: Data and text
summary: Read and write numbers with the highest byte first, as most file formats and network protocols have them.
module: binary
---

```duoryn
use binary

fn main() {
    // A PNG file begins with these eight bytes, and its width and height stand at 16 and 20.
    let start = bytesOf([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
    var file = start + bytes(16)
    file = file.putHighNumber(16, 4, 640)
    file = file.putHighNumber(20, 4, 480)
    print(file.take(8) == start)
    print(file.highNumberAt(16, 4), "x", file.highNumberAt(20, 4))
}
```

```output
true
640 x 480
```

A number that is larger than 255 needs several bytes. There are two orders for them. Most file formats and network protocols write the highest byte first, called big endian: 258 is `01 02`. This module is for them.

Some formats, such as ZIP, WAV and BMP, have the lowest byte first, called little endian. For these take `data.numberAt(at, size)` and `data.putNumber(at, size, n)`, which need no module, see [Bytes](/docs/functions/bytes). The description of a format says which order it has.

## Bytes from numbers

### bytesOf
Make bytes from a list of numbers.
Words: byte array, Uint8Array, bytes literal, buffer, magic number, signature

Each number goes from 0 to 255. With `0x` you can write them as they stand in the description of a format.

```duoryn
use binary

fn main() {
    let zip = bytesOf([0x50, 0x4b, 3, 4])
    let file = zip + "the rest".asBytes()
    print(file.len, file.take(4) == zip)
}
```

```output
12 true
```

```edges
> bytesOf([]).len
= 0
> bytesOf([72, 105]).asText()
= "Hi"
> bytesOf([256]).len
! expected a byte from 0 to 255, found 256
> bytesOf([-1]).len
! expected a byte from 0 to 255, found -1
```

## Numbers with the highest byte first

### highNumberAt
Read a number out of bytes.
Words: big endian, network byte order, ntohl, ntohs, readUInt32BE, getUint32, struct unpack, parse binary

The first value is the position of its first byte, and the second one how many bytes it has, from 1 to 7.

```duoryn
use binary

fn main() {
    let packet = bytesOf([0x01, 0x02, 0xff, 0xff])
    print(packet.highNumberAt(0, 2))
    print(packet.highNumberAt(2, 2))
    print(packet.numberAt(0, 2))
}
```

```output
258
65535
513
```

The last line reads the same two bytes in the other order.

```edges
let data = bytesOf([0, 0, 1, 2])
> data.highNumberAt(0, 4)
= 258
> data.highNumberAt(3, 1)
= 2
> data.highNumberAt(2, 4)
# The bytes have to be there.
! 4 bytes from 2 outside range, the buffer has 4 bytes
> data.highNumberAt(0, 8)
! expected 1 to 7 bytes for a number, intAt and putInt take 8, found 8
> bytes(8, 255).highNumberAt(0, 7)
# A number is never below zero.
= 72057594037927935
```

### putHighNumber
Write a number into bytes.
Words: big endian, network byte order, htonl, htons, writeUInt32BE, setUint32, struct pack, build packet, header

The bytes have to be there before, for example from `bytes(4)`. The function gives the changed bytes, so put them into the same variable again. Then nothing is copied.

```duoryn
use binary

fn framed(message: Text) -> Bytes {
    var out = bytes(4) + message.asBytes()
    out = out.putHighNumber(0, 4, message.len)
    return out
}

fn main() {
    let packet = framed("hello")
    print(packet.len, packet.highNumberAt(0, 4), packet.slice(4).asText())
}
```

```output
9 5 hello
```

Many protocols send a message this way: first its length in four bytes, then the message.

```edges
> bytes(2).putHighNumber(0, 2, 258).highNumberAt(0, 2)
= 258
> bytes(2).putHighNumber(0, 1, 256).len
# A number that is too large stops the program and is never cut.
! 256 does not fit into 1 byte
> bytes(2).putHighNumber(0, 2, -1).len
! -1 does not fit into 2 bytes
> bytes(2).putHighNumber(1, 2, 5).len
! 2 bytes from 1 outside range, the buffer has 2 bytes
> bytes(8).putHighNumber(0, 8, 5).len
! expected 1 to 7 bytes for a number, found 8
```
