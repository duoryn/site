---
title: HTTP server
group: Web and network
summary: Answer requests from browsers and other programs, with background work and WebSocket.
from: HTTP server
module: http
hidden: startSocket
---

A server waits for requests and answers each one. You write one function for that, the handler: it takes a `Request` and returns a `Response`. A `Request` has the fields `method`, `path` and `body`.

A server runs until you stop it, so most programs here show no output. Save one as `server.duo`, start it with `duoryn run server.duo`, and ask it from a second terminal with `curl`, as shown below the program. Ctrl+C stops it.

| You want | Use |
| --- | --- |
| A value behind the `?` of an address, a form, a cookie, files | The [web helpers](/docs/functions/web-helpers) |
| Data that all requests share | The store, or `addCounter` for totals |
| `https` in the address | `useCertificate`, see [HTTPS server](/docs/functions/https-server) |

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

### serveHttp
Answer requests with your handler, several at the same time.
Words: run server, handler, router, workers, threads, route, start, web server, 404

Call it after `listen`, as the last line of `main`. The number says how many workers answer at the same time. 4 to 8 are fine to begin with.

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

`asText()` stops the request with the status 500 when the body holds bytes that are no text. `tryText(req.body)` gives an error in place of that, so that you can answer it.

Each worker is a process of its own. A value that one request computes is gone in the next one, so keep data in the store or in a database.

A request may take 30 seconds. `serveHttp(handle, 4, 5)` allows 5. A fourth value names the function for messages from WebSockets, see `sendSocket`.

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

### requestQuery
Read everything behind the question mark of the address.
Words: query string, parameters, ?, url parameters, GET parameters

For one value of it use `queryValue` from the [web helpers](/docs/functions/web-helpers). That also turns `%20` and `+` back into spaces.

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

### bufferLimit
Set how much memory the server keeps for slow clients.
Words: memory limit, slow client, buffer, out of memory

64 MiB for all clients together is enough for most servers. Raise it for many large answers to slow phones, lower it on a very small computer.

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

## Send a long answer in parts

### startStream, sendPart
Send an answer piece by piece, while the next piece is still in the making.
Words: stream, chunked, server-sent events, progress, flush, large download

`startStream` sends the status and the type, `sendPart` each piece. The response that you return at the end is the last piece. Both give `false` when the client has gone, so stop then.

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

## Work beside the requests

### runEvery
Run a function again and again beside the server, for example to clean up.
Words: background job, timer, interval, cron, periodic, setInterval, scheduler

Call it before `serveHttp`. The function has no parameters and no result. It runs at once and then after every pause, here 60 seconds.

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

### stopping
Let long background work end in good order when the server is asked to stop.
Words: shutdown, SIGTERM, graceful, exit, stop

After the request to stop, the work has ten seconds to finish.

```duoryn check
use http

fn countStock() uses clock, console {
    for shelf in 1..1000 {
        if stopping() {
            print("Stopped before shelf " + intText(shelf))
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

## Talk to browsers with WebSocket

A WebSocket is a connection that stays open, so that the server can send something at any time: a chat, a game, prices. `openSocket` from the [web helpers](/docs/functions/web-helpers) accepts one and gives it a tag, a text that says what it belongs to. A page opens it with `new WebSocket("ws://localhost:8080/")`.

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

### closeSocket
End the connection to one browser.
Words: close websocket, disconnect, kick, 1000, goodbye

The code tells the browser why. 1000 means that everything is done, 1008 that a rule was broken.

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

### poolState
See how busy the server is.
Words: workers, load, open connections, health, status

The first four numbers are the workers, the busy ones, the open connections and the workers that died. `metricsText` from [logs and metrics](/docs/functions/metrics) shows all fifteen with their names.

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
