---
title: HTTP client
group: Web and network
summary: Call other services over http and https, one at a time or many at once.
module: client
hidden: clientHeadEnd, clientHex, clientDecoded, clientEnd, clientHidden, clientTime, urlStart, placeText
guide: Requests to other services
---

With `fetch` your program is the one that asks: it gets a page, calls the API of a service, or sends data to it. `http` and `https` addresses both work. The server at `example.com` in the programs exists for such trials.

| You want | Use |
| --- | --- |
| Get something | `fetch(FetchRequest { url: "https://..." })?` |
| Send a body | `fetch(fetchRequest("POST", url, body))?` |
| Ask several servers at the same time | `fetchAll` |

## Send a request

### fetch
Get a page or the data of a service, or send something to it.
Words: http client, GET, download, curl, api call, rest, https, request

Only the `url` is needed. The answer has a `status`, `headers` and a `body` of `Bytes`. `tryText` makes a text of the body.

```duoryn check
use client

fn main() uses connect, files, clock, random, console {
    let answer = fetch(FetchRequest { url: "https://example.com/" })?
    print(answer.status)
    print(tryText(answer.body)?.contains("<title>Example Domain</title>"))
}
```

```text
200
true
```

The four permissions behind `uses` belong to every `fetch`: `connect` for the connection, `files` for the certificates and the settings of the system, `clock` for the time limit, `random` for the encryption.

An error means that there was no answer at all. Its text says why:

```duoryn
use client

fn main() uses connect, files, clock, random, console {
    match fetch(FetchRequest { url: "http://127.0.0.1:1/prices", timeoutMillis: 2000 }) {
        Ok(answer) { print(answer.status) }
        Err(reason) { print(reason) }
    }
}
```

```output
connection refused: 127.0.0.1:1
```

A status such as 404 or 500 is no error for `fetch`, because the server did answer. So look at `status` before you use the body. This program reads JSON into a record:

```duoryn check
use client

record Price { item: Text, cents: Int }

fn price(url: Text) -> Result<Price> uses connect, files, clock, random {
    let answer = fetch(FetchRequest { url: url, headers: ["Accept: application/json"] })?
    if answer.status != 200 { return Err("the shop answered with " + intText(answer.status)) }
    return fromJson<Price>(tryText(answer.body)?)
}

fn main() uses connect, files, clock, random, console { print(price("http://localhost:8080/tea")?.cents) }
```

`fetch` does not follow a redirect, see `fetchedHeader`. An answer may take 10 seconds and have 8 MiB. `timeoutMillis` and `maxBytes` change that.

```edges
uses net, connect, files, clock, random
> fetch(FetchRequest { url: "http://127.0.0.1:1/" })?.status
# No server answers. The `?` in `main` stops the program with the message.
! connection refused: 127.0.0.1:1
> fetch("http://127.0.0.1:1/")
x E206  wrong arguments to fetch: got (Text), it is declared as fn fetch(r: FetchRequest) -> Result<FetchResponse>
> fetch(FetchRequest { url: "" })?.status
! expected a URL that starts with http:// or https://, found something else
> fetch(FetchRequest { url: "shop.example/tea" })?.status
! expected a URL that starts with http:// or https://, found something else
> fetch(FetchRequest { url: "http://" })?.status
! the URL names no host
> fetch(FetchRequest { url: "http://127.0.0.1:1/green tea" })?.status
! a URL has only ASCII characters and no blanks, write the one at position 24 with urlEncode() of the module web
> fetch(FetchRequest { url: "http://ada:secret@127.0.0.1:1/" })?.status
! a URL for fetch() has no user and no password in front of the host, send the header Authorization instead
> fetch(FetchRequest { url: "http://127.0.0.1:99999/" })?.status
! expected a host, or a host with a port from 1 to 65535 such as "127.0.0.1:8080", found "127.0.0.1:99999"
> fetch(FetchRequest { method: "get", url: "http://127.0.0.1:1/" })?.status
! expected a method in capital letters such as GET, found "get"
> fetch(FetchRequest { url: "http://127.0.0.1:1/", headers: ["Accept"] })?.status
! expected a header such as "Accept: text/plain", found a line without a name and a colon
> fetch(FetchRequest { url: "http://127.0.0.1:1/", headers: ["X-Name: Ada\r\nCookie: a=1"] })?.status
! the header X-Name has a line break or another control character at position 11
> fetch(FetchRequest { url: "http://127.0.0.1:1/", headers: ["Content-Length: 5"] })?.status
! fetch() takes care of the header Content-Length, leave it out
> fetch(FetchRequest { url: "http://127.0.0.1:1/", timeoutMillis: 0 })?.status
! expected timeoutMillis from 1 to 3600000, found 0
> let _silent = openListener("unix:silent.sock", 0)?
  fetch(FetchRequest { url: "http://shop.example/", gateway: "unix:silent.sock", timeoutMillis: 50 })?.status
# This server takes the connection and never answers.
! timed out after 50 ms without a response: the gateway unix:silent.sock
> fetch(FetchRequest { url: "http://[::1]:1/" })?.status
! connection refused: [::1]:1
> fetch(FetchRequest { url: "http://127.0.0.1:1/" }).isErr()
= true
```

