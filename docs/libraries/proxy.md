---
title: Passing requests on
group: Web and network
summary: Let another server answer some requests, with its headers, long answers and WebSockets.
module: proxy
guide: Passing requests on
---

Often a server answers some addresses itself and leaves the rest to another program: an older application, one in another language, or one server for each part of a site. Then the visitors see one address only.

The connection between the two servers has no TLS. So run both on one computer or in a network of your own. TLS towards the visitors works as always, see [HTTPS server](/docs/libraries/https).

## Let another server answer

### passOn
Send the request to another server and return its answer.
Words: reverse proxy, proxy, forward request, gateway, backend, upstream, nginx, websocket proxy

`server` is an address such as `"127.0.0.1:3000"` or a local socket such as `"unix:/run/app.sock"`. Headers, body and answer go through as they are. Long answers and event streams reach the visitor while they come. A WebSocket stays connected as long as both sides want.

```duoryn check
use http
use proxy

fn handle(req: Request) -> Response uses net, connect, files, clock, random, console {
    if req.path == "/health" { return Response { body: "ok\n" } }
    return match passOn(req, PassTo { server: "127.0.0.1:3000" }) {
        Ok(response) { response }
        Err(reason) {
            eprint(reason)
            Response { status: 502, body: "The shop is closed for a moment.\n" }
        }
    }
}

fn main() uses net, connect, files, clock, random, console {
    listen(8080)?
    serveHttp(handle, 4)
}
```

```text
$ curl http://localhost:8080/health
ok
$ curl http://localhost:8080/cups
The shop is closed for a moment.
```

Nothing runs at port 3000 here, so the second answer is your own. The visitor does not see the reason, and you find it on standard error.

The other server reads the address of the visitor in the header `X-Forwarded-For`, the name that the visitor asked for in `X-Forwarded-Host`, and `http` or `https` in `X-Forwarded-Proto`. Lines in `headers` come on top, such as `PassTo { server: "127.0.0.1:3000", headers: ["X-Gate: " + secret] }`. A visitor who sends one of these headers cannot deceive the other server, because yours replace them.

Each WebSocket keeps a process while it is open, about 190 KiB with everything that the system holds for it, and about 120 KiB more after a large message. With the usual limit about 900 of them fit, and one process in eight stays free for ordinary requests. `waitLimit` allows more. An event stream holds a process in the same way, but no process stays free for others there, so choose a `waitLimit` above the number of streams that you expect.

When you stop the server, open WebSockets go on until one side closes them or nobody has sent anything for three seconds. After ten seconds the server ends in any case.

An error says why there is no answer: nobody listens, it takes too long, it breaks the rules of HTTP, or it has more than 32 KiB of headers. The answer has to begin within 30 seconds, or within `timeoutMillis`, and an answer of up to 1 MiB may not pause for longer either. A stream then goes on until the time limit of the request, which `serveHttp(handle, 4, 86400)` sets to a day.

When another proxy already stands in front of this server, it has written these headers itself. `PassTo { server: "127.0.0.1:3000", forwarded: false }` adds none and lets `X-Forwarded-For` and its relatives through as they came. Without a proxy in front, leave it as it is: otherwise any visitor could claim another address.

```edges
use http
use proxy
uses net, connect, files, clock, random
> match passOn(Request { path: "/" }, PassTo { server: "127.0.0.1:1" }) { Ok(_) { "answered" } Err(reason) { reason } }
# Nothing listens there.
= "nothing was sent: connection refused: 127.0.0.1:1"
> match passOn(Request { path: "/" }, PassTo { server: "127.0.0.1:1", headers: ["X-Gate"] }) { Ok(_) { "answered" } Err(reason) { reason } }
= "nothing was sent: expected a header such as \"Name: value\", found \"X-Gate\""
> match passOn(Request { path: "/" }, PassTo { server: "127.0.0.1:1", headers: ["X-Gate: a\r\nX-Role: admin"] }) { Ok(_) { "answered" } Err(reason) { reason } }
# A value from outside cannot add a header of its own.
= "nothing was sent: expected a header such as \"Name: value\", found \"X-Gate: a\\r\\nX-Role: admin\""
> match passOn(Request { path: "/" }, PassTo { server: "127.0.0.1:1", timeoutMillis: 0 }) { Ok(_) { "answered" } Err(reason) { reason } }
= "nothing was sent: expected timeoutMillis from 1 to 3600000, found 0"
> match passOn(Request { path: "/" }, PassTo { server: "127.0.0.1:70000" }) { Ok(_) { "answered" } Err(reason) { reason } }
= "nothing was sent: expected a host, or a host with a port from 1 to 65535 such as \"127.0.0.1:8080\", found \"127.0.0.1:70000\""
> passOn(Request { path: "/" }, "127.0.0.1:3000")
x E206  wrong arguments to passOn: got (Request, Text), it is declared as fn passOn(request: Request, to: PassTo) -> Result<Response>
```

### notSent
Whether the other server got nothing at all of the request, so it can go out again.
Words: retry, try again, restart, twice, duplicate order, idempotent, 503

Another server may be gone for a moment, for example while it restarts. A second try is only safe when the first one did no work, or a customer orders twice. `notSent(reason)` is true when not a single byte went out. After any other error the work may be done already, so do not send a `POST` again.

```duoryn check
use http
use proxy

/// Tries for up to two seconds while the shop restarts.
fn handle(req: Request) -> Response uses net, connect, files, clock, random {
    for _ in 0..20 {
        match passOn(req, PassTo { server: "127.0.0.1:3000" }) {
            Ok(response) { return response }
            Err(reason) { if !notSent(reason) { return Response { status: 502, body: "Please look whether your order has arrived.\n" } } }
        }
        sleepMillis(100)
    }
    return Response { status: 503, body: "The shop is closed for a moment. Nothing was ordered.\n" }
}

fn main() uses net, connect, files, clock, random {
    listen(8080)?
    serveHttp(handle, 4)
}
```

```text
$ curl -d "cup=1" http://localhost:8080/orders
The shop is closed for a moment. Nothing was ordered.
```

Other visitors do not wait meanwhile: a request that sleeps holds no worker. Always limit the number of tries, because `notSent` is also true for an address that can never work.

```edges
use http
use proxy
uses net, connect, files, clock, random
> match passOn(Request { path: "/" }, PassTo { server: "127.0.0.1:1" }) { Ok(_) { false } Err(reason) { notSent(reason) } }
# Nothing listens there.
= true
> match passOn(Request { path: "/" }, PassTo { server: "the shop" }) { Ok(_) { false } Err(reason) { notSent(reason) } }
# Trying again never helps here.
= true
> notSent("the connection was closed before the answer")
# The server may have done the work before.
= false
> notSent("the server has not answered in time")
= false
> notSent("")
= false
```
