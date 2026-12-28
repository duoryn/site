---
title: WebSocket client
group: Web and network
summary: Connect your program to a WebSocket server and exchange messages in both directions.
module: websocket
guide: WebSocket connections to others
---

A WebSocket is a connection that stays open, so that both sides can send at any time. This module is for the side that connects, for example to a service with live prices. To accept WebSockets in your own server, see `openSocket` in the [web helpers](/docs/libraries/web).

The programs below talk to a small server on your own computer. It sends `Connected` and repeats what it gets. Save the server from the entry `openSocket` as `server.duo` and start it with `duoryn run server.duo`.

## Connect

### connectSocket
Open a WebSocket to a server.
Words: ws, wss, connect, client, live, stream, subscribe

The address starts with `ws://`, or with `wss://` for an encrypted connection. A `SocketRequest` can also have `headers`, for example for a login, and a time limit `timeoutMillis`.

```duoryn check
use websocket

fn main() uses connect, files, clock, random, console {
    var socket = connectSocket(SocketRequest { url: "ws://localhost:8080/", headers: ["X-Client: price-screen"] })?
    socket = nextMessage(socket, 5000)?
    match socket.event {
        Message(text) { print(text) }
        else { print("no message") }
    }
    endSocket(socket, 1000, "")?
}
```

```text
Connected
```

An error says what went wrong:

```duoryn
use websocket

fn main() uses connect, files, clock, random, console {
    match connectSocket(SocketRequest { url: "ws://127.0.0.1:1/prices", timeoutMillis: 2000 }) {
        Ok(_) { print("open") }
        Err(reason) { print(reason) }
    }
}
```

```output
connection refused: 127.0.0.1:1
```

```edges
uses net, connect, files, clock, random
> connectSocket(SocketRequest { url: "ws://127.0.0.1:1/" })?.protocol
# No server answers. The `?` in `main` stops the program with the message.
! connection refused: 127.0.0.1:1
> connectSocket("ws://127.0.0.1:1/")
x E206  wrong arguments to connectSocket: got (Text), it is declared as fn connectSocket(r: SocketRequest) -> Result<ClientSocket>
> connectSocket(SocketRequest { url: "http://127.0.0.1:1/" })?.protocol
! expected a URL that starts with ws:// or wss://, found "http:"
> connectSocket(SocketRequest { url: "" })?.protocol
! expected a URL that starts with ws:// or wss://, found something else
> connectSocket(SocketRequest { url: "ws://" })?.protocol
! the URL names no host
> connectSocket(SocketRequest { url: "ws://127.0.0.1:1/#tea" })?.protocol
! a URL for connectSocket() has no part behind a #
> connectSocket(SocketRequest { url: "ws://ada:secret@127.0.0.1:1/" })?.protocol
! a URL for connectSocket() has no user and no password in front of the host, send the header Authorization instead
> connectSocket(SocketRequest { url: "ws://127.0.0.1:1/green tea" })?.protocol
! a URL has only ASCII characters and no blanks, write the one at position 22 with urlEncode() of the module web
> connectSocket(SocketRequest { url: "ws://127.0.0.1:1/", headers: ["Upgrade: websocket"] })?.protocol
! connectSocket() takes care of the header Upgrade, leave it out
> connectSocket(SocketRequest { url: "ws://127.0.0.1:1/", protocols: ["chat, prices"] })?.protocol
# Each protocol is an item of its own.
! expected the name of a protocol without blanks and commas, found "chat, prices"
> connectSocket(SocketRequest { url: "ws://127.0.0.1:1/", timeoutMillis: 0 })?.protocol
! expected timeoutMillis from 1 to 3600000, found 0
> connectSocket(SocketRequest { url: "ws://127.0.0.1:1/", maxBytes: 0 })?.protocol
! expected maxBytes from 1 to 268435456, found 0
> let _silent = openListener("127.0.0.1", 8098)?
  connectSocket(SocketRequest { url: "ws://127.0.0.1:8098/", timeoutMillis: 50 })?.protocol
# This server takes the connection and never answers.
! timed out after 50 ms without an answer to the request for a WebSocket: 127.0.0.1:8098
```

