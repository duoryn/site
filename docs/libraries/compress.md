---
title: Compression
group: Data and text
summary: Make data smaller before you send or save it, and read what others have compressed.
module: compress, unpack
---

```duoryn
use compress

fn main() {
    let page = "<p>One line of a long page.</p>\n".repeat(500)
    let packed = compress("gzip", page)
    print(page.len, "bytes before")
    print(packed.len < 1000)
}
```

```output
16000 bytes before
true
```

Compression writes the same data with fewer bytes. Long texts, JSON and HTML often shrink to a quarter. Pictures and videos are compressed already and gain nothing.

The module `compress` writes two formats that every browser reads: `"gzip"`, which also makes `.gz` files, and `"br"`, called Brotli. It also writes `"deflate"`, which PNG pictures have inside, and `"raw"`, which ZIP files have inside. `decompress` reads all four. The module `unpack` reads Zstandard, LZ4 and Snappy, which databases and message servers use.

In a server, `compressed(response)` from the module `web` does all of this for you.

## Compress a value

### compress
Compress a complete text or other bytes in one step.
Words: gzip, brotli, zip, deflate, shrink, make smaller, gz file, zlib

The result is Bytes, not Text, because it holds arbitrary bytes.

```duoryn
use compress

fn main() {
    let text = "All work and no play makes Jack a dull boy.\n".repeat(200)
    let packed = compress("gzip", text)
    print(text.len)
    print(packed.len < text.len / 20)
}
```

```output
8800
true
```

Save the result with `writeFile` and you have a `.gz` file.

```duoryn
use compress

fn main() uses files, console {
    let log = "2026-12-24 09:00 order received\n".repeat(1000)
    writeFile("orders.log.gz", compress("gzip", log))?
    print(fileInfo("orders.log.gz")?[0] < log.len)
}
```

```output
true
```

The name of the format is `"gzip"`, `"br"`, `"deflate"` or `"raw"`. With an empty name the data stays as it is, and any other name stops the program.

```duoryn
use compress

fn main() {
    print(compress("", "hello").asText())
}
```

```output
hello
```

```edges
use crypto
> hexText(compress("br", ""))
# Also nothing at all needs a few bytes.
= "630003"
> compress("gzip", "").len
= 20
> compress("gzip", "a").len
# A very short text becomes longer.
= 26
> decompress("deflate", compress("deflate", "tea"), 100)?.asText()
= "tea"
> compress("gzip", "tea").len - compress("raw", "tea").len
# The same bytes without the frame around them.
= 18
> compress("gzip", "a".repeat(100000)).len < 1000
= true
> hexText(compress("gzip", "tea").take(3))
# Every gzip file starts with `1f 8b 08`.
= "1f8b08"
> compress("gzip", "tea") == compress("gzip", "tea")
# There is no date in it, so the same data gives the same bytes.
= true
> compress("GZIP", "tea").asText()
# The name stands in small letters.
! expected gzip, br, deflate, raw or an empty text, found GZIP
> compress("", "tea").asText()
= "tea"
> compress("gzip", "tea").asText()
! invalid UTF-8 at byte 1
> tryText(compress("gzip", "tea"))
= Err("invalid UTF-8 at byte 1")
> let once = compress("gzip", "tea ".repeat(1000))
  compress("gzip", once).len > once.len
# A second time makes it larger.
= true
> compress("tea", "gzip").asText()
# The name of the format stands in front, here the two are mixed up.
! expected gzip, br, deflate, raw or an empty text, found tea
> compress("gzip", 5)
x E206  wrong arguments to compress: got (Text, Int), it is declared as fn compress(encoding: Text, data: Bytes) -> Bytes
```

### encodingFor
Choose the best format that a browser accepts.
Words: accept-encoding, content-encoding, browser, header, negotiate, http

A browser tells in the header `Accept-Encoding` what it can read. The result is `"br"`, `"gzip"`, or `""` for no compression.

