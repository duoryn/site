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

```edges
uses connect, files, clock, random
var store = S3Bucket { endpoint: "http://127.0.0.1:1", name: "pictures", keyId: "id", secret: "secret" }
> s3Put(store, "cats/ada.png", "data", [])
# No store answers at this address.
= Err("connection refused: 127.0.0.1:1")
> s3Put(store, "", "data", [])
= Err("expected the key of an object, found an empty text")
> s3Put(store, "k".repeat(1025), "data", [])
= Err("a key has at most 1024 bytes, found 1025")
> s3Put(store, "ada.png", "data", ["image/png"])
= Err("expected a header such as \"Content-Type: image/png\", found a line without a name and a colon")
> s3Put(store, "ada.png", "data", ["Host: example.org"])
= Err("the header host stands there twice, or this module writes it")
> s3Put(store, "ada.png", "data")
# The list of the headers stays, also when it is empty.
x E206  wrong arguments to s3Put: got (S3Bucket, Text, Bytes), it is declared as fn s3Put(bucket: S3Bucket, key: Text, data: Bytes, headers: List<Text>) -> Result<Text>
> store.name = "my pictures"
  s3Put(store, "ada.png", "data", [])
= Err("expected the name of a bucket and a region of letters, digits, dots and hyphens, found \"my pictures\" and \"us-east-1\"")
> store.secret = ""
  s3Put(store, "ada.png", "data", [])
= Err("the bucket pictures needs a keyId and a secret")
> store.endpoint = "127.0.0.1:1"
  s3Put(store, "ada.png", "data", [])
# The address starts with `https://` or `http://`.
= Err("expected an endpoint such as \"https://s3.example.org\" without a path, a user and a password")
```

### s3PutFile
Store a file of the disk, of any size.
Words: upload large file, multipart, backup, big file, stream upload

`s3Put` holds the whole data in memory. This one reads a file above 8 MiB in parts, sends four of them at a time and takes about 40 MiB. A part that fails gets three more tries. The object appears when all parts are there, never half of it. The time limit of the bucket counts for each part.

```duoryn check
use s3

fn main() uses connect, files, clock, random, env, console {
    let copies = S3Bucket { endpoint: "https://s3.example.com", region: "eu-1", name: "copies", keyId: environment("S3_KEY_ID")?, secret: environment("S3_SECRET")? }
    let etag = s3PutFile(copies, "monday/app.db", "/var/lib/app/copy.db", [])?
    print("stored " + etag)
}
```

When the last answer of the store gets lost, the reason starts with `unclear whether the object is stored`. Then ask with `s3Head` or store the file again.

When the program is killed in the middle, the parts stay in the store and cost money. Most stores have a rule for a bucket that deletes unfinished uploads after some days. Do not change the file meanwhile.

```edges
uses connect, files, clock, random
var store = S3Bucket { endpoint: "http://127.0.0.1:1", name: "pictures", keyId: "id", secret: "secret" }
> s3PutFile(store, "ada.png", "missing.png", [])
= Err("no such file or folder: missing.png")
> writeFile("ada.png", "data")?
  s3PutFile(store, "ada.png", "ada.png", [])
# No store answers at this address.
= Err("connection refused: 127.0.0.1:1")
> writeFile("ada.png", "data")?
  s3PutFile(store, "", "ada.png", [])
= Err("expected the key of an object, found an empty text")
> s3PutFile(store, "ada.png", ".", [])
# It takes one file and no folder.
= Err("expected a file to store, found something else: .")
> s3PutFile(store, "ada.png", "ada.png")
x E206  wrong arguments to s3PutFile: got (S3Bucket, Text, Text), it is declared as fn s3PutFile(bucket: S3Bucket, key: Text, path: Text, headers: List<Text>) -> Result<Text>
```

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
            print(picture.contentType + ",", picture.size, "bytes")
        }
        None { print("there is no such picture") }
    }
}
```

```edges
uses connect, files, clock, random
var store = S3Bucket { endpoint: "http://127.0.0.1:1", name: "pictures", keyId: "id", secret: "secret" }
> s3Get(store, "cats/ada.png")?.isSome()
# A store that does not answer is an `Err`. A missing file is `Ok(None)`.
! connection refused: 127.0.0.1:1
> s3Get(store, "")?.isSome()
! expected the key of an object, found an empty text
> store.timeoutMillis = 0
  s3Get(store, "cats/ada.png")?.isSome()
! expected timeoutMillis from 1 to 3600000, found 0
> store.endpoint = "http://127.0.0.1:1/pictures"
  s3Get(store, "cats/ada.png")?.isSome()
# The name of the bucket stands in the field `name`.
! expected an endpoint such as "https://s3.example.org" without a path, a user and a password
> s3Get(store, "cats/ada.png")?.data
# Look with `match` first, because the file can be missing.
x E210  unknown field data of Option<S3Object>, take the Option apart with match or getOr(value)
```

