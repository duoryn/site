---
title: Web server
group: Web and network
summary: Answer requests from browsers and other programs, with background work and WebSocket.
module: http
from: HTTP server
hidden: startSocket, holdAnswer, answerNumber, beginAnswer
guide: The HTTP server; Requests that wait; A pause for new requests; Large uploads; Answers that come later; Limits of a server; WebSocket connections from browsers
programs: service
---

```duoryn check
use http

record Order {
    item: Text
    count: Int
}

fn handle(request: Request) -> Response {
    if request.path == "/health" { return Response { body: "ok" } }
    if request.method == "POST" && request.path == "/orders" {
        return match fromJson<Order>(request.body.asText()) {
            Ok(order) { jsonResponse(201, toJson(order)) }
            Err(reason) { Response { status: 400, body: reason } }
        }
    }
    return Response { status: 404, body: "not found" }
}

fn main() uses net, console {
    print("http://localhost:" + intText(listen(8080)?))
    serveHttp(handle, 4)
}
```

A server waits for requests and answers each one. You write one function for that, the handler: it takes a `Request` and returns a `Response`. A `Request` has the fields `method`, `path` and `body`.

A server runs until you stop it, so most programs here show no output. Save one as `server.duo`, start it with `duoryn run server.duo`, and ask it from a second terminal with `curl`, as shown below the program. Ctrl+C stops it.

| You want | Use |
| --- | --- |
| A value behind the `?` of an address, a form, a cookie, files | The [web helpers](/docs/libraries/web) |
| Data that all requests share | The store, or `addCounter` for totals |
| `https` in the address | `useCertificate`, see [HTTPS server](/docs/libraries/https) |

## Start a server

### listen
Choose the port where the server waits for requests from this computer.
Words: port, bind, localhost, 127.0.0.1, 8080, start a server, socket

Only programs on the same computer reach this address. For everybody else use `listenOn`. When another program already uses the port, `listen` gives an error, and the `?` ends the program with it.

```duoryn check
use http

fn handle(_req: Request) -> Response { return Response { body: "Welcome to the tea shop\n" } }

fn main() uses net, console {
    let port = listen(8080)?
    print("Open http://localhost:" + intText(port))
    serveHttp(handle, 4)
}
```

```text
$ curl http://localhost:8080
Welcome to the tea shop
```

With the port 0 the system takes a free one, and the result tells which.

```duoryn
use http

fn main() uses net, console {
    let port = listen(0)?
    print(port > 0)
}
```

```output
true
```

```edges
uses net
> listen(0)? > 0
= true
> let _other = openListener("127.0.0.1", 8099)?
  listen(8099)
# A port has one owner. The same happens when the program runs twice.
= Err("cannot listen on 127.0.0.1:8099: another program uses this port")
> listen(0)?
  match listen(0) { Ok(_) { "open" } Err(reason) { reason } }
# One address for each program.
= "this program listens already"
> listen(-1)
= Err("expected a port from 0 to 65535, found -1")
> listen(65536)
= Err("expected a port from 0 to 65535, found 65536")
> listen("8080")
x E205  wrong arguments to listen: got (Text), write listen(port: Int) -> Result<Int> uses net, parseInt(text) reads a number
> listen()
x E205  wrong arguments to listen: got (), write listen(port: Int) -> Result<Int> uses net
```

### listenOn
Listen on another address, so that other computers can reach the server.
Words: bind, 0.0.0.0, public, all interfaces, unix socket, container, docker

`"0.0.0.0"` stands for every address of this computer. The operation takes an IPv4 address and no name.

```duoryn check
use http

fn handle(_req: Request) -> Response { return Response { body: "Welcome to the tea shop\n" } }

fn main() uses net {
    listenOn("0.0.0.0", 8080)?
    serveHttp(handle, 4)
}
```

```text
$ curl http://localhost:8080
Welcome to the tea shop
```

A local socket is a file that only programs on the same computer can connect to. Nothing is open to the network then.

```duoryn check
use http

fn handle(_req: Request) -> Response { return Response { body: "Welcome to the tea shop\n" } }

fn main() uses net {
    listenOn("unix:shop.sock", 0)?
    serveHttp(handle, 4)
}
```

```text
$ curl --unix-socket shop.sock http://localhost/
Welcome to the tea shop
```

```edges
uses net
> listenOn("0.0.0.0", 0)? > 0
= true
> listenOn("localhost", 0)
# It takes numbers and no name. `listen` stands for `"127.0.0.1"`.
= Err("expected an address such as 127.0.0.1, 0.0.0.0, ::1 or ::, unix:/path or inherit:3, found \"localhost\"")
> listenOn("::1", 0).isOk()
= true
> listenOn("", 0)
= Err("expected an address such as 127.0.0.1, 0.0.0.0, ::1 or ::, unix:/path or inherit:3, found \"\"")
> listenOn("192.0.2.1", 0)
# An address of another computer.
= Err("cannot listen on 192.0.2.1:0: this machine does not have this address")
> listenOn("unix:shop.sock", 0)
= Ok(0)
> listenOn("unix:no/such/folder/shop.sock", 0)
= Err("cannot listen on unix:no/such/folder/shop.sock: no such file or folder")
> listenOn("unix:shop.sock", 8080)
= Err("a local socket has no port, expected 0, found 8080")
> listenOn("unix:", 0)
= Err("expected a path of 1 to 107 bytes behind unix:, found \"\"")
> let _other = openListener("unix:shop.sock", 0)?
  listenOn("unix:shop.sock", 0)
= Err("cannot listen on unix:shop.sock: another program uses this socket")
```

### serveHttp
Answer requests with your handler, several at the same time.
Words: run server, handler, router, workers, threads, route, start, web server, 404

Call it after `listen`, as the last line of `main`. The number says how many requests compute at the same time. One for each processor is right, so 4 to 8 on most computers. A request that waits for a database or another server does not count, see `waitLimit`.

A handler is a function like every other, so you can call it without a server, here and in your tests:

```duoryn
use http

fn handle(req: Request) -> Response {
    if req.method == "GET" && req.path == "/" { return Response { body: "Tea and cups" } }
    if req.method == "POST" && req.path == "/orders" { return Response { status: 201, body: "Ordered: " + req.body.asText() } }
    return Response { status: 404, body: "No page " + req.path }
}

fn main() uses console {
    print(handle(Request { path: "/" }).body.asText())
    print(handle(Request { method: "POST", path: "/orders", body: "2 cups" }).body.asText())
    print(handle(Request { path: "/coffee" }).status)
}
```

```output
Tea and cups
Ordered: 2 cups
404
```

With the server around it:

```duoryn check
use http

fn handle(req: Request) -> Response {
    if req.method == "POST" && req.path == "/orders" { return Response { status: 201, body: "Ordered: " + req.body.asText() + "\n" } }
    return Response { status: 404, body: "No page " + req.path + "\n" }
}

fn main() uses net {
    listen(8080)?
    serveHttp(handle, 4)
}
```

```text
$ curl -d "2 cups" http://localhost:8080/orders
Ordered: 2 cups
$ curl http://localhost:8080/coffee
No page /coffee
```