```duoryn
use compress

fn main() {
    print(encodingFor("gzip, deflate, br"))
    print(encodingFor("gzip"))
    print(encodingFor("") == "")
}
```

```output
br
gzip
true
```

```edges
> encodingFor("gzip, br")
= "br"
> encodingFor("br;q=0.5, gzip")
# The number behind `q=` says how much the browser likes a format.
= "gzip"
> encodingFor("br;q=0, gzip")
# With 0 it does not want this one.
= "gzip"
> encodingFor("*")
= "br"
> encodingFor("*;q=0")
= ""
> encodingFor("identity, gzip;q=0.5")
= ""
> encodingFor("GZIP")
= "gzip"
> encodingFor("deflate, zstd")
= ""
> encodingFor("")
= ""
> encodingFor("gzip;q=x")
# A number that is none counts as 0.
= ""
> compress(encodingFor("deflate"), "tea").asText()
# No common format leaves the data as it is.
= "tea"
```

### decompress
Read data that somebody has compressed.
Words: gunzip, inflate, unzip, uncompress, extract, zlib, zip bomb

The names are `"gzip"`, `"br"`, `"deflate"` as in HTTP, zlib and PNG, and `"raw"` for the plain form in ZIP files. The last value is how many bytes the result may have, so a small message cannot fill your memory.

```duoryn
use compress

fn main() {
    let packed = compress("gzip", "tea and milk ".repeat(100))
    let data = decompress("gzip", packed, 10000)?
    print(data.len, data.slice(0, 12).asText())
}
```

```output
1300 tea and milk
```

```edges
use compress
> decompress("gzip", compress("gzip", "tea"), 3)?.asText()
= "tea"
> decompress("gzip", compress("gzip", "tea"), 2)?.len
! the content has more than 2 bytes
> decompress("gzip", "no gzip".asBytes(), 100)?.len
! this is not gzip data
> decompress("gzip", bytes(0), 100)?.len
! the compressed data ends too early
> decompress("", "tea".asBytes(), 100)?.asText()
# Without a name nothing is compressed.
= "tea"
> decompress("br", compress("br", "tea"), 100)?.len
= 3
```

## Compress in parts

Use these three for data that you do not have in memory at once, such as a long answer of a server. A `Compression` keeps the state between the parts. After every step its field `data` holds the bytes to send or save next.

### compressStart, compressPart, compressEnd
Compress a long stream of data, one part after the other.
Words: streaming, chunks, large file, incremental, gzip stream, flush

Always call all three in this order, and hand the last result to the next call. Do not leave out the `data` of the start and of the end.

```duoryn
use compress

fn main() uses files, console {
    var state = compressStart("gzip")
    writeFile("days.gz", state.data)?
    for day in ["Monday\n", "Tuesday\n", "Wednesday\n"] {
        state = compressPart(state, day)
        appendFile("days.gz", state.data)?
    }
    appendFile("days.gz", compressEnd(state).data)?
    print(fileInfo("days.gz")?[0] > 0)
}
```

```output
true
```

For short parts such as these the result is larger than the text. Collect at least some thousand bytes for each part.

```edges
use crypto
> compressStart("gzip").data.len
= 10
> hexText(compressStart("br").data)
= "6300"
> compressStart("zip").data.len
# This name is not known.
! expected gzip, br, deflate, raw or an empty text, found zip
> compressPart(compressStart("zip"), "tea").data.asText()
! expected gzip, br, deflate, raw or an empty text, found zip
> compressPart(compressStart("gzip"), "").data.len
= 0
> let start = compressStart("gzip")
  let part = compressPart(start, "tea")
  start.data + part.data + compressEnd(part).data == compress("gzip", "tea")
= true
> let start = compressStart("gzip")
  let first = compressPart(start, "te")
  let second = compressPart(first, "a")
  let whole = start.data + first.data + second.data + compressEnd(second).data
  [whole.len, compress("gzip", "tea").len]
# Every part costs some bytes.
= [33,28]
> let start = compressStart("gzip")
  start.data + compressEnd(start).data == compress("gzip", "")
= true
> compressEnd(compressStart("gzip")).data.len
= 10
> let part = compressPart(compressStart("gzip"), "tea")
  compressPart(part, "").size
# The state counts the bytes before the compression.
= 3
```