### fetchRequest
Prepare a request with a method and a body, such as a POST.
Words: POST, PUT, DELETE, send data, send json, body, payload

The result is a `FetchRequest`. Put it into a variable to add headers. A server usually needs the header `Content-Type` to read JSON.

```duoryn check
use client

record Order { item: Text, count: Int }

fn main() uses connect, files, clock, random, console {
    var request = fetchRequest("POST", "http://localhost:8080/orders", toJson(Order { item: "tea", count: 2 }))
    request.headers = ["Content-Type: application/json", "Authorization: Bearer my-secret-key"]
    let answer = fetch(request)?
    print(answer.status)
}
```

It sends nothing by itself:

```duoryn
use client

fn main() uses console {
    let request = fetchRequest("DELETE", "http://localhost:8080/orders/17", "")
    print(request.method + " " + request.url)
    print(request.timeoutMillis)
}
```

```output
DELETE http://localhost:8080/orders/17
10000
```

```edges
> fetchRequest("POST", "http://localhost:8080/orders", "").body.len
= 0
> fetchRequest("get", "no address", "").method
# It checks nothing. `fetch` tells what is wrong.
= "get"
> fetchRequest("GET", "http://localhost:8080/")
# The body stays, `""` for none.
x E206  wrong arguments to fetchRequest: got (Text, Text), it is declared as fn fetchRequest(method: Text, url: Text, body: Bytes) -> FetchRequest
> fetchRequest("POST", "http://localhost:8080/", 17)
# A number becomes a text first, a record goes through `toJson`.
x E206  wrong arguments to fetchRequest: got (Text, Text, Int), it is declared as fn fetchRequest(method: Text, url: Text, body: Bytes) -> FetchRequest
> fetchRequest("POST", "http://localhost:8080/", "tea").headers
# No `Content-Type` is added.
= []
> let first = fetchRequest("GET", "http://localhost:8080/", "")
  var second = first
  second.headers.push("Accept: text/plain")
  [first.headers.len, second.headers.len]
# A copy does not change the original.
= [0,1]
```

### fetchAll
Ask several servers at the same time and wait for all of them.
Words: parallel requests, concurrent, async, many urls, batch, join

Three requests of one second take about one second and not three. The results have the order of the requests. Each one is a `Result` of its own, so one broken server does not spoil the others.

```duoryn
use client

fn main() uses connect, files, clock, random, console {
    let shops = ["http://127.0.0.1:1", "ftp://shop.example"]
    let answers = fetchAll(shops.map(shop => FetchRequest { url: shop, timeoutMillis: 2000 }))
    for i in 0..shops.len {
        match answers[i] {
            Ok(answer) { print(shops[i], "answered with", answer.status) }
            Err(reason) { print(reason) }
        }
    }
}
```

```output
connection refused: 127.0.0.1:1
expected a URL that starts with http:// or https://, found "ftp:"
```

```edges
uses connect, files, clock, random
let nobody = FetchRequest { url: "http://127.0.0.1:1/", timeoutMillis: 2000 }
> fetchAll([]).len
= 0
> fetchAll([nobody])[0]?.status
! connection refused: 127.0.0.1:1
> fetchAll([nobody, FetchRequest { url: "tea" }]).map(answer => answer.isOk())
# Every request has a result of its own.
= [false,false]
> fetchAll(["http://127.0.0.1:1/"]).len
x E206  wrong arguments to fetchAll: got (List<Text>), it is declared as fn fetchAll(requests: List<FetchRequest>) -> List<Result<FetchResponse>>
> fetchAll([nobody])?
# The result is a list with a `Result` for each request.
x E209  ? stands behind a Result or an Option, got List<Result<FetchResponse>>, a choice between two values is written if n == 1 { a } else { b }
> fetchAll([nobody])[1].isOk()
! list index 1 outside range, the list has 1 item
```

