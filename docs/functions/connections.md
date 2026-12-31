---
title: Connections and own protocols
group: Programs
summary: Send and receive bytes over TCP, as a client or as a server with its own protocol.
from: Connections
hidden: openDatagrams, receiveDatagram, sendDatagram
guide: Servers with their own protocol
---

Most programs do not need this page: use `fetch` for [requests](/docs/libraries/client), `serveHttp` for a [web server](/docs/libraries/http), and the modules for databases and mail. These operations are for everything else, such as a device that speaks its own protocol. A protocol is the agreement who sends what and when.

A connection is a number, its id. Each program here is server and client at the same time, so that you can try it alone. In real life these are two programs.

## Connect and listen

### openListener
Wait for connections on a port, as a server with its own protocol.
Words: tcp server, bind, listen, socket, port, unix socket

`"127.0.0.1"` lets only this computer connect, `"::"` everybody, with IPv6 and IPv4. The port 0 takes a free one. For a local socket write `openListener("unix:/run/app.sock", 0)`.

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

```edges
uses net
> openListener("127.0.0.1", 0).isOk()
= true
> let _first = openListener("127.0.0.1", 8097)?
  openListener("127.0.0.1", 8097)
# A port has one owner.
= Err("cannot listen on 127.0.0.1:8097: another program uses this port")
> openListener("127.0.0.1", -1)
= Err("expected a port from 0 to 65535, found -1")
> openListener("127.0.0.1", 65536)
= Err("expected a port from 0 to 65535, found 65536")
> openListener("localhost", 0)
# It takes numbers and no name.
= Err("expected an address such as 127.0.0.1, 0.0.0.0, ::1 or ::, unix:/path or inherit:3, found \"localhost\"")
> openListener("::1", 0).isOk()
= true
> openListener("unix:app.sock", 0).isOk()
= true
> openListener("unix:no/such/folder/app.sock", 0)
= Err("cannot listen on unix:no/such/folder/app.sock: no such file or folder")
> openListener("unix:app.sock", 8080)
= Err("a local socket has no port, expected 0, found 8080")
> openListener(8080)
x E205  wrong arguments to openListener: got (Int), write openListener(host: Text, port: Int) -> Result<Int> uses net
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

```edges
uses net, connect
let door = openListener("127.0.0.1", 0)?
> listenerPort(door) == listenerPort(door)
= true
> listenerPort(openListener("unix:app.sock", 0)?)
# A local socket has no port.
= 0
> listenerPort(0)
= 0
> closeConnection(door)
  listenerPort(door)
= 0
> listenerPort(openListener("127.0.0.1", 0))
# The `?` behind `openListener` gives the number.
x E205  wrong arguments to listenerPort: got (Result<Int>), write listenerPort(id: Int) -> Int uses net, a ? behind the call passes its failure on, getOr(value) replaces it and match handles it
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

```edges
use client
uses net, connect, files, clock, random
let door = openListener("127.0.0.1", 0)?
> acceptConnection(door)
# Nobody is there, and it does not wait.
= Ok(None)
> let _guest = openConnection(numericAddress("127.0.0.1", listenerPort(door)), false, "", 1000)?
  waitConnections([door], [], 1000)
  [acceptConnection(door)?.isSome(), acceptConnection(door)?.isSome()]
# Each guest comes in once.
= [true,false]
> acceptConnection(0)
= Err("listener is not open")
> closeConnection(door)
  acceptConnection(door)
= Err("listener is not open")
> let guest = openConnection(numericAddress("127.0.0.1", listenerPort(door)), false, "", 1000)?
  acceptConnection(guest)
# This is a connection and no listener.
= Err("this connection is no listener")
```

### openConnection
Connect to an address in numbers.
Words: connect, tcp, udp, socket, client, datagram

`numericAddress` makes the address. For a server with a name, use `dial` from the module `client`, which also looks up the name. The second value is `false` for TCP and `true` for single packets, for which the module `udp` has [easier functions](/docs/libraries/udp). The third one is a name for `keepConnection`, or empty.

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

```edges
use client
uses net, connect
> openConnection(numericAddress("127.0.0.1", 1), false, "", 1000)
= Err("connection refused")
> openConnection(numericAddress("127.0.0.1", 1), true, "", 1000).isOk()
# UDP does not ask whether somebody is there.
= true
> openConnection(numericAddress("localhost", 80), false, "", 1000)
# A name gives no address. `dial` looks it up.
= Err("expected an address from numericAddress or addresses")
> openConnection("127.0.0.1:80", false, "", 1000)
# The address comes from `numericAddress`.
= Err("expected an address from numericAddress or addresses")
> openConnection(bytes(0), false, "", 1000)
= Err("expected an address from numericAddress or addresses")
> openConnection(numericAddress("127.0.0.1", 1), false, "", -1)
= Err("expected a time limit of 0 to 3600000 ms, found -1")
> openConnection(numericAddress("127.0.0.1", 1), false, "a".repeat(113), 1000)
= Err("expected a name of at most 112 bytes, found 113")
> openConnection("127.0.0.1", 80)
x E205  wrong arguments to openConnection: got (Text, Int), write openConnection(address: Bytes, datagram: Bool, name: Text, timeoutMillis: Int) -> Result<Int> uses connect
```