### endSocket
Say goodbye and close the connection.
Words: close, disconnect, 1000, goodbye

The code 1000 means that everything is done. The reason is a short text for the other side and may be empty. The connection is closed in every case. An error only says that the server has not confirmed it.

```duoryn check
use websocket

fn main() uses connect, files, clock, random, console {
    let socket = connectSocket(SocketRequest { url: "ws://localhost:8080/" })?
    print(endSocket(socket, 1000, "closing time")?)
}
```

```text
true
```

```edges
use client
uses net, connect, files, clock, random
let door = openListener("127.0.0.1", 0)?
let line = dial("127.0.0.1", listenerPort(door), "", monotonicNanos() + 1000000000)?
let closed = ClientSocket { id: 0, place: "shop.example:80", protocol: "", event: SocketEvent.Quiet, heardAt: 0, timeoutMillis: 50, maxBytes: 1000, turn: 0, raw: bytes(0), at: 0, kind: 0, whole: bytes(0), pong: bytes(0), closing: false }
let open = ClientSocket { id: line, place: "shop.example:80", protocol: "", event: SocketEvent.Quiet, heardAt: 0, timeoutMillis: 50, maxBytes: 1000, turn: 0, raw: bytes(0), at: 0, kind: 0, whole: bytes(0), pong: bytes(0), closing: false }
> endSocket(closed, 1000, "")
# It has ended already.
= Err("connection is not open: shop.example:80")
> endSocket(open, 1005, "")
# The connection is closed all the same.
= Err("expected a code from 1000 to 1003, 1007 to 1014 or 3000 to 4999, found 1005")
> endSocket(open, 0, "")
= Err("expected a code from 1000 to 1003, 1007 to 1014 or 3000 to 4999, found 0")
> endSocket(open, 1000, "a".repeat(124))
= Err("expected a reason of up to 123 bytes, found 124")
> endSocket(open, 4000, "")
# This server never confirms the end. The codes from 4000 on are yours.
= Err("timed out after 50 ms without an answer to the close: shop.example:80")
> endSocket(open)
x E206  wrong arguments to endSocket: got (ClientSocket), it is declared as fn endSocket(socket: ClientSocket, code: Int, reason: Text) -> Result<Bool>
> let _first = endSocket(open, 0, "")
  endSocket(open, 1000, "")
# The second time there is nothing to close.
= Err("connection is not open: shop.example:80")
```

## Exchange messages

### nextMessage
Wait for the next message of the server.
Words: receive, onmessage, read, listen, event, recv

The second value is how many milliseconds to wait. The result is the socket again, with what has happened in its field `event`. Always put it back into your variable, because the old one does not go on.

| `socket.event` | Meaning |
| --- | --- |
| `Message(text)` | A text has arrived |
| `Binary(data)` | Bytes have arrived |
| `Quiet` | Nothing came in time, and the connection is still open |
| `Closed(code, reason)` | The server has ended the connection |

```duoryn check
use websocket

fn main() uses connect, files, clock, random, console {
    var socket = connectSocket(SocketRequest { url: "ws://localhost:8080/" })?
    var open = true
    while open {
        socket = nextMessage(socket, 1000)?
        match socket.event {
            Message(text) { print(text) }
            Binary(data) { print(data.len) }
            Quiet {
                print("nothing new")
                open = false
            }
            Closed(code, _) {
                print(code)
                open = false
            }
        }
    }
}
```

```text
Connected
nothing new
```

This program stops at the first quiet second. One that follows a server for hours goes on after `Quiet`, see `pingServer`.