### fetchAllWith
Ask very many servers, and choose how many requests are under way at the same time.
Words: parallel requests, concurrency limit, batch, crawler, load, many urls

`fetchAll` has up to 32 requests under way. The second value here is another number. Each request takes a connection. When the system allows no more, the others wait until one is done.

```duoryn
use client

fn main() uses connect, files, clock, random, console {
    var requests = emptyList<FetchRequest>()
    for number in 1..201 { requests.push(FetchRequest { url: "http://127.0.0.1:1/item/" + intText(number), timeoutMillis: 2000 }) }
    let answers = fetchAllWith(requests, 100)
    print(answers.len, "answers,", answers.count(answer => answer.isOk()), "are good")
}
```

```output
200 answers, 0 are good
```

```edges
uses connect, files, clock, random
let nobody = FetchRequest { url: "http://127.0.0.1:1/", timeoutMillis: 2000 }
> fetchAllWith([nobody, nobody], 1).len
= 2
> fetchAllWith([nobody], 0).len
# At least one is always under way.
= 1
> fetchAllWith([], 100).len
= 0
> fetchAllWith([nobody])
x E206  wrong arguments to fetchAllWith: got (List<FetchRequest>), it is declared as fn fetchAllWith(requests: List<FetchRequest>, atOnce: Int) -> List<Result<FetchResponse>>
```

### fetchedHeader
Read a header of the answer, for example the new address after a redirect.
Words: response header, Location, redirect, Content-Type, 301, 302, follow

Capital letters in the name make no difference, and a header that is missing gives an empty text.

```duoryn
use client

fn main() uses console {
    let answer = FetchResponse { status: 301, headers: ["Content-Type: text/html", "Location: https://shop.example/new"] }
    if answer.status == 301 { print("moved to " + fetchedHeader(answer, "location")) }
    print(fetchedHeader(answer, "ETag") == "")
}
```

```output
moved to https://shop.example/new
true
```

`fetch` never goes to the new address by itself. Look at it, and send a second request when you trust it.

```edges
let answer = FetchResponse { headers: ["Content-Type: text/html", "set-cookie: a=1", "Set-Cookie: b=2", "X-Empty:", "Location:  https://shop.example:8080/ "] }
> fetchedHeader(answer, "CONTENT-TYPE")
= "text/html"
> fetchedHeader(answer, "ETag")
= ""
> fetchedHeader(answer, "X-Empty")
# A missing header and an empty one look the same.
= ""
> fetchedHeader(answer, "Set-Cookie")
# The first one counts. All of them stand in `answer.headers`.
= "a=1"
> fetchedHeader(answer, "Location")
= "https://shop.example:8080/"
> fetchedHeader(answer, "Content-Type:")
# The colon is no part of the name.
= ""
> fetchedHeader(answer, "")
= ""
> fetchedHeader(FetchResponse {}, "Location")
= ""
```

### fetchPacked, unpackedResponse
Ask for a compressed answer and get it unpacked.
Words: gzip, brotli, accept-encoding, compressed response, content-encoding

`fetchPacked` is used like `fetch`. Texts and JSON then travel in about a quarter of the bytes. `unpackedResponse` does the second half for an answer of `fetchAll`, and its last value is the most that may come out.

```duoryn check
use client

fn main() uses connect, files, clock, random, console {
    let page = fetchPacked(FetchRequest { url: "https://example.com/" })?
    print(page.status, page.body.len)
}
```

```edges
use compress
uses connect, files, clock, random
let packed = FetchResponse { status: 200, headers: ["Content-Encoding: gzip"], body: compress("gzip", "tea") }
> unpackedResponse(packed, 1000)?.body.asText()
= "tea"
> unpackedResponse(packed, 2).isOk()
# More than 2 bytes come out.
= false
> unpackedResponse(FetchResponse { status: 200, headers: [], body: "tea" }, 1000)?.body.asText()
# What is not compressed stays as it is.
= "tea"
> fetchPacked(FetchRequest { url: "http://127.0.0.1:1/", timeoutMillis: 2000 }).isOk()
= false
> fetchPacked("http://127.0.0.1:1/")
x E206  wrong arguments to fetchPacked: got (Text), it is declared as fn fetchPacked(r: FetchRequest) -> Result<FetchResponse>
```