### numericAddress
Turn an address in numbers, such as 127.0.0.1, into the form that `openConnection` takes.
Words: ip address, inet_pton, parse ip, ipv4, ipv6, valid ip

A name gives empty bytes. So it also tells whether a text is an address in numbers.

```duoryn
fn main() uses console { for host in ["192.168.0.10", "::1", "shop.example", "300.1.1.1"] { print(host + ": " + if numericAddress(host, 80).len > 0 { "yes" } else { "no" }) } }
```

```output
192.168.0.10: yes
::1: yes
shop.example: no
300.1.1.1: no
```

```edges
> numericAddress("127.0.0.1", 80).len
= 16
> numericAddress("::", 80).len
= 28
> numericAddress("", 80).len
= 0
> numericAddress("localhost", 80).len
= 0
> numericAddress("127.1", 80).len
= 0
> numericAddress("127.0.0.01", 80).len
# A zero in front is not allowed, since some programs read it as octal.
= 0
> numericAddress("127.0.0.256", 80).len
= 0
> numericAddress(" 127.0.0.1", 80).len
= 0
> numericAddress("[::1]", 80).len
# Without the brackets.
= 0
> numericAddress("1::2::3", 80).len
= 0
```

### addressText
Turn such an address back into text, without the port.
Words: inet_ntop, ip to text, show address, remote ip

It gives the shortest form, so two ways to write one IPv6 address become the same text. The other way round, `numericAddress` reads a text.

```duoryn
fn main() uses console { print(addressText(numericAddress("2001:0db8:0:0:0:0:0:7", 443))) }
```

```output
2001:db8::7
```

```edges
> addressText(numericAddress("127.0.0.1", 80))
= "127.0.0.1"
> addressText(numericAddress("::", 80))
= "::"
> addressText(numericAddress("::ffff:127.0.0.1", 80))
= "127.0.0.1"
> addressText(bytes(0))
= ""
> addressText("127.0.0.1")
# It takes the bytes of an address and no text.
= ""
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

```edges
use client
uses net, connect
let door = openListener("127.0.0.1", 0)?
let guest = openConnection(numericAddress("127.0.0.1", listenerPort(door)), false, "", 1000)?
> closeConnection(guest)
= true
> closeConnection(guest)
  closeConnection(guest)
# The second time there is nothing to close.
= false
> closeConnection(0)
= false
> closeConnection(-1)
= false
> closeConnection(guest)
  sendData(guest, "tea", 1000)
= Err("connection is not open")
> let port = listenerPort(door)
  closeConnection(door)
  openConnection(numericAddress("127.0.0.1", port), false, "", 1000)
# Without its listener nobody can come any more.
= Err("connection refused")
> closeConnection(guest)
  let next = openConnection(numericAddress("127.0.0.1", listenerPort(door)), false, "", 1000)?
  next == guest
# Forget the old number.
= false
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

```edges
use client
uses net, connect, clock
let door = openListener("127.0.0.1", 0)?
let guest = openConnection(numericAddress("127.0.0.1", listenerPort(door)), false, "", 1000)?
> sendData(guest, "tea", 1000)
# `Ok` does not mean that somebody has read it.
= Ok(true)
> sendData(guest, "", 1000)
= Ok(true)
> sendData(guest, bytes(50000000), 100)
# Nobody reads on the other side, so the system takes only a part.
= Err("timed out")
> sendData(guest, "tea", 0)
= Err("expected a time limit of 1 to 3600000 ms, found 0")
> sendData(guest, "tea", -1)
= Err("expected a time limit of 1 to 3600000 ms, found -1")
> sendData(0, "tea", 1000)
= Err("connection is not open")
> closeConnection(guest)
  sendData(guest, "tea", 1000)
= Err("connection is not open")
> closeConnection(acceptConnection(door)?.getOr(guest))
  sendData(guest, "tea", 1000)?
  sleepMillis(50)
  sendData(guest, "tea", 1000)
# The other side is gone. The first try still works, and only the second one fails.
= Err("connection lost")
> sendData(guest, 5, 1000)
x E205  wrong arguments to sendData: got (Int, Int, Int), write sendData(id: Int, data: Bytes, timeoutMillis: Int) -> Result<Bool> uses connect
```