```edges
use client
uses net, connect, files, clock, random
let door = openListener("127.0.0.1", 0)?
let line = dial("127.0.0.1", listenerPort(door), "", monotonicNanos() + 1000000000)?
let closed = ClientSocket { id: 0, place: "shop.example:80", protocol: "", event: SocketEvent.Quiet, heardAt: 0, timeoutMillis: 50, maxBytes: 1000, turn: 0, raw: bytes(0), at: 0, kind: 0, whole: bytes(0), pong: bytes(0), closing: false }
let open = ClientSocket { id: line, place: "shop.example:80", protocol: "", event: SocketEvent.Quiet, heardAt: 0, timeoutMillis: 50, maxBytes: 1000, turn: 0, raw: bytes(0), at: 0, kind: 0, whole: bytes(0), pong: bytes(0), closing: false }
> nextMessage(open, 0)?.event == SocketEvent.Quiet
# 0 only looks at what is there already.
= true
> nextMessage(open, 20)?.event == SocketEvent.Quiet
# Nothing has come in 20 milliseconds, and the connection stays open.
= true
> nextMessage(open, -1)?.place
! expected a time limit from 0 to 3600000 ms, found -1
> nextMessage(open, 3600001)?.place
# One hour at most. Call it again in a loop.
! expected a time limit from 0 to 3600000 ms, found 3600001
> let _next = nextMessage(open, 0)?
  nextMessage(open, 0)?.place
# The old value does not go on. Write `socket = nextMessage(socket, 0)?`.
! expected the socket that the last nextMessage() returned, found an older copy: shop.example:80
> nextMessage(closed, 0)?.place
! connection is not open: shop.example:80
> nextMessage(open)?.place
x E206  wrong arguments to nextMessage: got (ClientSocket), it is declared as fn nextMessage(socket: ClientSocket, millis: Int) -> Result<ClientSocket>
```

### sendMessage
Send a text to the server.
Words: send, write, text message, subscribe, json

Many services want a JSON text here. `toJson` makes one from a record.

```duoryn check
use websocket

fn main() uses connect, files, clock, random, console {
    var socket = connectSocket(SocketRequest { url: "ws://localhost:8080/" })?
    sendMessage(socket, "two cups of tea")?
    for _ in 0..2 {
        socket = nextMessage(socket, 5000)?
        match socket.event {
            Message(text) { print(text) }
            else { print("no message") }
        }
    }
}
```

```text
Connected
You said two cups of tea
```

```edges
use client
uses net, connect, files, clock, random
let door = openListener("127.0.0.1", 0)?
let line = dial("127.0.0.1", listenerPort(door), "", monotonicNanos() + 1000000000)?
let closed = ClientSocket { id: 0, place: "shop.example:80", protocol: "", event: SocketEvent.Quiet, heardAt: 0, timeoutMillis: 50, maxBytes: 1000, turn: 0, raw: bytes(0), at: 0, kind: 0, whole: bytes(0), pong: bytes(0), closing: false }
let open = ClientSocket { id: line, place: "shop.example:80", protocol: "", event: SocketEvent.Quiet, heardAt: 0, timeoutMillis: 50, maxBytes: 1000, turn: 0, raw: bytes(0), at: 0, kind: 0, whole: bytes(0), pong: bytes(0), closing: false }
> sendMessage(open, "two cups")
# The system has taken it. Whether the server has read it is not known.
= Ok(true)
> sendMessage(open, "")
# An empty message is a message as well.
= Ok(true)
> sendMessage(open, "Käthe 😀")
= Ok(true)
> sendMessage(closed, "two cups")
= Err("connection is not open: shop.example:80")
> sendMessage(open, 2)
x E206  wrong arguments to sendMessage: got (ClientSocket, Int), it is declared as fn sendMessage(socket: ClientSocket, text: Text) -> Result<Bool>, intText(n) makes a Text
> sendMessage(open, "ä".asBytes())
# For bytes use `sendBinary`.
x E206  wrong arguments to sendMessage: got (ClientSocket, Bytes), it is declared as fn sendMessage(socket: ClientSocket, text: Text) -> Result<Bool>, tryText(data) makes a Text, hexText(data) of the module crypto shows any bytes such as a digest, readText(path) reads a file as a Text
```

