---
title: Connections and own protocols
group: Web and network
summary: Send and receive bytes over TCP, as a client or as a server with its own protocol.
from: Connections
---

Most programs do not need this page: use `fetch` for [requests](/docs/functions/http-requests), `serveHttp` for a [web server](/docs/functions/http-server), and the modules for databases and mail. These operations are for everything else, such as a device that speaks its own protocol. A protocol is the agreement who sends what and when.

A connection is a number, its id. Each program here is server and client at the same time, so that you can try it alone. In real life these are two programs.

## Connect and listen

### openListener
Wait for connections on a port, as a server with its own protocol.
Words: tcp server, bind, listen, socket, port, unix socket

`"127.0.0.1"` lets only this computer connect, `"0.0.0.0"` everybody. The port 0 takes a free one. For a local socket write `openListener("unix:/run/app.sock", 0)`.

```duoryn
use client

fn main() uses net, connect, files, clock, random, console {
    let door = openListener("127.0.0.1", 0)?
    let guest = openConnection(numericAddress("127.0.0.1", listenerPort(door)), false, "", 1000)?
    sendData(guest, "good morning", 1000)?
    waitConnections([door], [], 1000)
    match acceptConnection(door)? {
        Some(id) { print(receiveData(id, 100, 1000)?.asText()) }
        None { print("nobody came") }
    }
}
```

```output
good morning
```

### listenerPort
Find out which port a listener has, after you asked for a free one.
Words: free port, port 0, getsockname, which port

```duoryn
fn main() uses net, console {
    let door = openListener("127.0.0.1", 0)?
    print(listenerPort(door) > 1023)
}
```

```output
true
```

### acceptConnection
Let in the next one who waits at a listener.
Words: accept, incoming, new client, server loop

It does not wait. `None` means that nobody is there, so call `waitConnections` first.

```duoryn
fn main() uses net, console {
    let door = openListener("127.0.0.1", 0)?
    match acceptConnection(door)? {
        Some(_) { print("somebody came") }
        None { print("nobody is waiting") }
    }
}
```

```output
nobody is waiting
```

### openConnection
Connect to an address in numbers.
Words: connect, tcp, udp, socket, client, datagram

`numericAddress` from the module `client` makes the address. For a server with a name, use `dial` from the same module, which also looks up the name. The second value is `false` for TCP and `true` for single packets, UDP. The third one is a name for `keepConnection`, or empty.

```duoryn
use client

fn main() uses connect, files, clock, random, console {
    match openConnection(numericAddress("127.0.0.1", 1), false, "", 1000) {
        Ok(id) { print(id) }
        Err(reason) { print(reason) }
    }
}
```

```output
connection refused
```

### closeConnection
End a connection, or a listener.
Words: close, disconnect, shutdown, free, end

The other side then gets empty bytes from `receiveData`. Close every connection that you do not need any more, because a process can have about 1,000.

```duoryn
use client

fn main() uses net, connect, console {
    let door = openListener("127.0.0.1", 0)?
    let guest = openConnection(numericAddress("127.0.0.1", listenerPort(door)), false, "", 1000)?
    waitConnections([door], [], 1000)
    let host = acceptConnection(door)?.getOr(0)
    closeConnection(host)
    print(receiveData(guest, 100, 1000)?.len)
}
```

```output
0
```

## Send and receive

### sendData
Send bytes or a text, all of it.
Words: send, write, tcp, transmit, socket write

It waits until the system has taken everything, up to the time limit in milliseconds. That does not mean that the other side has read it.

```duoryn
use client

fn main() uses net, connect, console {
    let door = openListener("127.0.0.1", 0)?
    let guest = openConnection(numericAddress("127.0.0.1", listenerPort(door)), false, "", 1000)?
    print(sendData(guest, "2 cups of tea\n", 1000)?)
    waitConnections([door], [], 1000)
    print(receiveData(acceptConnection(door)?.getOr(0), 100, 1000)?.len)
}
```

```output
true
14
```

### receiveData
Read the bytes that have arrived.
Words: recv, read, receive, socket read, end of stream

The result is what is there, up to the number that you allow, and not always a whole message. Two sends can arrive together, and one can arrive in two pieces. So collect the pieces until your message is complete, here up to the line end:

```duoryn
use client

fn readLineFrom(id: Int) -> Result<Text> uses connect {
    var arrived = bytes(0)
    while arrived.indexOf(10) == arrived.len {
        let part = receiveData(id, 1000, 1000)?
        if part.len == 0 { return Err("the other side has gone") }
        arrived += part
    }
    return tryText(arrived.take(arrived.indexOf(10)))
}

fn main() uses net, connect, console {
    let door = openListener("127.0.0.1", 0)?
    let guest = openConnection(numericAddress("127.0.0.1", listenerPort(door)), false, "", 1000)?
    sendData(guest, "2 cups ", 1000)?
    sendData(guest, "of tea\n", 1000)?
    waitConnections([door], [], 1000)
    print(readLineFrom(acceptConnection(door)?.getOr(0))?)
}
```

```output
2 cups of tea
```

Empty bytes mean that the other side has closed the connection. A time limit that is over is an error:

```duoryn
use client

fn main() uses net, connect, console {
    let door = openListener("127.0.0.1", 0)?
    let guest = openConnection(numericAddress("127.0.0.1", listenerPort(door)), false, "", 1000)?
    match receiveData(guest, 100, 50) {
        Ok(data) { print(data.len) }
        Err(reason) { print(reason) }
    }
}
```

```output
timed out
```

### waitConnections
Wait until one of several connections has something to do.
Words: select, poll, epoll, event loop, many clients, ready

The first list holds those from which you want to receive, also a listener, the second one those to which you want to send. The result has all ids that can go on, or none when the time is over. So one process can look after many clients.

```duoryn
use client

fn main() uses net, connect, console {
    let door = openListener("127.0.0.1", 0)?
    let guest = openConnection(numericAddress("127.0.0.1", listenerPort(door)), false, "", 1000)?
    let ready = waitConnections([door, guest], [], 1000)
    print(ready.contains(door))
    print(ready.contains(guest))
}
```

```output
true
false
```

The guest has got nothing yet, so only the door can go on.

### sendSome
Send what fits at once, and do not wait for a slow client.
Words: non-blocking, partial write, slow client, async send

A server with one process uses this, so that one slow client does not stop the others. The last value is the position to start from, and the result is the next one. When it is not the length of your data, wait with `waitConnections` and go on from there.

```duoryn
use client

fn main() uses net, connect, console {
    let door = openListener("127.0.0.1", 0)?
    let guest = openConnection(numericAddress("127.0.0.1", listenerPort(door)), false, "", 1000)?
    let text = "a short answer"
    let next = sendSome(guest, text, 0)?
    print(next == text.len)
}
```

```output
true
```

## Use a connection again

To open a connection takes time, so a server keeps some of them open between its requests. `fetch` and the modules for databases already do this for you.

### keepConnection, keptConnection
Hand back an open connection, and take it again for the next use.
Words: connection pool, reuse, keep alive, persistent, pool

Connections with the same name, given to `openConnection`, belong together. `keptConnection` gives one that nobody uses, or 0 when you should open a new one. The second value says how many may be open at once. The connection gets a new number each time, so forget the old one after `keepConnection`.

```duoryn
use client

fn main() uses net, connect, console {
    let door = openListener("127.0.0.1", 0)?
    let first = openConnection(numericAddress("127.0.0.1", listenerPort(door)), false, "printer", 1000)?
    print(keptConnection("printer", 4, 1000)?)
    keepConnection(first)
    let again = keptConnection("printer", 4, 1000)?
    print(sendData(again, "page 2\n", 1000)?)
}
```

```output
0
true
```

Hand back only a connection on which nothing is left to read. The next user would take the rest for an answer.

### markConnection, connectionMark
Write a number beside a connection, for whoever uses it next.
Words: connection state, label, metadata, remember, pool

There are 256 places, from 0 to 255. Your program decides what they mean, for example that the login on this connection is done.

```duoryn
use client

fn main() uses net, connect, console {
    let door = openListener("127.0.0.1", 0)?
    let id = openConnection(numericAddress("127.0.0.1", listenerPort(door)), false, "printer", 1000)?
    print(connectionMark(id, 0))
    markConnection(id, 0, 1)
    print(connectionMark(id, 0))
}
```

```output
0
1
```