### askConnection
Send a request and get the first bytes of the answer in one call.
Words: request, response, round trip, ask, protocol, tcp, ping

It does what `sendData` and `receiveData` do together, and it also sees an answer that comes before everything has gone out. The rest is not sent then, so use it for small messages. Without an answer the other side has closed, and the result is empty.

```duoryn
fn main() uses net, connect, console {
    let door = openListener("127.0.0.1", 0)?
    let guest = openConnection(numericAddress("127.0.0.1", listenerPort(door)), false, "", 1000)?
    waitConnections([door], [], 1000)
    let host = acceptConnection(door)?.getOr(0)
    // The answer is here already, before the question.
    sendData(host, "+OK\n", 1000)?
    print(askConnection(guest, "PING\n".asBytes(), 100, 1000)?.asText().trim())
}
```

```output
+OK
```

```edges
uses net, connect, clock
let door = openListener("127.0.0.1", 0)?
let guest = openConnection(numericAddress("127.0.0.1", listenerPort(door)), false, "", 1000)?
> askConnection(guest, "PING".asBytes(), 100, 50)?.asText()
# Nobody answers here. The time counts for sending and waiting together.
! timed out
> askConnection(guest, "PING".asBytes(), 0, 50)?.asText()
! expected a size of 1 to 16777216 bytes, found 0
> askConnection(12345, "PING".asBytes(), 100, 50)?.asText()
! connection is not open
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

```edges
use client
uses net, connect
let door = openListener("127.0.0.1", 0)?
let guest = openConnection(numericAddress("127.0.0.1", listenerPort(door)), false, "", 1000)?
> let host = acceptConnection(door)?.getOr(guest)
  sendData(host, "green tea", 1000)?
  receiveData(guest, 5, 1000)?.asText()
# At most 5 bytes, the rest comes with the next call.
= "green"
> let host = acceptConnection(door)?.getOr(guest)
  sendData(host, "tea", 1000)?
  closeConnection(host)
  [receiveData(guest, 100, 1000)?.asText(), receiveData(guest, 100, 1000)?.asText(), receiveData(guest, 100, 1000)?.asText()]
# What was sent before the end still arrives. After it, every call gives empty bytes.
= ["tea","",""]
> receiveData(guest, 100, 50)?.len
# Nothing has come.
! timed out
> receiveData(guest, 100, 0)?.len
# 0 takes only what is there already.
! timed out
> receiveData(guest, 0, 1000)?.len
! expected a size of 1 to 16777216 bytes, found 0
> receiveData(guest, -1, 1000)?.len
! expected a size of 1 to 16777216 bytes, found -1
> receiveData(0, 100, 1000)?.len
! connection is not open
> closeConnection(guest)
  receiveData(guest, 100, 1000)?.len
! connection is not open
> receiveData(door, 100, 1000)?.len
# A listener has no bytes. Use `acceptConnection`.
! timed out
> let host = acceptConnection(door)?.getOr(guest)
  sendData(host, "ä", 1000)?
  tryText(receiveData(guest, 1, 1000)?)
# A letter can be cut in two. Collect all pieces first.
= Err("invalid UTF-8 at byte 0")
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

```edges
use client
uses net, connect
let door = openListener("127.0.0.1", 0)?
let guest = openConnection(numericAddress("127.0.0.1", listenerPort(door)), false, "", 1000)?
> waitConnections([], [], 50)
# It only waits 50 milliseconds.
= []
> waitConnections([guest], [], 50)
# Nothing has come for the guest.
= []
> waitConnections([], [guest], 50) == [guest]
# The guest could send.
= true
> waitConnections([guest], [guest], 50) == [guest]
= true
> waitConnections([door], [], 0) == [door]
# 0 only looks. Nobody is there.
= false
> waitConnections([0], [], 50)
# What is not open counts as ready, and `receiveData` then tells the reason.
= [0]
> closeConnection(guest)
  waitConnections([guest], [], 50) == [guest]
= true
> closeConnection(acceptConnection(door)?.getOr(guest))
  waitConnections([guest], [], 1000) == [guest]
# The end is something to receive as well.
= true
> waitConnections([door], [], -1) == [door]
# A negative time does not wait. With `poll` in C it waits for ever.
= false
> waitConnections(door, [], 50)
# Both are lists, here `[door]`.
x E206  an empty list needs its type here, such as emptyList<Int>()
```

### watchConnection, watchedConnections
Look after thousands of connections in one process.
Words: epoll, event loop, kqueue, reactor, c10k, non-blocking

`waitConnections` looks at its whole list every time. Here you say only once for each connection what you want to hear about: `true` for something to receive, then `true` for room to send. `watchedConnections` gives up to 128 connections that can go on. It costs as much for ten thousand quiet ones as for one.

