---
title: Object storage
group: Data and queues
summary: Keep files in a store of a cloud or a server of your own that speaks the S3 protocol.
module: s3
---

An object store keeps files under a name, the key, such as `cats/ada.png`. A bucket is a named place in the store for many such objects. There are no folders: the `/` is only a part of the key. Most stores understand the S3 protocol that this module speaks.

An `S3Bucket` holds the address of the store, the name of the bucket and the two parts of your access key. Read both parts from the environment, never write them into the program. The examples that load or store something need such a store.

## Store and load

### s3Put
Store a file under a key, also in place of an old one.
Words: upload, write, save file, put object, bucket, cloud, backup

The headers in the last list are kept with the file. `Content-Type` tells a browser later what it is. The result is the ETag, a short text that changes with the contents.

```duoryn check
use s3

fn main() uses connect, files, clock, random, env, console {
    let pictures = S3Bucket { endpoint: "https://s3.example.com", region: "eu-1", name: "pictures", keyId: environment("S3_KEY_ID")?, secret: environment("S3_SECRET")? }
    let data = readFile("ada.png")?
    let etag = s3Put(pictures, "cats/ada.png", data, ["Content-Type: image/png"])?
    print("stored " + etag)
}
```

The whole file is in memory while it travels. A name that a user has chosen is best only the end of a key, behind an id of your own, as in `"up/" + timeUuid() + "/" + name`. Then nobody can overwrite the file of another.

### s3Get
Load a file, or `None` when there is none with this key.
Words: download, read, get object, fetch file, load

`data` holds the bytes. A file above `maxBytes` of the bucket, 64 MiB unless you change it, is an error.

```duoryn check
use s3

fn main() uses connect, files, clock, random, env, console {
    let pictures = S3Bucket { endpoint: "https://s3.example.com", region: "eu-1", name: "pictures", keyId: environment("S3_KEY_ID")?, secret: environment("S3_SECRET")? }
    match s3Get(pictures, "cats/ada.png")? {
        Some(picture) {
            writeFile("ada.png", picture.data)?
            print(picture.contentType + ", " + intText(picture.size) + " bytes")
        }
        None { print("there is no such picture") }
    }
}
```

### s3GetRange
Load only a part of a file.
Words: partial download, range, slice, resume, first bytes, large file, chunk

The positions count from 0, and the second one is not included, as in `slice`. So you can also read a large file in pieces.

```duoryn check
use s3

fn main() uses connect, files, clock, random, env, console {
    let logs = S3Bucket { endpoint: "https://s3.example.com", region: "eu-1", name: "logs", keyId: environment("S3_KEY_ID")?, secret: environment("S3_SECRET")? }
    match s3GetRange(logs, "2026/december.log", 0, 1000)? {
        Some(part) { print(intText(part.data.len) + " of " + intText(part.size) + " bytes") }
        None { print("no such log") }
    }
}
```

### s3Head
Ask for the size, the type and the time of a file without loading it.
Words: exists, stat, metadata, size, last modified, properties, head object

`modified` is in milliseconds since 1970. `None` can also mean that the bucket is missing.

```duoryn check
use s3

fn main() uses connect, files, clock, random, env, console {
    let pictures = S3Bucket { endpoint: "https://s3.example.com", region: "eu-1", name: "pictures", keyId: environment("S3_KEY_ID")?, secret: environment("S3_SECRET")? }
    match s3Head(pictures, "cats/ada.png")? {
        Some(info) { print(intText(info.size) + " bytes, " + info.contentType) }
        None { print("not there") }
    }
}
```

### s3Delete
Delete a file from the store.
Words: remove, erase, unlink, delete object

A key without a file is no error, so you cannot learn from the result whether there was one.

```duoryn check
use s3

fn main() uses connect, files, clock, random, env, console {
    let pictures = S3Bucket { endpoint: "https://s3.example.com", region: "eu-1", name: "pictures", keyId: environment("S3_KEY_ID")?, secret: environment("S3_SECRET")? }
    s3Delete(pictures, "cats/ada.png")?
    print("gone")
}
```

### s3List
List the files whose keys start with a text.
Words: ls, dir, list objects, folder, browse, prefix, all files

One call returns up to 1,000 files. Give `next` of the answer to the next call. It is empty after the last page.

```duoryn check
use s3

fn main() uses connect, files, clock, random, env, console {
    let pictures = S3Bucket { endpoint: "https://s3.example.com", region: "eu-1", name: "pictures", keyId: environment("S3_KEY_ID")?, secret: environment("S3_SECRET")? }
    var page = s3List(pictures, "cats/", "")?
    while true {
        for entry in page.objects { print(entry.key + " " + intText(entry.size)) }
        if page.next == "" { break }
        page = s3List(pictures, "cats/", page.next)?
    }
}
```

## Links and other requests

### s3Link
Make a link that lets a browser load or store one file for some time.
Words: presigned url, signed url, share, temporary link, upload from browser, download link

Use the method `GET` to load and `PUT` to store. The browser then speaks to the store directly, and the file does not pass through your server. Whoever has the link can use it until its time is over, so treat it like a password. This function only calculates and sends nothing.

```duoryn
use s3

fn main() {
    let pictures = S3Bucket { endpoint: "https://s3.example.com", region: "eu-1", name: "pictures", keyId: "example-id", secret: "example-only" }
    let now = 1798761600000
    let link = s3Link(pictures, "GET", "cats/ada.png", 3600, now)?
    print(link.split("?")[0])
    print(link.contains("X-Amz-Expires=3600"))
}
```

```output
https://s3.example.com/pictures/cats/ada.png
true
```

In your program, `now` is `unixMillis()`. The time before it is in seconds, 3,600 for an hour and at most seven days.

### s3Request
Prepare a signed request for anything that has no function here.
Words: create bucket, copy object, custom request, sign, signature, sigv4

`fetch` of the module `client` sends it. An empty key stands for the bucket itself, so this program makes a new bucket.

```duoryn check
use client
use s3

fn main() uses connect, files, clock, random, env, console {
    let pictures = S3Bucket { endpoint: "https://s3.example.com", region: "eu-1", name: "pictures", keyId: environment("S3_KEY_ID")?, secret: environment("S3_SECRET")? }
    let request = s3Request(pictures, "PUT", "", emptyMap(), [], "", unixMillis())?
    print(fetch(request)?.status)
}
```