### s3GetFile
Load an object of any size into a file of the disk.
Words: download large file, big file, restore backup, save to disk

It loads parts of 8 MiB, four at a time, and takes about 40 MiB of memory. The file appears, or replaces an old one, when all of it is there. Only its owner can read it. `None` means that there is no object with this key, and then an old file stays as it is. The result has the size, the type and the time, but no `data`.

```duoryn check
use s3

fn main() uses connect, files, clock, random, env, console {
    let copies = S3Bucket { endpoint: "https://s3.example.com", region: "eu-1", name: "copies", keyId: environment("S3_KEY_ID")?, secret: environment("S3_SECRET")? }
    match s3GetFile(copies, "monday/app.db", "/var/lib/app/again.db")? {
        Some(copy) { print("loaded", copy.size, "bytes") }
        None { print("there is no such copy") }
    }
}
```

An object that changes while it is loaded is an error, so the file is never a mixture of two versions. The store decides how large the file gets. When you do not trust it, look at the `size` from `s3Head` first.

```edges
uses connect, files, clock, random
let store = S3Bucket { endpoint: "http://127.0.0.1:1", name: "pictures", keyId: "id", secret: "secret" }
> s3GetFile(store, "ada.png", "ada.png")?.isSome()
! connection refused: 127.0.0.1:1
> s3GetFile(store, "", "ada.png")?.isSome()
! expected the key of an object, found an empty text
> s3GetFile(store, "ada.png")?.isSome()
x E206  wrong arguments to s3GetFile: got (S3Bucket, Text), it is declared as fn s3GetFile(bucket: S3Bucket, key: Text, path: Text) -> Result<Option<S3Object>>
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
        Some(part) { print(part.data.len, "of", part.size, "bytes") }
        None { print("no such log") }
    }
}
```

```edges
uses connect, files, clock, random
let store = S3Bucket { endpoint: "http://127.0.0.1:1", name: "logs", keyId: "id", secret: "secret" }
> s3GetRange(store, "a.log", 0, 1000)?.isSome()
! connection refused: 127.0.0.1:1
> s3GetRange(store, "a.log", 5, 5)?.isSome()
# An empty range is an error, other than with `slice`.
! expected a range of at least one byte, found 5 to 5
> s3GetRange(store, "a.log", 10, 5)?.isSome()
! expected a range of at least one byte, found 10 to 5
> s3GetRange(store, "a.log", -100, 0)?.isSome()
# There is no short form for the last 100 bytes. `s3Head` tells the size.
! expected a range of at least one byte, found -100 to 0
> s3GetRange(store, "a.log", 100)?.isSome()
x E206  wrong arguments to s3GetRange: got (S3Bucket, Text, Int), it is declared as fn s3GetRange(bucket: S3Bucket, key: Text, from: Int, to: Int) -> Result<Option<S3Object>>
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
        Some(info) { print(info.size, "bytes,", info.contentType) }
        None { print("not there") }
    }
}
```

```edges
uses connect, files, clock, random
let store = S3Bucket { endpoint: "http://127.0.0.1:1", name: "pictures", keyId: "id", secret: "secret" }
> s3Head(store, "cats/ada.png")?.isSome()
! connection refused: 127.0.0.1:1
> s3Head(store, "cats/ada.png").isOk()
# So an error does not mean that the file is missing.
= false
> s3Head(store, "")?.isSome()
! expected the key of an object, found an empty text
> s3Head(store)?.isSome()
x E206  wrong arguments to s3Head: got (S3Bucket), it is declared as fn s3Head(bucket: S3Bucket, key: Text) -> Result<Option<S3Object>>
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

```edges
uses connect, files, clock, random
let store = S3Bucket { endpoint: "http://127.0.0.1:1", name: "pictures", keyId: "id", secret: "secret" }
> s3Delete(store, "cats/ada.png")
= Err("connection refused: 127.0.0.1:1")
> s3Delete(store, "")
# An empty key never stands for the whole bucket.
= Err("expected the key of an object, found an empty text")
> s3Delete(store, ["a.png", "b.png"])
# It takes one key. Use a loop for several.
x E206  wrong arguments to s3Delete: got (S3Bucket, List<Text>), it is declared as fn s3Delete(bucket: S3Bucket, key: Text) -> Result<Bool>, toJson(value) makes a Text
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
        for entry in page.objects { print(entry.key, entry.size) }
        if page.next == "" { break }
        page = s3List(pictures, "cats/", page.next)?
    }
}
```

```edges
uses connect, files, clock, random
let store = S3Bucket { endpoint: "http://127.0.0.1:1", name: "pictures", keyId: "id", secret: "secret" }
> s3List(store, "cats/", "")
= Err("connection refused: 127.0.0.1:1")
> s3List(store, "", "")
# An empty text lists all files.
= Err("connection refused: 127.0.0.1:1")
> s3List(store, "cats/")
# The third value is empty for the first page.
x E206  wrong arguments to s3List: got (S3Bucket, Text), it is declared as fn s3List(bucket: S3Bucket, prefix: Text, after: Text) -> Result<S3Page>
> S3Page { objects: [], next: "" }
# The answer when no key starts with the text. It is no error.
= {"objects":[],"next":""}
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