```duoryn
use client

fn main() uses net, connect, console {
    let door = openListener("127.0.0.1", 0)?
    let guest = openConnection(numericAddress("127.0.0.1", listenerPort(door)), false, "", 1000)?
    print(watchConnection(door, true, false))
    print(watchConnection(guest, true, false))
    print(watchedConnections(1000) == [door])
}
```

```output
true
true
true
```

With twice `false` you hear nothing more about a connection. On an encrypted one, contents can be in memory already, where this function does not see them, so call `receiveData` until it says `timed out`.

```edges
use client
uses net, connect
let door = openListener("127.0.0.1", 0)?
let guest = openConnection(numericAddress("127.0.0.1", listenerPort(door)), false, "", 1000)?
> watchedConnections(0)
# Nobody has said anything yet.
= []
> watchConnection(guest, false, true) && watchedConnections(1000) == [guest]
# The guest could send.
= true
> watchConnection(guest, false, true) && watchConnection(guest, false, false) && watchedConnections(50).len == 0
= true
> watchConnection(0, true, false)
= false
> watchConnection(guest, true)
x E205  wrong arguments to watchConnection: got (Int, Bool), write watchConnection(id: Int, receiving: Bool, sending: Bool) -> Bool uses connect
> watchedConnections("50")
x E205  wrong arguments to watchedConnections: got (Text), write watchedConnections(timeoutMillis: Int) -> List<Int> uses connect, parseInt(text) reads a number
```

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

```edges
use client
uses net, connect
let door = openListener("127.0.0.1", 0)?
let guest = openConnection(numericAddress("127.0.0.1", listenerPort(door)), false, "", 1000)?
> sendSome(guest, "tea", 0)
= Ok(3)
> sendSome(guest, "tea", 1)
# The position from the start of the data, not the number of bytes sent.
= Ok(3)
> sendSome(guest, "tea", 3)
# Nothing is left.
= Ok(3)
> sendSome(guest, "tea", 4)
= Err("expected a position from 0 to 3, found 4")
> sendSome(guest, "tea", -1)
= Err("expected a position from 0 to 3, found -1")
> sendSome(guest, "", 0)
= Ok(0)
> sendSome(guest, bytes(50000000), 0)? < 50000000
# It takes only a part and does not wait.
= true
> sendSome(0, "tea", 0)
= Err("connection is not open")
> closeConnection(guest)
  sendSome(guest, "tea", 0)
= Err("connection is not open")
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

```edges
use client
uses net, connect
let door = openListener("127.0.0.1", 0)?
let first = openConnection(numericAddress("127.0.0.1", listenerPort(door)), false, "printer", 1000)?
let plain = openConnection(numericAddress("127.0.0.1", listenerPort(door)), false, "", 1000)?
> keepConnection(first)
= true
> keepConnection(first)
  keepConnection(first)
# The number is not valid any more.
= false
> keepConnection(first)
  sendData(first, "tea", 1000)
= Err("connection is not open")
> keepConnection(first)
  keptConnection("printer", 4, 1000)? == first
= false
> keepConnection(plain)
# A connection without a name cannot be kept.
= false
> keepConnection(0)
= false
> keptConnection("printer", 4, 1000)
# None is there, so open a new one.
= Ok(0)
> keepConnection(first)
  keptConnection("Printer", 4, 1000)
= Ok(0)
> waitConnections([first], [], 0)
  keptConnection("printer", 1, 50)
# One is open already, and nobody has given it back in time.
= Err("no free connection")
> keptConnection("printer", 0, 50)
= Err("expected a limit of at least 1 connection, found 0")
> keptConnection("", 4, 50)
= Err("expected a name of 1 to 112 bytes, found 0")
```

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

```edges
use client
uses net, connect
let door = openListener("127.0.0.1", 0)?
let id = openConnection(numericAddress("127.0.0.1", listenerPort(door)), false, "printer", 1000)?
> connectionMark(id, 255)
= 0
> connectionMark(id, 256)
# There is no such place. The last one is 255.
= 0
> connectionMark(id, -1)
= 0
> markConnection(id, 256, 1)
= false
> markConnection(id, 0, -5)
  connectionMark(id, 0)
= -5
> markConnection(id, 0, 1)
  keepConnection(id)
  connectionMark(keptConnection("printer", 4, 1000)?, 0)
# The next user finds the number.
= 1
> markConnection(0, 0, 1)
= false
> connectionMark(0, 0)
# The same as a place that nobody has used.
= 0
> closeConnection(id)
  connectionMark(id, 0)
= 0
> markConnection(id, 0, "login")
x E205  wrong arguments to markConnection: got (Int, Int, Text), write markConnection(id: Int, place: Int, number: Int) -> Bool uses connect, parseInt(text) reads a number
```