### openFetch, sendFetch, nextFetch, endFetch
Send a request and read its answer piece by piece.
Words: streaming, large download, upload, http2, server-sent events, cancel

`openFetch` begins the request over HTTP/2, so it needs `http2: true`. `sendFetch` sends another piece of the body, and `true` says that it was the last one. `nextFetch` waits for the next piece of the answer, which stands in `part`, and `over` tells that everything has come. `endFetch` gives the request up. Go on with the value that comes back from each call.

```duoryn check
use client

fn main() uses connect, files, clock, random, console {
    var answer = openFetch(FetchRequest { url: "https://example.com/", http2: true })?
    answer = sendFetch(answer, "", true, 5000)?
    var size = 0
    while !answer.over {
        answer = nextFetch(answer, 5000)?
        size += answer.part.len
    }
    print(answer.status, size)
}
```

```edges
uses connect, files, clock, random
> openFetch(FetchRequest { url: "http://127.0.0.1:1/" })
x E206  Bytes inside OpenFetch has no JSON form, use a Text, for example base64(data) from crypto
> openFetch(FetchRequest { url: "http://127.0.0.1:1/", http2: true, timeoutMillis: 2000 }).isOk()
= false
> nextFetch("answer", 1000)
x E206  wrong arguments to nextFetch: got (Text, Int), it is declared as fn nextFetch(open: OpenFetch, timeoutMillis: Int) -> Result<OpenFetch>
> sendFetch("answer", "", true, 1000)
x E206  wrong arguments to sendFetch: got (Text, Bytes, Bool, Int), it is declared as fn sendFetch(open: OpenFetch, data: Bytes, ends: Bool, timeoutMillis: Int) -> Result<OpenFetch>
> endFetch("answer")
x E206  wrong arguments to endFetch: got (Text), it is declared as fn endFetch(open: OpenFetch)
```

### isPublicAddress
See whether an address belongs to the public internet.
Words: private network, ssrf, localhost, 10.0.0.0, 192.168, internal address

When a visitor may choose a URL that your server fetches, it must not reach your own network. For that, write `onlyPublic: true` in the `FetchRequest`. It checks the address to which it really connects. This function tells the same about one address.

```duoryn
use client

fn main() {
    print(isPublicAddress("192.168.1.10"))
    print(isPublicAddress("9.9.9.9"))
}
```

```output
false
true
```

```edges
> isPublicAddress("127.0.0.1")
= false
> isPublicAddress("10.0.0.5")
= false
> isPublicAddress("::1")
= false
> isPublicAddress("2620:fe::fe")
= true
> isPublicAddress("169.254.169.254")
# Here the machines of many clouds keep their secrets.
= false
> isPublicAddress("example.com")
# A name is no address. `addresses` finds those of a name.
= false
> isPublicAddress("")
= false
> isPublicAddress(9)
x E206  wrong arguments to isPublicAddress: got (Int), it is declared as fn isPublicAddress(address: Text) -> Bool, intText(n) makes a Text
```

## Connect with another protocol

For servers that do not speak HTTP. What you do with an open connection stands in [connections and own protocols](/docs/functions/connections). For databases, mail and WebSocket there are modules, so you do not need these functions.

### dial
Open a connection to a server by its name and port.
Words: connect, tcp client, socket, telnet, hostname, port

The result is the number of the connection, for `sendData` and `receiveData`. The third value is empty for a connection that you use once. The last one is the moment when it has to be done, on the clock of `monotonicNanos()`: now and so many nanoseconds.

```duoryn
use client

fn main() uses net, connect, files, clock, random, console {
    let door = openListener("127.0.0.1", 0)?
    let end = monotonicNanos() + 5 * 1000000000
    let id = dial("localhost", listenerPort(door), "", end)?
    print(sendData(id, "hello\n", 1000)?)
    closeConnection(id)
}
```

```output
true
```

Here the program itself is the server too, so that you can try it without another one. To encrypt the connection, call `tlsStart` from [TLS connections](/docs/libraries/tls) next.