```edges
var store = S3Bucket { endpoint: "https://s3.example.com", name: "pictures", keyId: "id", secret: "secret" }
let now = 1798761600000
> s3Link(store, "GET", "my cat ä.png", 60, now)?.split("?")[0]
= "https://s3.example.com/pictures/my%20cat%20%C3%A4.png"
> s3Link(store, "GET", "/cats//ada.png", 60, now)?.split("?")[0]
# Every slash is a part of the key, also the first one.
= "https://s3.example.com/pictures//cats//ada.png"
> store.hostStyle = true
  s3Link(store, "GET", "ada.png", 60, now)?.split("?")[0]
= "https://pictures.s3.example.com/ada.png"
> s3Link(store, "GET", "ada.png", 60, now) == s3Link(store, "GET", "ada.png", 60, now)
= true
> s3Link(store, "get", "ada.png", 60, now)
= Err("expected the method GET, PUT, HEAD or DELETE for a link, found \"get\"")
> s3Link(store, "POST", "ada.png", 60, now)
= Err("expected the method GET, PUT, HEAD or DELETE for a link, found \"POST\"")
> s3Link(store, "GET", "", 60, now)
= Err("expected the key of an object, found an empty text")
> s3Link(store, "GET", "ada.png", 0, now)
= Err("expected 1 to 604800 seconds for a link, found 0")
> s3Link(store, "GET", "ada.png", 604801, now)
# Seven days at most.
= Err("expected 1 to 604800 seconds for a link, found 604801")
> s3Link(store, "GET", "ada.png", 60, 1798761600)?.contains("X-Amz-Date=19700121")
# A time in seconds gives a link that has ended long ago.
= true
> store.keyId = ""
  s3Link(store, "GET", "ada.png", 60, now)
= Err("the bucket pictures needs a keyId and a secret")
```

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

```edges
let store = S3Bucket { endpoint: "https://s3.example.com", name: "pictures", keyId: "id", secret: "secret" }
let now = 1798761600000
> s3Request(store, "GET", "", emptyMap(), [], "", now)?.url
= "https://s3.example.com/pictures"
> var query = emptyMap<Text, Text>()
  query["prefix"] = "my cats"
  query["list-type"] = "2"
  s3Request(store, "GET", "", query, [], "", now)?.url
# The names are sorted, as the signature needs it.
= "https://s3.example.com/pictures?list-type=2&prefix=my%20cats"
> s3Request(store, "GET", "ada.png", emptyMap(), [], "", now)?.headers[1]
= "x-amz-date: 20270101T000000Z"
> s3Request(store, "PUT", "ada.png", emptyMap(), ["Content-Type"], "", now)?.url
! expected a header such as "Content-Type: image/png", found a line without a name and a colon
> s3Request(store, "PUT", "ada.png", emptyMap(), ["X-A: 1", "x-a: 2"], "", now)?.url
! the header x-a stands there twice, or this module writes it
> s3Request(store, "PUT", "ada.png", emptyMap(), ["Authorization: 1"], "", now)?.url
! the header authorization stands there twice, or this module writes it
> s3Request(store, "put", "ada.png", emptyMap(), [], "", now)?.method
# It does not look at the method. `fetch` refuses small letters.
= "put"
> s3Request(store, "GET", "", emptyMap(), [], "", 0)?.headers[1]
# The time is `unixMillis()`. The store refuses a request that is some minutes old.
= "x-amz-date: 19700101T000000Z"
```