## Check data for damage

### crc32
Work out a checksum, a number that changes when the data changes.
Words: checksum, hash, crc, integrity, corrupted file, png

Compare the numbers before and after a transfer. This finds accidents only. It gives no protection against somebody who changes the data on purpose, use `sha256` from the module `crypto` for that.

```duoryn
use compress

fn main() {
    print(crc32("hello"))
    print(crc32("hallo"))
    print(crc32("hello") == crc32("hello"))
}
```

```output
907060870
3111268817
true
```

```edges
> crc32("")
= 0
> crc32("a")
= 3904355907
> crc32("A")
= 3554254475
> crc32("a ") == crc32("a")
= false
> crc32(bytes(1)) == crc32(bytes(2))
# Zero bytes count, too.
= false
> crc32("123456789")
# The usual test value of this checksum, `cbf43926` in hex.
= 3421780262
> crc32("tea") == crc32c("tea")
# These are two different checksums.
= false
> crc32("tea".asBytes()) == crc32("tea")
= true
> crc32(5)
x E206  wrong arguments to crc32: got (Int), it is declared as fn crc32(data: Bytes) -> Int
```

### adler32
Work out the checksum that stands at the end of data in the format of zlib.
Words: checksum, zlib, adler, png, rolling checksum

`compress("deflate", data)` adds it by itself and `decompress` compares it. You need it only when you read or write such data by hand. For your own files `crc32` is the better choice.

```duoryn
use compress

fn main() {
    print(adler32("hello"))
    print(adler32("hallo"))
}
```

```output
103547413
102498833
```

```edges
> adler32("")
= 1
> adler32("a")
= 6422626
> adler32("Wikipedia")
# The usual test value, `11e60398` in hex.
= 300286872
```

## Read what other programs have packed

### unpackZstd, unpackLz4, unpackSnappy
Read data that was packed with Zstandard, LZ4 or Snappy.
Words: zstd, zst, lz4, snappy, decompress, parquet, kafka

The second value is the most that may come out, because a few bytes can unpack to gigabytes. This module only reads these formats. To write, use `compress`.

```duoryn
use crypto
use unpack

fn main() {
    // The word tea, packed with the program zstd
    let packed = fromHex("28b52ffd2003190000746561")?
    print(unpackZstd(packed, 1000)?.asText())
}
```

```output
tea
```

```edges
use crypto
use unpack
> unpackSnappy(fromHex("0308746561")?, 1000)?.asText()
= "tea"
> unpackSnappy(fromHex("0308746561")?, 2).isOk()
# More than 2 bytes come out.
= false
> unpackZstd("tea", 1000).isOk()
= false
> unpackLz4("tea", 1000).isOk()
= false
> unpackZstd("", 1000).isOk()
= false
> unpackZstd("tea")
x E206  wrong arguments to unpackZstd: got (Bytes), it is declared as fn unpackZstd(data: Bytes, most: Int) -> Result<Bytes>
```

### xxh64, xxh32
Get the checksums that Zstandard and LZ4 use.
Words: xxhash, checksum, fast hash

They are quick and find damage, but no attack, because anybody can make data with the checksum that they want. Against that, use `sha256`.

```duoryn
use unpack

fn main() {
    print(xxh32("tea"))
    print(xxh64("tea") == xxh64("Tea"))
}
```

```output
2125363632
false
```

```edges
use unpack
> xxh32("")
= 46947589
> xxh64("")
# The upper half of these numbers is negative as an Int.
= -1205034819632174695
> xxh64("tea") == xxh64("tea")
= true
> xxh64(5)
x E206  wrong arguments to xxh64: got (Int), it is declared as fn xxh64(data: Bytes) -> Int
```
