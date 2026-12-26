---
title: WebSocket
group: Web and network
summary: Connect your program to a WebSocket server and exchange messages in both directions.
module: websocket
---

A WebSocket is a connection that stays open, so that both sides can send at any time. This module is for the side that connects, for example to a service with live prices. To accept WebSockets in your own server, see `openSocket` in the [web helpers](/docs/functions/web-helpers).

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