### sendBinary
Send bytes that are not a text, such as a picture or sound.
Words: binary message, send bytes, image, audio, blob

The server sees that the message is no text. When both sides exchange texts, use `sendMessage`.

```duoryn check
use websocket

fn main() uses connect, files, clock, random, console {
    let socket = connectSocket(SocketRequest { url: "ws://localhost:8080/" })?
    let sound = bytes(1000, 128)
    print(sendBinary(socket, sound)?)
}
```

```text
true
```

```edges
use client
uses net, connect, files, clock, random
let door = openListener("127.0.0.1", 0)?
let line = dial("127.0.0.1", listenerPort(door), "", monotonicNanos() + 1000000000)?
let closed = ClientSocket { id: 0, place: "shop.example:80", protocol: "", event: SocketEvent.Quiet, heardAt: 0, timeoutMillis: 50, maxBytes: 1000, turn: 0, raw: bytes(0), at: 0, kind: 0, whole: bytes(0), pong: bytes(0), closing: false }
let open = ClientSocket { id: line, place: "shop.example:80", protocol: "", event: SocketEvent.Quiet, heardAt: 0, timeoutMillis: 50, maxBytes: 1000, turn: 0, raw: bytes(0), at: 0, kind: 0, whole: bytes(0), pong: bytes(0), closing: false }
> sendBinary(open, bytes(1000, 128))
= Ok(true)
> sendBinary(open, bytes(0))
= Ok(true)
> sendBinary(open, "tea")
# A text fits as well, but the server gets it as bytes.
= Ok(true)
> sendBinary(closed, bytes(1))
= Err("connection is not open: shop.example:80")
> sendBinary(open, [1, 2, 3])
# A list of numbers is not `Bytes`.
x E206  wrong arguments to sendBinary: got (ClientSocket, List<Int>), it is declared as fn sendBinary(socket: ClientSocket, data: Bytes) -> Result<Bool>
```

### pingServer
Check on a quiet connection whether the server is still there.
Words: ping, pong, heartbeat, keepalive, dead connection, timeout

The server has to answer a ping, and `nextMessage` moves `socket.heardAt` on when it does. Send one after each quiet time. This also keeps a proxy in between from closing the connection.

```duoryn check
use websocket

fn main() uses connect, files, clock, random, console {
    var socket = connectSocket(SocketRequest { url: "ws://localhost:8080/" })?
    socket = nextMessage(socket, 5000)?
    let before = socket.heardAt
    pingServer(socket)?
    socket = nextMessage(socket, 1000)?
    print(if socket.heardAt > before { "the server is there" } else { "no answer" })
}
```

```text
the server is there
```

```edges
use client
uses net, connect, files, clock, random
let door = openListener("127.0.0.1", 0)?
let line = dial("127.0.0.1", listenerPort(door), "", monotonicNanos() + 1000000000)?
let closed = ClientSocket { id: 0, place: "shop.example:80", protocol: "", event: SocketEvent.Quiet, heardAt: 0, timeoutMillis: 50, maxBytes: 1000, turn: 0, raw: bytes(0), at: 0, kind: 0, whole: bytes(0), pong: bytes(0), closing: false }
let open = ClientSocket { id: line, place: "shop.example:80", protocol: "", event: SocketEvent.Quiet, heardAt: 0, timeoutMillis: 50, maxBytes: 1000, turn: 0, raw: bytes(0), at: 0, kind: 0, whole: bytes(0), pong: bytes(0), closing: false }
> pingServer(open)
# It does not wait for the answer. A server that is gone can give `Ok(true)` once.
= Ok(true)
> pingServer(closed)
= Err("connection is not open: shop.example:80")
> pingServer(open, 1000)
# `nextMessage` waits for the answer.
x E206  wrong arguments to pingServer: got (ClientSocket, Int), it is declared as fn pingServer(socket: ClientSocket) -> Result<Bool>
```