With many pages, put them into a list. A handler is a value like any other, see [functions as values](/docs/syntax/functions#fn-Text), and it can use what `main` has prepared:

```duoryn
use http

record Route {
    method: Text
    path: Text
    handle: fn(Request) -> Response
}

fn answer(routes: List<Route>, req: Request) -> Response {
    for route in routes {
        if route.method == req.method && route.path == req.path { return route.handle(req) }
    }
    return Response { status: 404, body: "No page " + req.path }
}

fn main() uses console {
    let shop = "Tea and cups"
    let routes = [
        Route { method: "GET", path: "/", handle: _req => Response { body: "Welcome to " + shop } },
        Route { method: "POST", path: "/orders", handle: req => Response { status: 201, body: "Ordered: " + req.body.asText() } }
    ]
    print(answer(routes, Request { path: "/" }).body.asText())
    print(answer(routes, Request { method: "POST", path: "/orders", body: "2 cups" }).body.asText())
    print(answer(routes, Request { path: "/coffee" }).status)
}
```

```output
Welcome to Tea and cups
Ordered: 2 cups
404
```

The server then starts with `serveHttp(req => answer(routes, req), 4)`.

`asText()` stops the request with the status 500 when the body holds bytes that are no text. `tryText(req.body)` gives an error in place of that, so that you can answer it.

Each worker is a process of its own. A value that one request computes is gone in the next one, so keep data in the store or in a database.

A request may take 30 seconds. `serveHttp(handle, 4, 5)` allows 5, and 86400, a whole day, is the most. While a request [computes for long](#waitLimit), the time in which it has to wait for a processor does not count, so many of them at once do not end each other. All other waiting counts, also for a disk. A fourth value names the function for messages from WebSockets, see `sendSocket`.

```edges
uses net
fn handle(_req: Request) -> Response { return Response { body: "Welcome" } }
fn hello() -> Text { return "Welcome" }
> serveHttp(handle, 4)
  "never here"
# Call `listen` first.
! a server needs listen(port) or listenOn(host, port) before serveHttp
> listen(0)?
  serveHttp(handle, 0)
  "never here"
! expected 1 to 65536 workers, found 0
> listen(0)?
  serveHttp(handle, 65537)
  "never here"
! expected 1 to 65536 workers, found 65537
> listen(0)?
  serveHttp(handle, 4, 0)
  "never here"
! expected a time limit of 1 to 86400 seconds for each request, found 0
> listen(0)?
  serveHttp(hello, 4)
  "never here"
x E206  serveHttp needs a function from Request to Response, its name or x => ..., got fn hello() -> Text
> listen(0)?
  serveHttp(handle(Request { path: "/" }), 4)
  "never here"
# Give the name of the function and do not call it.
x E206  serveHttp needs a function from Request to Response, its name or x => ..., got a Response
> listen(0)?
  serveHttp(handle)
  "never here"
x E100  expected a comma, found ), a parameter needs a type, such as x: Int
```

### waitLimit
Set how many requests may wait at the same time, for a database, another server or a pause.
Words: async, await, concurrency, many requests, waiting, blocking, event loop, non-blocking, slow api

There is no `async` and no `await` to write. While one request waits, another process takes its place, so the server goes on answering. Up to 1,024 requests may wait beside the workers. Call `waitLimit` before `serveHttp` for another number, up to a million.

Here a single worker serves requests that wait a second each:

```duoryn check
use http

fn handle(_req: Request) -> Response uses net, clock {
    sleepMillis(1000)
    return Response { body: "Waited\n" }
}

fn main() uses net, clock {
    listen(8080)?
    waitLimit(4000)
    serveHttp(handle, 1)
}
```

```text
$ time (for i in 1 2 3; do curl -s http://localhost:8080 & done; wait)
Waited
Waited
Waited
real    0m1.0s
```

Each waiting request takes about 135 KiB of memory. With `waitLimit(0)` a request that waits keeps its worker.

A request that computes for long gives up its place in the same way, usually after half a second at most, so short requests still get through. This also holds for `parallelMap` and `runProgram`. The processors do not get more by that: many long calculations share them, and each takes longer. A job with [runEvery](#runEvery) is the better place for work of many seconds.

```edges
uses net
> waitLimit(4000)
  "set"
= "set"
> waitLimit(0)
  "set"
= "set"
> waitLimit(1000001)
  "set"
! waitLimit expects 0 to 1000000 requests, found 1000001
> waitLimit(-1)
  "set"
! waitLimit expects 0 to 1000000 requests, found -1
```

## Write the answer

`Response { body: "..." }` is a text with the status 200. The other fields are `status` and `contentType`, such as `"text/html; charset=utf-8"`.

### jsonResponse
Answer with JSON, the usual format between programs.
Words: json, api, rest, application/json, send json

`toJson` makes the text from your value. The first number is the status: 200 for success, 400 for a wrong request, 404 for something that is not there.

```duoryn
use http

record Product { name: Text, cents: Int }

fn handle(req: Request) -> Response {
    if req.path == "/tea" { return jsonResponse(200, toJson(Product { name: "Green tea", cents: 950 })) }
    return jsonResponse(404, toJson("not found"))
}

fn main() uses console {
    let answer = handle(Request { path: "/tea" })
    print(answer.contentType)
    print(answer.body.asText())
}
```

```output
application/json
{"name":"Green tea","cents":950}
```

```edges
record Product { name: Text, cents: Int }
> jsonResponse(200, toJson(Product { name: "Tea", cents: 950 })).body.asText()
= "{\"name\":\"Tea\",\"cents\":950}"
> jsonResponse(404, toJson("not found")).body.asText()
# A text alone is JSON as well, with its quotes.
= "\"not found\""
> jsonResponse(200, "not found").body.asText()
# It does not check the text, and this is no JSON. Write `toJson("not found")`.
= "not found"
> jsonResponse(200, Product { name: "Tea", cents: 950 })
# Make the text with `toJson` first.
x E206  wrong arguments to jsonResponse: got (Int, Product), it is declared as fn jsonResponse(status: Int, body: Text) -> Response, toJson(value) makes a Text
> jsonResponse(toJson("not found"), 404)
x E206  wrong arguments to jsonResponse: got (Text, Int), it is declared as fn jsonResponse(status: Int, body: Text) -> Response, parseInt(text) reads a number
> jsonResponse(204, "").body.len
= 0
```

### responseHeader
Add a header to the answer, for example for a redirect or for the cache.
Words: set header, redirect, Location, Cache-Control, CORS, 302, 303

A header is a line with a name and a value in front of the content. Call this before you return the response.

```duoryn check
use http

fn handle(req: Request) -> Response uses net {
    if req.path == "/old" {
        responseHeader("Location", "/new")
        return Response { status: 303 }
    }
    return Response { body: "The new page\n" }
}

fn main() uses net {
    listen(8080)?
    serveHttp(handle, 4)
}
```

```text
$ curl -L http://localhost:8080/old
The new page
```

A value with a line break could add headers that you never wrote. It stops the request with the reason:

```duoryn stops
use http

fn main() uses net {
    let city = "Berlin\r\nSet-Cookie: admin=1"
    responseHeader("X-City", city)
}
```

```output
main.duo:5: the header X-City cannot hold the byte 13 at 6
```

```edges
uses net
> responseHeader("X-City", "Berlin")
  "added"
= "added"
> responseHeader("X-City", "")
  "added"
= "added"
> responseHeader("X City", "Berlin")
  "added"
! expected the name of a header, found "X City"
> responseHeader("", "Berlin")
  "added"
! expected the name of a header, found ""
> responseHeader("X-City", "Köln")
  "added"
! the header X-City cannot hold the byte 195 at 1
> responseHeader("X-City", "Köln".asBytes())
  "added"
# As `Bytes` the value may have such letters. Not every client reads them.
= "added"
> responseHeader("Content-Length", "5")
  "added"
! the server itself sends the header Content-Length
> responseHeader("X-Count", 5)
  "added"
x E205  wrong arguments to responseHeader: got (Text, Int), write responseHeader(name: Text, value: Text) uses net or responseHeader(name: Text, value: Bytes) uses net, intText(n) makes a Text
```

### tryResponseHeader
Add a header whose value comes from outside, and get an error for a wrong one.
Words: set header, check header, user input, header injection

```duoryn
use http

fn main() uses net, console {
    for city in ["Berlin", "Berlin\r\nSet-Cookie: admin=1"] {
        match tryResponseHeader("X-City", city) {
            Ok(_) { print("added") }
            Err(reason) { print(reason) }
        }
    }
}
```

```output
added
the header X-City cannot hold the byte 13 at 6
```

```edges
uses net
> tryResponseHeader("X-City", "Berlin")
= Ok(true)
> tryResponseHeader("X-City", "")
= Ok(true)
> tryResponseHeader("X-City", "Berlin\n")
# Remove line ends with `trim()` first.
= Err("the header X-City cannot hold the byte 10 at 6")
> tryResponseHeader("X-City", "Köln")
# `urlEncode` of the module `web` makes a value that always fits.
= Err("the header X-City cannot hold the byte 195 at 1")
> tryResponseHeader("X:City", "Berlin")
= Err("expected the name of a header, found \"X:City\"")
> tryResponseHeader("", "Berlin")
= Err("expected the name of a header, found \"\"")
> tryResponseHeader("X-City", "a".repeat(100000))
= Err("all headers of an answer together have at most 32768 bytes, there is no room for X-City")
```

### responseHeaderLines
Add several headers at once, or none of them when one is wrong.
Words: set headers, many headers, copy headers, forward headers

Each line is `Name: value`. That is also how [requestHeaderLines](#requestHeaderLines) gives them.

```duoryn
use http

fn main() uses net, console {
    match responseHeaderLines(["Cache-Control: no-store", "X-City: Berlin"]) {
        Ok(_) { print("added") }
        Err(reason) { print(reason) }
    }
    match responseHeaderLines(["X-City: Berlin", "Content-Length: 5"]) {
        Ok(_) { print("added") }
        Err(reason) { print(reason) }
    }
}
```

```output
added
the server itself sends the header Content-Length
```

```edges
uses net
> responseHeaderLines([])
= Ok(true)
> responseHeaderLines(["X-City:"])
# A header may be empty.
= Ok(true)
> responseHeaderLines(["X-City"])
= Err("expected a header such as \"Name: value\", found \"X-City\"")
> responseHeaderLines(["X-City: Berlin\r\nSet-Cookie: admin=1"])
# A value from outside cannot add a header of its own.
= Err("the header X-City cannot hold the byte 13 at 6")
> responseHeaderLines("X-City: Berlin")
x E206  type mismatch: expected List<Bytes>, got Text
```

### refusalBody
Choose the form of the answers that the server gives by itself, for example as JSON.
Words: error page, custom error, 400, 413, 500, 503, 504, problem json

A broken request, one that is too large or a handler that fails never reaches your code or has no answer. The server then answers with the reason as plain text. `{status}` becomes the number and `{reason}` the words.

```duoryn check
use http

fn handle(_req: Request) -> Response { return Response { body: "fine\n" } }

fn main() uses net {
    listen(8080)?
    refusalBody("application/json", "{\"status\":{status},\"error\":\"{reason}\"}\n")
    bodyLimit(10)
    serveHttp(handle, 4)
}
```

```text
$ curl -d "more than ten bytes" http://localhost:8080
{"status":413,"error":"Content Too Large"}
```

```edges
uses net
> refusalBody("application/json", "{}")
  1
= 1
> refusalBody("a\nb", "{}")
  1
! refusalBody expects a type such as application/json, found "a\nb"
> refusalBody("text/plain")
x E205  wrong arguments to refusalBody: got (Text), write refusalBody(type: Text, body: Text) uses net
```

## Look at the request

These operations read the request that the handler is answering just now. Outside of a request they give an empty text or list.

### requestHeader
Read a header of the request, such as the language or the login.
Words: get header, Authorization, User-Agent, Accept-Language, bearer token

Capital letters in the name make no difference. A header that is not there gives an empty text.

```duoryn check
use http

fn handle(_req: Request) -> Response uses net {
    let language = requestHeader("Accept-Language")
    if language.startsWith("de") { return Response { body: "Guten Tag\n" } }
    return Response { body: "Good day\n" }
}

fn main() uses net {
    listen(8080)?
    serveHttp(handle, 4)
}
```

```text
$ curl -H "Accept-Language: de" http://localhost:8080
Guten Tag
$ curl http://localhost:8080
Good day
```

```edges
uses net
> requestHeader("Accept-Language")
# No request is there, so the text is empty.
= ""
> parseInt(requestHeader("Content-Length")).getOr(0)
# A header is a text, and a missing one is no number.
= 0
> requestHeader("")
= ""
> requestHeader(["Accept", "Accept-Language"])
x E205  wrong arguments to requestHeader: got (List<Text>), write requestHeader(name: Text) -> Text uses net, toJson(value) makes a Text
```

### requestHeaders
Read a header that can stand in a request several times.
Words: all headers, repeated header, X-Forwarded-For, list of headers

Each value is `Bytes`, because a client may send any bytes. `tryText` makes a `Text` of it, or gives an error.

```duoryn check
use http

fn handle(_req: Request) -> Response uses net {
    var tags = emptyList<Text>()
    for value in requestHeaders("X-Tag") { tags.push(tryText(value).getOr("?")) }
    return Response { body: intText(tags.len) + ": " + tags.join(" and ") + "\n" }
}

fn main() uses net {
    listen(8080)?
    serveHttp(handle, 4)
}
```

```text
$ curl -H "X-Tag: tea" -H "X-Tag: sale" http://localhost:8080
2: tea and sale
```

```edges
uses net
> requestHeaders("X-Tag").len
# A missing header gives an empty list.
= 0
> requestHeaders("X-Tag")[0].len
# So look at `len` first, or take `requestHeader`.
! list index 0 outside range, the list has 0 items
> requestHeaders("X-Tag").map(tag => tryText(tag).getOr("?")).join(" and ")
= ""
> requestHeaders("X-Tag").join(" and ")
# The values are `Bytes`.
x E205  wrong arguments to join: got (List<Bytes>, Text), write texts.join(separator: Text) -> Text, write items.map(item => toJson(item)).join(separator)
```

### requestHeaderLines
Read all headers of the request, also those whose names you do not know.
Words: all headers, every header, header names, dump headers, forward headers

Each line is `name: value`, with the name in lower case, in the order in which the client has sent them.

```duoryn check
use http
use web

fn handle(_req: Request) -> Response uses net {
    return Response { body: requestHeaderLines().map(line => lossyText(line)).join("\n") + "\n" }
}

fn main() uses net {
    listen(8080)?
    serveHttp(handle, 4)
}
```

```text
$ curl -A tea -H "X-Tag: sale" http://localhost:8080
host: localhost:8080
user-agent: tea
accept: */*
x-tag: sale
```

```edges
uses net
> requestHeaderLines().len
# Outside of a request.
= 0
> requestHeaderLines().join("\n")
# The lines are `Bytes`, because a client may send any bytes.
x E205  wrong arguments to join: got (List<Bytes>, Text), write texts.join(separator: Text) -> Text, write items.map(item => toJson(item)).join(separator)
```

### requestQuery
Read everything behind the question mark of the address.
Words: query string, parameters, ?, url parameters, GET parameters

For one value of it use `queryValue` from the [web helpers](/docs/libraries/web). That also turns `%20` and `+` back into spaces.

```duoryn check
use http

fn handle(req: Request) -> Response uses net { return Response { body: req.path + " and " + requestQuery() + "\n" } }

fn main() uses net {
    listen(8080)?
    serveHttp(handle, 4)
}
```

```text
$ curl "http://localhost:8080/search?q=green+tea&page=2"
/search and q=green+tea&page=2
```

```edges
uses net
> requestQuery()
# An address without a `?` gives an empty text as well.
= ""
> requestQuery().split("&").len
# One empty part, and not none.
= 1
> requestQuery("q")
# For one value use `queryValue` of the module `web`.
x E205  wrong arguments to requestQuery: got (Text), write requestQuery() -> Text uses net
```

### requestTarget
Read the path and the query together, exactly as the client sent them.
Words: full url, raw path, request uri, signature

Use this to check a signature over the address, or to send somebody back to the same page after the login.

```duoryn check
use http

fn handle(_req: Request) -> Response uses net { return Response { body: requestTarget() + "\n" } }

fn main() uses net {
    listen(8080)?
    serveHttp(handle, 4)
}
```

```text
$ curl "http://localhost:8080/search?q=green+tea"
/search?q=green+tea
```

```edges
uses net
> requestTarget()
# Outside of a request.
= ""
> requestTarget(1)
x E205  wrong arguments to requestTarget: got (Int), write requestTarget() -> Text uses net
```

### requestAddress
Find out which computer has sent the request.
Words: client ip, ip address, remote address, peer, who

When a proxy stands in front of your server, this is the address of the proxy. The proxy then usually names the client in the header `X-Forwarded-For`.

```duoryn check
use http

fn handle(_req: Request) -> Response uses net { return Response { body: "You are " + requestAddress() + "\n" } }

fn main() uses net {
    listen(8080)?
    serveHttp(handle, 4)
}
```

```text
$ curl http://localhost:8080
You are 127.0.0.1
```

```edges
uses net
> requestAddress()
# Outside of a request.
= ""
> requestAddress(1)
x E205  wrong arguments to requestAddress: got (Int), write requestAddress() -> Text uses net
```

### requestArrived
Find out how long a request has waited before your handler began.
Words: queue time, arrival time, load shedding, timeout, overload, age

It gives the time of `monotonicNanos()` at which the last bytes of the request came in. Ask at the beginning of the handler, because a client can send its next request early, and then the time is that of the last bytes. It is right to a few milliseconds.

```duoryn check
use http

fn handle(_req: Request) -> Response uses net, clock {
    let waited = (monotonicNanos() - requestArrived()) / 1000000
    if waited > 200 { return Response { status: 503, body: "Too much to do, please try again\n" } }
    return Response { body: "You waited " + intText(waited) + " ms\n" }
}

fn main() uses net, clock {
    listen(8080)?
    serveHttp(handle, 4)
}
```

```text
$ curl http://localhost:8080
You waited 0 ms
```

For a local socket the server knows the time only while [`holdRequests`](#holdRequests) lets requests wait. Otherwise it is the time of the call.

```edges
uses net, clock
> monotonicNanos() - requestArrived() < 1000000000
# Outside of a request it is the time of the call.
= true
> requestArrived(1)
x E205  wrong arguments to requestArrived: got (Int), write requestArrived() -> Int uses net
```

### requestSecure
Find out whether the request has come to this server with `https`.
Words: tls, https, scheme, protocol, secure cookie, x-forwarded-proto

When a proxy in front of your server speaks TLS, the answer is `false`, because the connection from there has none. The proxy then usually says `https` in the header `X-Forwarded-Proto`.

```duoryn check
use http

fn handle(_req: Request) -> Response uses net { return Response { body: (if requestSecure() { "https" } else { "http" }) + "\n" } }

fn main() uses net {
    listen(8080)?
    serveHttp(handle, 4)
}
```

```text
$ curl http://localhost:8080
http
```

```edges
uses net
> requestSecure()
# Outside of a request.
= false
> requestSecure(1)
x E205  wrong arguments to requestSecure: got (Int), write requestSecure() -> Bool uses net
```

## Limit what comes in

Call `bodyLimit` and `bufferLimit` in `main`, before `serveHttp`.

### bodyLimit
Allow larger uploads, or only smaller ones.
Words: upload size, max body, 413, file too large, payload

Without it a request may bring 1 MiB. The server answers a larger one with the status 413, and your handler never sees it.

```duoryn check
use http

fn handle(req: Request) -> Response { return Response { body: "Got " + intText(req.body.len) + " bytes\n" } }

fn main() uses net {
    listen(8080)?
    bodyLimit(20 * 1024 * 1024)
    serveHttp(handle, 4)
}
```

```text
$ curl -d "a small file" http://localhost:8080
Got 12 bytes
```

```edges
uses net
> bodyLimit(0)
  "set"
! bodyLimit expects 1 to 1073741824 bytes, found 0
> bodyLimit(1024 * 1024 * 1024)
  "set"
# 1 GiB is the most.
= "set"
> bodyLimit(1073741825)
  "set"
! bodyLimit expects 1 to 1073741824 bytes, found 1073741825
> bodyLimit(-1)
  "set"
! bodyLimit expects 1 to 1073741824 bytes, found -1
> bodyLimit("20 MB")
  "set"
# It takes a number of bytes, here `20 * 1024 * 1024`.
x E205  wrong arguments to bodyLimit: got (Text), write bodyLimit(bytes: Int) uses net or bodyLimit(bytes: Int, answered: Bool) uses net, parseInt(text) reads a number
```

### bodyTooLarge
Answer an upload that is too large in your own words.
Words: 413, upload error, own message, file too large

For this, give `bodyLimit` the second value `true`. The handler then gets such a request with an empty body.

```duoryn check
use http

fn handle(req: Request) -> Response uses net {
    if bodyTooLarge() { return Response { status: 413, body: "Please send up to 10 bytes\n" } }
    return Response { body: "Got " + intText(req.body.len) + " bytes\n" }
}

fn main() uses net {
    listen(8080)?
    bodyLimit(10, true)
    serveHttp(handle, 4)
}
```

```text
$ curl -d "a small file" http://localhost:8080
Please send up to 10 bytes
```

```edges
uses net
> bodyTooLarge()
# Outside of a request, and for every body that fits.
= false
> bodyTooLarge(100)
# The limit stands in `bodyLimit`.
x E205  wrong arguments to bodyTooLarge: got (Int), write bodyTooLarge() -> Bool uses net
```

### bodyInParts, receiveBody
Take a large upload piece by piece, while it still comes in.
Words: upload, streaming request, large file, multipart, chunked, progress, expect 100-continue

Usually the handler begins when the whole body is there. `bodyInParts` names the requests for which it begins at once, and `receiveBody` then gives the next piece. So a file of any size needs only little memory.

```duoryn check
use http

fn handle(_req: Request) -> Response uses net {
    var size = 0
    while true {
        match receiveBody(262144, 10000) {
            Ok(part) {
                if part.len == 0 { break }
                size += part.len
            }
            Err(reason) { return Response { status: 400, body: reason } }
        }
    }
    return Response { body: intText(size) + " bytes\n" }
}

fn main() uses net {
    listen(8080)?
    bodyInParts(req => req.path == "/upload")
    serveHttp(handle, 4)
}
```

```text
$ curl --data-binary @film.mp4 http://localhost:8080/upload
734003200 bytes
```

The first value is the most that one piece may have, the second one the longest time to wait for it. Empty bytes mean that everything has come. `bodyLimit` does not hold here, so count the bytes yourself and stop when it is too much. A handler that has seen enough can answer at any time.

```edges
uses net
> receiveBody(1000, 0).isOk()
# Outside of a request there is no body.
= true
> bodyInParts(true)
# It takes a function, such as req => req.path == "/upload".
x E205  unknown function: true, Duoryn has true
> receiveBody(1000)
x E205  wrong arguments to receiveBody: got (Int), write receiveBody(max: Int, timeoutMillis: Int) -> Result<Bytes> uses net
```

### bufferLimit
Set how much memory the server keeps for slow clients.
Words: memory limit, slow client, buffer, out of memory

64 MiB for all clients together is enough for most servers. With a `bodyLimit` or `messageLimit` above 16 MiB it is four times that limit. Raise it for many large answers to slow phones, lower it on a very small computer.

```duoryn check
use http

fn handle(_req: Request) -> Response { return Response { body: "Welcome\n" } }

fn main() uses net {
    listen(8080)?
    bufferLimit(16 * 1024 * 1024)
    serveHttp(handle, 4)
}
```

```text
$ curl http://localhost:8080
Welcome
```

```edges
uses net
> bufferLimit(1048576)
  "set"
= "set"
> bufferLimit(0)
  "set"
! bufferLimit expects 1048576 to 1099511627776 bytes, found 0
> bufferLimit(-1)
  "set"
! bufferLimit expects 1048576 to 1099511627776 bytes, found -1
> bufferLimit(9223372036854775807)
  "set"
! bufferLimit expects 1048576 to 1099511627776 bytes, found 9223372036854775807
```

## Change the other limits

Every limit of the server has a value that suits most services, and you can choose another one. Call these functions in `main`, before `serveHttp`. A value outside of what a limit takes ends the program at the start, with a message that names both ends. [Limits of a server](#limits-of-a-server) below has all of them in one table.

### connectionLimit
Choose how many connections may be open at the same time.
Words: max connections, c10k, c100k, too many open files, ulimit, descriptors, capacity

Without it the server takes as many as the system allows, 57,312 at most. With it the server asks the system for more, up to 900,000. When the system refuses, the program does not start and says how many descriptors it needs, see `ulimit -n`.

A new connection above the limit closes the one that has been idle for the longest time.

```duoryn check
use http

fn handle(_req: Request) -> Response { return Response { body: "Welcome\n" } }

fn main() uses net {
    listen(8080)?
    connectionLimit(20000)
    serveHttp(handle, 4)
}
```

```edges
uses net
> connectionLimit(20000)
  "set"
= "set"
> connectionLimit(15)
  "set"
! connectionLimit expects 16 to 900000 connections, found 15
> connectionLimit(900001)
  "set"
! connectionLimit expects 16 to 900000 connections, found 900001
```

### addressLimit
Choose how many connections one address may have open at the same time.
Words: rate limit, per ip, limit_conn, ddos, abuse, flood, max connections per client, slowloris, block visitor

Without it nobody counts them, and one visitor can take all places of `connectionLimit`. A connection above the limit is closed without an answer, and a line on standard error names the address.

A browser opens up to six connections, or one with HTTP/2. Many people can share one address, such as a whole school, so 100 is a careful choice. An IPv6 address counts with its first 64 bits, because one customer usually has all behind them.

```duoryn check
use http

fn handle(_req: Request) -> Response { return Response { body: "Welcome\n" } }

fn main() uses net {
    listen(8080)?
    addressLimit(100)
    serveHttp(handle, 4)
}
```

Leave it out behind a proxy or a load balancer. There all visitors have the address of the proxy.

```edges
uses net
> addressLimit(100)
  "set"
= "set"
> addressLimit(0)
  "set"
! addressLimit expects 1 to 900000 connections, found 0
> addressLimit(900001)
  "set"
! addressLimit expects 1 to 900000 connections, found 900001
```

### idleLimit
Choose how long a client may stay connected between two requests.
Words: keep-alive, keepalive timeout, idle timeout, load balancer, 502

Without it that is 75 seconds. Behind a load balancer choose more seconds than it does, or a request can meet a connection that is just closing.

```duoryn check
use http

fn handle(_req: Request) -> Response { return Response { body: "Welcome\n" } }

fn main() uses net {
    listen(8080)?
    idleLimit(120)
    serveHttp(handle, 4)
}
```

```edges
uses net
> idleLimit(120)
  "set"
= "set"
> idleLimit(0)
  "set"
! idleLimit expects 1 to 86400 seconds, found 0
> idleLimit(86401)
  "set"
! idleLimit expects 1 to 86400 seconds, found 86401
```

### slowLimit
Choose the patience with clients that send or take nothing.
Words: slow client, timeout, slowloris, read timeout, write timeout, stalled download

Without it a client has 10 seconds to send its first request, to end its headers, and to take something of its answer. More time helps visitors with a very bad line, and also holds a place longer for one who means harm.

```duoryn check
use http

fn handle(_req: Request) -> Response { return Response { body: "Welcome\n" } }

fn main() uses net {
    listen(8080)?
    slowLimit(30)
    serveHttp(handle, 4)
}
```

```edges
uses net
> slowLimit(30)
  "set"
= "set"
> slowLimit(0)
  "set"
! slowLimit expects 1 to 86400 seconds, found 0
> slowLimit(86401)
  "set"
! slowLimit expects 1 to 86400 seconds, found 86401
```

### uploadLimit
Choose how long a request with its body may take to arrive.
Words: upload timeout, slow upload, 408, large file, request timeout

Without it that is 60 seconds, and one second more for each 64 KiB that arrive. A request that takes longer gets the status 408.

```duoryn check
use http

fn handle(_req: Request) -> Response { return Response { body: "Welcome\n" } }

fn main() uses net {
    listen(8080)?
    uploadLimit(600)
    serveHttp(handle, 4)
}
```

```edges
uses net
> uploadLimit(600)
  "set"
= "set"
> uploadLimit(0)
  "set"
! uploadLimit expects 1 to 86400 seconds, found 0
> uploadLimit(86401)
  "set"
! uploadLimit expects 1 to 86400 seconds, found 86401
```

### stopLimit
Choose how long requests may go on after the server has been asked to stop.
Words: graceful shutdown, SIGTERM, drain, docker stop, kubernetes, termination

Without it that is 10 seconds. The server ends sooner when nothing is left. Whoever stops it has to wait as long: Docker takes 10 seconds without `--stop-timeout`, Kubernetes 30.

```duoryn check
use http

fn handle(_req: Request) -> Response { return Response { body: "Welcome\n" } }

fn main() uses net {
    listen(8080)?
    stopLimit(25)
    serveHttp(handle, 4)
}
```

```edges
uses net
> stopLimit(25)
  "set"
= "set"
> stopLimit(0)
  "set"
! stopLimit expects 1 to 86400 seconds, found 0
> stopLimit(86401)
  "set"
! stopLimit expects 1 to 86400 seconds, found 86401
```

### headerLimit
Choose how large the headers of a request may be.
Words: header size, large cookies, 431, request header fields too large, long url

Without it the first line and all headers have at most 16 KiB together. A larger request gets the status 431.

```duoryn check
use http

fn handle(_req: Request) -> Response { return Response { body: "Welcome\n" } }

fn main() uses net {
    listen(8080)?
    headerLimit(64 * 1024)
    serveHttp(handle, 4)
}
```

```edges
uses net
> headerLimit(64 * 1024)
  "set"
= "set"
> headerLimit(1023)
  "set"
! headerLimit expects 1024 to 1048576 bytes, found 1023
> headerLimit(2000000)
  "set"
! headerLimit expects 1024 to 1048576 bytes, found 2000000
```

### messageLimit
Choose how large a WebSocket message of a client may be.
Words: websocket message size, max payload, 1009, message too big

Without it that is 1 MiB. A larger message ends the connection with the code 1009.

```duoryn check
use http

fn handle(_req: Request) -> Response { return Response { body: "Welcome\n" } }

fn main() uses net {
    listen(8080)?
    messageLimit(8 * 1024 * 1024)
    serveHttp(handle, 4)
}
```

```edges
uses net
> messageLimit(8 * 1024 * 1024)
  "set"
= "set"
> messageLimit(124)
  "set"
! messageLimit expects 125 to 1073741824 bytes, found 124
> messageLimit(2000000000)
  "set"
! messageLimit expects 125 to 1073741824 bytes, found 2000000000
```

### pingLimit
Choose when the server asks a quiet WebSocket client whether it is still there.
Words: ping, pong, heartbeat, websocket timeout, dead connection, proxy timeout

Without it that is after 30 seconds. When no answer comes within `slowLimit`, the connection ends. A proxy in front that closes quiet connections needs a smaller value here than its own.

```duoryn check
use http

fn handle(_req: Request) -> Response { return Response { body: "Welcome\n" } }

fn main() uses net {
    listen(8080)?
    pingLimit(20)
    serveHttp(handle, 4)
}
```

```edges
uses net
> pingLimit(20)
  "set"
= "set"
> pingLimit(0)
  "set"
! pingLimit expects 1 to 3600 seconds, found 0
> pingLimit(3601)
  "set"
! pingLimit expects 1 to 3600 seconds, found 3601
```

### keepLimit
Choose how long a connection to another server stays open for the next request.
Words: keep-alive, connection pool, idle timeout, database, upstream

Without it that is 60 seconds. Choose less than the other server does.

```duoryn check
use http

fn handle(_req: Request) -> Response { return Response { body: "Welcome\n" } }

fn main() uses net {
    listen(8080)?
    keepLimit(30)
    serveHttp(handle, 4)
}
```

```edges
uses net
> keepLimit(30)
  "set"
= "set"
> keepLimit(0)
  "set"
! keepLimit expects 1 to 86400 seconds, found 0
> keepLimit(86401)
  "set"
! keepLimit expects 1 to 86400 seconds, found 86401
```

### holdRequests
Let new requests wait for a moment without using a process.
Words: rate limit, throttle, pause, backpressure, queue

No worker begins with a request before this time of `monotonicNanos()`. The requests wait in their connections and begin afterwards in the order in which they came. Everything that has begun goes on. The last call counts, and 0 ends the pause.

```duoryn check
use http

fn handle(req: Request) -> Response uses net, clock {
    if req.path == "/calm" { holdRequests(monotonicNanos() + 50 * 1000000) }
    return Response { body: "hello\n" }
}

fn main() uses net, clock {
    listen(8080)?
    serveHttp(handle, 4)
}
```

It is meant for milliseconds. For a pause of seconds, an answer with the status 503 is better, because the client then knows about it.

With [`requestArrived`](#requestArrived) a handler can refuse the requests that have waited too long.

```edges
uses net, clock
> holdRequests("50")
x E205  wrong arguments to holdRequests: got (Text), write holdRequests(until: Int) uses net, parseInt(text) reads a number
> holdRequests()
x E205  wrong arguments to holdRequests: got (), write holdRequests(until: Int) uses net
```

## Send a long answer in parts

### startStream, sendPart
Send an answer piece by piece, while the next piece is still in the making.
Words: stream, chunked, server-sent events, progress, flush, large download

`startStream` sends the status and the type, `sendPart` each piece. The response that you return at the end is the last piece. Both give `false` when the client has gone, so stop then.

When you know the length of the whole answer in bytes, write `startStream(200, "application/zip", 5000000)`. Then a browser can show how much of a download is left. The time limit of `serveHttp` starts anew with each piece then, so a slow visitor can load a large file. When other requests wait and slow visitors hold most of the processes, those beyond the limit are cut off.

```duoryn check
use http

fn handle(_req: Request) -> Response uses net, clock {
    if !startStream(200, "text/plain") { return Response {} }
    for step in 1..4 {
        if !sendPart("Step " + intText(step) + "\n") { return Response {} }
        sleepMillis(500)
    }
    return Response { body: "Done\n" }
}

fn main() uses net, clock {
    listen(8080)?
    serveHttp(handle, 4)
}
```

```text
$ curl -N http://localhost:8080
Step 1
Step 2
Step 3
Done
```

```edges
uses net
> startStream(200, "text/plain")
# Nobody waits for an answer outside of a request.
= false
> sendPart("Step 1\n")
= false
> startStream(200, "text/plain", 12)
= false
> startStream(200, "text/plain", -5)
! expected a length of at least 0 bytes, found -5
> startStream(200)
x E205  wrong arguments to startStream: got (Int), write startStream(status: Int, type: Text) -> Bool uses net or startStream(status: Int, type: Text, length: Int) -> Bool uses net
> startStream(99, "text/plain")
! expected the status of an answer with a body, from 200 to 599 without 204, 205 and 304, found 99
> sendPart(1)
x E205  wrong arguments to sendPart: got (Int), write sendPart(data: Bytes) -> Bool uses net
```

### sendTrailer
Add a header behind the last piece of an answer.
Words: trailer, checksum, http trailers, grpc-status

For something that you know only at the end, such as a checksum of all pieces. It works for an answer that `startStream` has begun without a length. Browsers do not show such headers to a page, but programs can read them.

```duoryn check
use crypto
use http

fn handle(_req: Request) -> Response uses net {
    if !startStream(200, "text/plain") { return Response {} }
    let text = "all prices of today\n"
    if !sendPart(text) { return Response {} }
    if !sendTrailer("X-Sum", hexText(sha256(text))) { return Response {} }
    return Response {}
}

fn main() uses net {
    listen(8080)?
    serveHttp(handle, 4)
}
```

```edges
uses net
> sendTrailer("X-Sum", "12")
# Nobody waits for an answer outside of a request.
= false
> sendTrailer("X-Sum", 12)
x E205  wrong arguments to sendTrailer: got (Text, Int), write sendTrailer(name: Text, value: Text) -> Bool uses net, intText(n) makes a Text
```

### clientGone
Notice that nobody waits for the answer any more, and end long work early.
Words: disconnected, cancelled, aborted, closed connection, timeout

```duoryn check
use http

fn handle(_req: Request) -> Response uses net, clock {
    var seconds = 0
    while seconds < 3 && !clientGone() {
        sleepMillis(1000)
        seconds += 1
    }
    return Response { body: "Worked for " + intText(seconds) + " seconds\n" }
}

fn main() uses net, clock {
    listen(8080)?
    serveHttp(handle, 4)
}
```

```text
$ curl http://localhost:8080
Worked for 3 seconds
```

```edges
uses net
> clientGone()
# Outside of a request nobody waits.
= true
> clientGone(1)
x E205  wrong arguments to clientGone: got (Int), write clientGone() -> Bool uses net
```

## Answer a request later

A handler can end and leave its request open. Then no process waits, and somebody else answers by the number of the request.

### requestNumber, answerLater, answerRequest
Give a request to another process that answers it when the result is there.
Words: async, deferred response, long polling, promise, batch, queue, 504

The handler gives `requestNumber()` away and returns `answerLater(seconds)`. When nobody answers in this time, the client gets 504. Give the number away as the last step, because an answer waits until the handler has ended.

```duoryn check
use http

fn handle(_req: Request) -> Response uses net, workspace {
    // Only one request can wait at this place.
    if !sharedSwap(0, 0, requestNumber()) { return Response { status: 503, body: "Try again\n" } }
    return answerLater(10)
}

fn answerNow() uses net, workspace {
    let number = sharedInt(0)
    if number == 0 { return }
    setSharedInt(0, 0)
    let _ = answerRequest(number, Response { body: "Done\n" }, ["Cache-Control: no-store"])
}

fn main() uses net, workspace {
    listen(8080)?
    shareMemory(8)?
    runEvery(100, answerNow)
    serveHttp(handle, 4)
}
```

```text
$ curl http://localhost:8080
Done
```

`answerRequest` gives `false` when the client has gone or has its answer already.

```edges
use http
uses net
> requestNumber()
# Outside of a request there is none.
= 0
> answerRequest(7, Response { body: "tea" }, [])
= false
> answerLater(0).status
! answerLater needs at least one second, found 0
> answerRequest(7, "tea", [])
x E206  wrong arguments to answerRequest: got (Int, Text, List<Text>), it is declared as fn answerRequest(number: Int, response: Response, headers: List<Text>) -> Bool
```

### requestWaits
Notice that a client has gone before you work for it.
Words: cancelled, aborted, disconnected, closed connection, still there

```duoryn check
use http

const FREE = 0

fn handle(_req: Request) -> Response uses net, workspace {
    if !sharedSwap(0, FREE, requestNumber()) { return Response { status: 503 } }
    return answerLater(30)
}

fn work() uses net, workspace, clock {
    let number = sharedInt(0)
    if number == FREE { return }
    var steps = 0
    while steps < 5 && requestWaits(number) {
        sleepMillis(200)
        steps += 1
    }
    let _ = answerRequest(number, Response { body: intText(steps) + " steps\n" }, [])
    setSharedInt(0, FREE)
}

fn main() uses net, workspace, clock {
    listen(8080)?
    shareMemory(8)?
    runEvery(100, work)
    serveHttp(handle, 4)
}
```

```text
$ curl http://localhost:8080
5 steps
```

```edges
uses net
> requestWaits(7)
= false
> requestWaits(-1)
= false
```

### startAnswer, sendAnswer, finishAnswer
Send many long answers in parts from one process, without waiting for slow clients.
Words: stream, server-sent events, chunked, backpressure, events, live updates, content-length

`startAnswer` begins the answer of a request that waits. Its last value is the length of all parts together, or `None` when nobody knows it. The answer then belongs to the process that has started it, usually a function of `runEvery`.

`sendAnswer` never waits. Its result is how many bytes the client has not taken yet. Send more only when it is 0. `waitConnections` tells when there is room again, and `sendAnswer(number, bytes(0))` sends the rest on.

```duoryn check
use http

fn handle(_req: Request) -> Response uses net, workspace {
    if !sharedSwap(0, 0, requestNumber()) { return Response { status: 503 } }
    return answerLater(10)
}

fn count() uses net, workspace, connect {
    let number = sharedInt(0)
    if number == 0 { return }
    setSharedInt(0, 0)
    if !startAnswer(number, 200, "text/plain", [], None) { return }
    for i in 1..4 {
        var left = sendAnswer(number, ("Line " + intText(i) + "\n").asBytes()).getOr(-1)
        while left > 0 {
            let _ = waitConnections([], [number], 1000)
            left = sendAnswer(number, bytes(0)).getOr(-1)
        }
        // The client has gone.
        if left < 0 { return }
    }
    let _ = finishAnswer(number, true)
}

fn main() uses net, workspace, connect {
    listen(8080)?
    shareMemory(8)?
    runEvery(100, count)
    serveHttp(handle, 4)
}
```

```text
$ curl http://localhost:8080
Line 1
Line 2
Line 3
```

With `finishAnswer(number, false)`, or when the function ends before it has finished, the client sees that something is missing. So does one that got fewer bytes than announced.

```edges
use http
uses net
> startAnswer(7, 200, "text/plain", [], None)
# No request with this number waits.
= false
> sendAnswer(7, bytes(3))
= Err("this process has no open answer with this number")
> finishAnswer(7, true)
= false
> startAnswer(7, 200, "text/plain", [], Some(-5))
= false
> sendAnswer("7", bytes(3))
x E205  wrong arguments to sendAnswer: got (Text, Bytes), write sendAnswer(number: Int, data: Bytes) -> Result<Int> uses net, parseInt(text) reads a number
```

## Work beside the requests

### runEvery
Run a function again and again beside the server, for example to clean up.
Words: background job, timer, interval, cron, periodic, setInterval, scheduler

Call it before `serveHttp`. The function has no parameters and no result. `() => cleanUp(days)` hands it a value of `main`. It runs at once and then after every pause, here 60 seconds.

```duoryn check
use http

fn cleanUp() uses console { print("Old orders are gone") }

fn handle(_req: Request) -> Response { return Response { body: "Welcome\n" } }

fn main() uses net, console {
    listen(8080)?
    runEvery(60000, cleanUp)
    serveHttp(handle, 4)
}
```

```text
$ curl http://localhost:8080
Welcome
```

For work that must not get lost when the computer restarts, use the module `jobs`.

```edges
uses net
fn cleanUp() {}
fn count() -> Int { return 1 }
> runEvery(60000, cleanUp)
  "ready"
# It starts with `serveHttp`.
= "ready"
> runEvery(0, cleanUp)
  "ready"
! expected a pause of 1 to 86400000 ms, found 0
> runEvery(-1, cleanUp)
  "ready"
! expected a pause of 1 to 86400000 ms, found -1
> runEvery(60000, cleanUp())
  "ready"
# Give the name of the function and do not call it.
x E206  runEvery needs a function without parameters and result, such as cleanUp or () => ...
> runEvery(60000, count)
  "ready"
x E206  runEvery needs a function without parameters and result, such as cleanUp or () => ..., got fn count() -> Int
> let text = "tea"
  runEvery(60000, () => print(text))
  "ready"
= "ready"
> runEvery(60000, () => cleanUp())
  "ready"
= "ready"
> runEvery(cleanUp, 60000)
  "ready"
x E205  cleanUp is a function, a call is written cleanUp(...)
```

### wakeOn, wake
Let a request start the background work at once, without the rest of the pause.
Words: notify, signal, condition variable, trigger, wake up

The function of `runEvery` calls `wakeOn` with a name of your choice, before it looks for work. The handler calls `wake` with the same name. The result of `wake` tells whether a function was waiting for this name.

```duoryn check
use http

fn sendMails() uses clock, console {
    wakeOn("mail")
    print("Looking for new mails")
}

fn handle(_req: Request) -> Response uses clock {
    wake("mail")
    return Response { body: "Your mail is on its way\n" }
}

fn main() uses net, clock, console {
    listen(8080)?
    runEvery(60000, sendMails)
    serveHttp(handle, 4)
}
```

```text
$ curl http://localhost:8080
Your mail is on its way
```

```edges
uses clock
> wake("mail")
# Nobody waits for this name.
= false
> wake("")
= false
> wakeOn("mail")
  "waiting"
# Outside of `runEvery` it does nothing.
= "waiting"
> wakeOn("mail")
  wake("mail")
= false
> wake("m".repeat(1000))
= false
```

### stopping
Let long background work end in good order when the server is asked to stop.
Words: shutdown, SIGTERM, graceful, exit, stop

After the request to stop, the work has ten seconds to finish.

```duoryn check
use http

fn countStock() uses clock, console {
    for shelf in 1..1000 {
        if stopping() {
            print("Stopped before shelf", shelf)
            return
        }
        sleepMillis(100)
    }
}

fn handle(_req: Request) -> Response { return Response { body: "Welcome\n" } }

fn main() uses net, clock, console {
    listen(8080)?
    runEvery(60000, countStock)
    serveHttp(handle, 4)
}
```

```text
$ curl http://localhost:8080
Welcome
```

```edges
uses clock
> stopping()
# Outside of a server.
= false
> if stopping { "stop" } else { "go on" }
# The brackets belong to the call.
x E205  stopping is a function, a call is written stopping(...)
```

## Talk to browsers with WebSocket

A WebSocket is a connection that stays open, so that the server can send something at any time: a chat, a game, prices. `openSocket` from the [web helpers](/docs/libraries/web) accepts one and gives it a tag, a text that says what it belongs to. A page opens it with `new WebSocket("ws://localhost:8080/")`.

### sendSocket, sockets
Send a message to one browser, or to all with the same tag.
Words: websocket, broadcast, chat, push, live, realtime

`sockets` gives the ids of all open connections with this tag, `sendSocket` sends to one id. The last value of `serveHttp` names the function that gets every message.

```duoryn check
use http
use web

fn handle(req: Request) -> Response uses net {
    if !sameOrigin() { return Response { status: 403 } }
    if openSocket(req, "chat") { return Response { body: "Welcome to the chat" } }
    return Response { status: 426, body: "Please come with a WebSocket\n" }
}

fn received(message: Message) uses net { for id in sockets("chat") { sendSocket(id, "Somebody says: " + lossyText(message.data)) } }

fn main() uses net {
    listen(8080)?
    serveHttp(handle, 4, 30, received)
}
```

```text
$ curl http://localhost:8080
Please come with a WebSocket
```

A `Text` goes out as a text message, `Bytes` go out as a binary one. `message.data` is always `Bytes`. `lossyText` makes a `Text` of it as above.

```edges
uses net
> sockets("chat")
# Nobody is there.
= []
> sockets("")
= []
> sockets("Chat") == sockets("chat")
= true
> sendSocket(1, "Hello")
# There is no such connection, or it has ended.
= false
> sendSocket(-1, "Hello")
= false
> sendSocket("chat", "Hello")
# It takes one id. Go through `sockets("chat")` for all.
x E205  wrong arguments to sendSocket: got (Text, Text), write sendSocket(id: Int, data: Text) -> Bool uses net or sendSocket(id: Int, data: Bytes) -> Bool uses net, parseInt(text) reads a number
```

### socketBacklog
Skip a message for a browser that is too slow to take them all.
Words: slow client, buffered amount, backpressure, queue, drop messages

This is for messages that replace each other, such as prices. A slow phone then gets the newest price later, and not all old ones.

```duoryn check
use http
use web

fn sendPrice() uses net, clock {
    let price = "Tea costs " + intText(900 + unixMillis() / 1000 % 100) + " cents"
    for id in sockets("prices") { if socketBacklog(id) == 0 { sendSocket(id, price) } }
}

fn handle(req: Request) -> Response uses net {
    if sameOrigin() && openSocket(req, "prices") { return Response { body: "Prices follow" } }
    return Response { status: 426, body: "Please come with a WebSocket\n" }
}

fn received(_message: Message) {}

fn main() uses net, clock {
    listen(8080)?
    runEvery(1000, sendPrice)
    serveHttp(handle, 4, 30, received)
}
```

```text
$ curl http://localhost:8080
Please come with a WebSocket
```

```edges
uses net
> socketBacklog(1)
# There is no such connection.
= 0
> socketBacklog(-1)
= 0
> socketBacklog("prices")
x E205  wrong arguments to socketBacklog: got (Text), write socketBacklog(id: Int) -> Int uses net, parseInt(text) reads a number
```

### socketOpen
Ask whether a WebSocket connection is still there.
Words: connected, online, presence, room members, disconnected

No other connection ever gets the same number. So keep it together with what belongs to the visitor, and throw both away when this gives `false`.

```duoryn check
use http
use web

fn handle(req: Request) -> Response uses net {
    if sameOrigin() && openSocket(req, "room") { return Response { body: "Welcome" } }
    let here = sockets("room").filter(id => socketOpen(id)).len
    return Response { body: intText(here) + " in the room\n" }
}

fn received(_message: Message) {}

fn main() uses net {
    listen(8080)?
    serveHttp(handle, 4, 30, received)
}
```

```text
$ curl http://localhost:8080
0 in the room
```

```edges
uses net
> socketOpen(1)
# There is no such connection.
= false
> socketOpen(-1)
= false
```

### closeSocket
End the connection to one browser.
Words: close websocket, disconnect, kick, 1000, goodbye

The code tells the browser why. 1000 means that everything is done. 1008 stands for a client that breaks a rule and 1011 for a fault of the server. For reasons of your own take a code from 4000 to 4999.

```duoryn check
use http
use web

fn handle(req: Request) -> Response uses net {
    if sameOrigin() && openSocket(req, "chat") { return Response { body: "Say bye to leave" } }
    return Response { status: 426, body: "Please come with a WebSocket\n" }
}

fn received(message: Message) uses net { if lossyText(message.data) == "bye" { closeSocket(message.socket, 1000) } }

fn main() uses net {
    listen(8080)?
    serveHttp(handle, 4, 30, received)
}
```

```text
$ curl http://localhost:8080
Please come with a WebSocket
```

```edges
uses net
> closeSocket(1, 1000)
# There is no such connection, or it has ended.
= false
> closeSocket(1, 4000)
# The codes from 4000 on are yours.
= false
> closeSocket(1, 1008)
# This one says that a client has broken a rule.
= false
> closeSocket(1, 5)
! expected a code from 1000 to 1003, 1007 to 1014 or 3000 to 4999 for the end of a WebSocket, found 5
> closeSocket(1)
# The code belongs to it, 1000 for a normal end.
x E205  wrong arguments to closeSocket: got (Int), write closeSocket(id: Int, code: Int) -> Bool uses net
> closeSocket("chat", 1000)
x E205  wrong arguments to closeSocket: got (Text, Int), write closeSocket(id: Int, code: Int) -> Bool uses net, parseInt(text) reads a number
```

## Connect a visitor to another server

### joinConnection
Tie the visitor to an open connection, so that each gets what the other sends.
Words: tunnel, websocket proxy, upgrade, raw connection, pipe, splice

`passOn` of [passing requests on](/docs/libraries/proxy) does this for WebSockets by itself. Take `joinConnection` for another protocol that begins with an HTTP request. It sends the first bytes to the visitor and copies in both directions until one side ends. The time limit of the request does not count here. When you stop the server, the connection goes on until nobody has sent anything for three seconds, at most ten. The handler returns any `Response` afterwards, and nobody gets it.

```duoryn check
use http

fn handle(_req: Request) -> Response uses net, connect {
    let echo = match openConnection(numericAddress("127.0.0.1", 7000), false, "", 1000) { Ok(id) { id } Err(reason) { return Response { status: 502, body: reason } } }
    joinConnection(echo, "HTTP/1.1 101 Switching Protocols\r\nConnection: Upgrade\r\nUpgrade: echo\r\n\r\n")
    closeConnection(echo)
    return Response {}
}

fn main() uses net, connect {
    listen(8080)?
    serveHttp(handle, 4)
}
```

```edges
uses net, connect
> joinConnection(1, "hello")
# Outside of a request nobody is there.
= false
> joinConnection("127.0.0.1:7000", "hello")
x E205  wrong arguments to joinConnection: got (Text, Text), write joinConnection(id: Int, first: Bytes) -> Bool uses connect, net, parseInt(text) reads a number
```

## Count and watch

### addCounter, readCounters
Count something over all requests, such as orders or errors.
Words: counter, statistics, atomic, shared total, number of visits

All workers add to the same total. `readCounters` gives lines with the name and the total. They start at zero with the server, so do not keep money in them.

```duoryn
use http

fn main() uses net, console {
    addCounter("orders", 1)
    addCounter("orders", 1)
    addCounter("cups", 6)
    for line in readCounters() { print(line) }
}
```

```output
orders 2
cups 6
```

Do not make a name from what a client sends: every new name takes a place until the server ends.

```edges
uses net
> readCounters()
= []
> addCounter("orders", 0)
= true
> addCounter("orders", 5)
  addCounter("orders", -2)
  readCounters()
# A negative number subtracts.
= ["orders 3"]
> addCounter("orders", 1)
  addCounter("Orders", 1)
  readCounters()
= ["orders 1","Orders 1"]
> addCounter("green tea", 1)
  readCounters()
# The number stands behind the last blank.
= ["green tea 1"]
> addCounter("", 1)
= false
> addCounter("a".repeat(240), 1)
= true
> addCounter("a".repeat(241), 1)
= false
> addCounter("a\nb", 1)
# A name has one line.
= false
> addCounter("orders", 9223372036854775807)
  addCounter("orders", 1)
  readCounters()
! integer overflow, the result needs more than 64 bits
> addCounter("orders", 0.5)
x E205  wrong arguments to addCounter: got (Text, Float), write addCounter(name: Text, n: Int) -> Bool uses net, toFloat(n) turns the Int into a Float, x.toInt() drops the decimals of the Float
> addCounter("orders")
x E205  wrong arguments to addCounter: got (Text), write addCounter(name: Text, n: Int) -> Bool uses net
```

### serverState
See how busy the server is, with a name for each number.
Words: workers, load, open connections, health, status, monitoring, websockets, statistics

The result is a [`ServerState`](#type-ServerState). `answered` counts what the server itself has refused, such as `state.answered.getOr(413, 0)` for uploads that were too large.

```duoryn check
use http

fn handle(_req: Request) -> Response uses net {
    let state = serverState()
    return Response { body: intText(state.busy) + " of " + intText(state.workers) + " workers are busy, " + intText(state.waiting) + " requests wait\n" }
}

fn main() uses net {
    listen(8080)?
    serveHttp(handle, 4)
}
```

```text
$ curl http://localhost:8080
1 of 4 workers are busy, 0 requests wait
```

```edges
use http
uses net
> serverState().connections
# No server runs, so there is nothing to count.
= 0
> serverState().answered.getOr(503, 0)
= 0
> serverState()[0]
x E206  only List, Map and Bytes have items, got ServerState
```

### waitingRequests
Get only the number of requests that wait, quickly enough for every request.
Words: load shedding, overload, queue length, backpressure, busy

It reads one number, while `serverState` looks at every connection. So a handler can send visitors away early when too much waits already.

```duoryn check
use http

fn handle(_req: Request) -> Response uses net, clock {
    if waitingRequests() > 500 { return Response { status: 503, body: "Please try again in a minute\n" } }
    sleepMillis(1000)
    return Response { body: "Done\n" }
}

fn main() uses net, clock {
    listen(8080)?
    serveHttp(handle, 4)
}
```

```text
$ curl http://localhost:8080
Done
```

```edges
uses net
> waitingRequests()
# No server runs.
= 0
```

### heldRequests
Get how many requests `holdRequests` lets wait at this moment.
Words: queue length, line, backlog, backpressure, rate limit

These requests wait in their connections and have no process. `waitingRequests` counts the others, whose handlers have begun. It reads two numbers, so a handler can call it for each request.

```duoryn check
use http

fn handle(_req: Request) -> Response uses net, clock {
    if heldRequests() > 1000 { return Response { status: 503, body: "Too many wait already\n" } }
    holdRequests(monotonicNanos() + 1000000)
    return Response { body: "Done\n" }
}

fn main() uses net, clock {
    listen(8080)?
    serveHttp(handle, 4)
}
```

```edges
uses net
> heldRequests()
# Outside of a server nobody waits.
= 0
> heldRequests(1)
x E205  wrong arguments to heldRequests: got (Int), write heldRequests() -> Int uses net
```

### poolState
Get the numbers of `serverState` as a list.
Words: workers, load, open connections, health, status

The first four numbers are the workers, the busy ones, the open connections and the workers that died. [`serverState`](#serverState) has a name for each, and `metricsText` from [logs and metrics](/docs/libraries/metrics) writes them for a collector.

```duoryn check
use http

fn handle(_req: Request) -> Response uses net {
    let state = poolState()
    return Response { body: intText(state[1]) + " of " + intText(state[0]) + " workers are busy\n" }
}

fn main() uses net {
    listen(8080)?
    serveHttp(handle, 4)
}
```

```text
$ curl http://localhost:8080
1 of 4 workers are busy
```

```edges
uses net
> poolState().len
= 22
> poolState()
# No server runs, so there is nothing to count.
= [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]
> poolState()[22]
! list index 22 outside range, the list has 22 items
```