```edges
uses net, connect, files, clock, random
let end = monotonicNanos() + 2000000000
> dial("127.0.0.1", 1, "", end)
= Err("connection refused: 127.0.0.1:1")
> dial("", 80, "", end)
= Err("expected the name or the address of a host, found an empty text")
> dial("127.0.0.1:80", 80, "", end)
# The port stands by itself. `hostAndPort` splits such a text.
= Err("neither a host name nor a numeric address: 127.0.0.1:80")
> dial("http://127.0.0.1", 80, "", end)
= Err("neither a host name nor a numeric address: http://127.0.0.1")
> dial("127.0.0.1", 0, "", end)
= Err("connection refused: 127.0.0.1:0")
> dial("unix:missing.sock", 0, "", end)
= Err("no socket at this path: missing.sock")
> let _door = openListener("unix:app.sock", 0)?
  dial("unix:app.sock", 0, "", end).isOk()
= true
> dial("::1", 1, "", end)
= Err("connection refused: ::1:1")
> dial("[::1]", 1, "", end)
= Err("connection refused: [::1]:1")
```

### addresses
Look up the addresses of a server by its name.
Words: dns, resolve, lookup, getaddrinfo, hostname to ip, name server

The result is a list for `openConnection`. `dial` does both steps and tries one address after the other, so you rarely need this.

```duoryn
use client

fn main() uses connect, files, clock, random, console {
    let end = monotonicNanos() + 5 * 1000000000
    print(addresses("127.0.0.1", 80, end)?.len)
    print(addresses("", 80, end).isErr())
}
```

```output
1
true
```

```edges
uses connect, files, clock, random
let end = monotonicNanos() + 2000000000
> addresses("127.0.0.1", 80, end)?.len
= 1
> addresses("::1", 80, end)?[0].len
# An IPv6 address needs 28 bytes, IPv4 has 16.
= 28
> addresses("", 80, end)?.len
! expected the name or the address of a host, found an empty text
> addresses("green tea", 80, end)?.len
! neither a host name nor a numeric address: green tea
> addresses("https://127.0.0.1", 80, end)?.len
# Only the name of the host.
! neither a host name nor a numeric address: https://127.0.0.1
> addresses("unix:app.sock", 0, end)?.len
# It does not look whether somebody listens there.
= 1
```

### hostAndPort
Split a text such as "localhost:8080" into the host and the port.
Words: parse address, split host, port, config, settings

The second value is the port to take when the text has none.

```duoryn
use client

fn main() uses console {
    let first = hostAndPort("cache.internal:7000", 6379)?
    print(first.host, "and", first.port)
    print(hostAndPort("cache.internal", 6379)?.port)
    match hostAndPort("cache.internal:tea", 6379) {
        Ok(found) { print(found.port) }
        Err(reason) { print(reason) }
    }
}
```

```output
cache.internal and 7000
6379
expected a host, or a host with a port from 1 to 65535 such as "127.0.0.1:8080", found "cache.internal:tea"
```

```edges
> hostAndPort("localhost:8080", 80)?.port
= 8080
> hostAndPort("localhost", 80)?.port
= 80
> hostAndPort("", 80)?.host
! expected a host, or a host with a port from 1 to 65535 such as "127.0.0.1:8080", found ""
> hostAndPort(":8080", 80)?.host
! expected a host, or a host with a port from 1 to 65535 such as "127.0.0.1:8080", found ":8080"
> hostAndPort("localhost:", 80)?.port
! expected a host, or a host with a port from 1 to 65535 such as "127.0.0.1:8080", found "localhost:"
> hostAndPort("localhost:0", 80)?.port
! expected a host, or a host with a port from 1 to 65535 such as "127.0.0.1:8080", found "localhost:0"
> hostAndPort("localhost:65536", 80)?.port
! expected a host, or a host with a port from 1 to 65535 such as "127.0.0.1:8080", found "localhost:65536"
> hostAndPort("[::1]:8080", 80)?.host
= "[::1]"
> hostAndPort("::1", 80)?.host
# An IPv6 address stands in brackets, as in `[::1]:8080`.
! expected a host, or a host with a port from 1 to 65535 such as "127.0.0.1:8080", found "::1"
> hostAndPort("http://localhost:8080", 80)?.port
! expected a host, or a host with a port from 1 to 65535 such as "127.0.0.1:8080", found "http://localhost:8080"
> hostAndPort(" localhost ", 80)?.host
# Blanks stay. Use `trim()` first.
= " localhost "
> hostAndPort("unix:/run/app.sock", 80)?.host
= "unix:/run/app.sock"
```
