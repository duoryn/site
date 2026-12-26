---
title: Compression
group: Data formats
summary: Make data smaller before you send or save it, in the formats gzip and Brotli.
module: compress
---

Compression writes the same data with fewer bytes. Long texts, JSON and HTML often shrink to a quarter. Pictures and videos are compressed already and gain nothing.

The module `compress` writes two formats that every browser reads: `"gzip"`, which also makes `.gz` files, and `"br"`, called Brotli. It only compresses. Reading compressed data back is the work of the browser or of a program such as `gunzip`.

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

Check the name of the format. With any other name than `"gzip"` or `"br"`, the data comes back as it was, without an error.

```duoryn
use compress

fn main() {
    print(compress("zip", "hello").asText())
}
```

```output
hello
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
