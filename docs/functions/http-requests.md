---
title: Requests to other servers
group: Web and network
summary: Ask another server for data, send it something, or connect with a protocol of your own.
module: client
hidden: clientHeadEnd, clientHex, clientDecoded, clientEnd, clientHidden, clientTime, urlStart, placeText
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
            Ok(answer) { print(shops[i] + " answered with " + intText(answer.status)) }
            Err(reason) { print(reason) }
        }
    }
}
```

```output
connection refused: 127.0.0.1:1
expected a URL that starts with http:// or https://, found "ftp:"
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

Here the program itself is the server too, so that you can try it without another one. To encrypt the connection, call `tlsStart` from [TLS connections](/docs/functions/tls) next.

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

### numericAddress
Turn an address in numbers, such as 127.0.0.1, into the form that `openConnection` takes.
Words: ip address, inet_pton, parse ip, ipv4, ipv6, valid ip

A name gives empty bytes. So it also tells whether a text is an address in numbers.

```duoryn
use client

fn main() uses console { for host in ["192.168.0.10", "::1", "shop.example", "300.1.1.1"] { print(host + ": " + if numericAddress(host, 80).len > 0 { "yes" } else { "no" }) } }
```

```output
192.168.0.10: yes
::1: yes
shop.example: no
300.1.1.1: no
```

### hostAndPort
Split a text such as "localhost:8080" into the host and the port.
Words: parse address, split host, port, config, settings

The second value is the port to take when the text has none.

```duoryn
use client

fn main() uses console {
    let first = hostAndPort("cache.internal:7000", 6379)?
    print(first.host + " and " + intText(first.port))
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
