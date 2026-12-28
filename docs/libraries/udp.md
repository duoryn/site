---
title: UDP packets
group: Web and network
summary: Send and receive single packets, for name servers, clocks, measurements and games.
module: udp
guide: UDP packets
---

With UDP every packet travels alone. It arrives whole or not at all, sometimes twice, and a later one can overtake it. Nobody tells the sender. That is fine for a question that you can ask again, or for a position in a game that the next packet replaces. For everything that must arrive, take [connections](/docs/functions/connections) or [requests](/docs/libraries/client).

Anybody can write a false sender on a packet. So never answer a stranger with much more than what came in, or others use your server to flood somebody.

## Send and receive

### openUdp
Take packets at an address and a port of this machine.
Words: udp server, udp socket, bind, datagram, listen

`"127.0.0.1"` takes packets of this computer only, `"::"` those of everybody, with IPv6 and IPv4. The port 0 takes a free one, and `listenerPort` tells which. `closeConnection` closes it again.

```duoryn
use udp

fn main() uses net, connect, console {
    let server = openUdp("127.0.0.1", 0)?
    let client = openUdp("127.0.0.1", 0)?
    sendPacket(client, numericAddress("127.0.0.1", listenerPort(server)), "ping")?
    match nextPacket(server, 1000)? {
        Some(packet) { print(packet.data.asText()) }
        None { print("nothing came") }
    }
}
```

```output
ping
```

```edges
uses net
> openUdp("127.0.0.1", 0).isOk()
= true
> let _first = openUdp("127.0.0.1", 8098)?
  openUdp("127.0.0.1", 8098)
# A port has one owner. The same port for TCP is another one.
= Err("cannot listen on 127.0.0.1:8098: another program uses this port")
> openUdp("127.0.0.1", 65536)
= Err("expected a port from 0 to 65535, found 65536")
> openUdp("localhost", 0)
# It takes numbers and no name.
= Err("expected an address such as 127.0.0.1, 0.0.0.0, ::1 or ::, found \"localhost\"")
> openUdp("unix:app.sock", 0)
= Err("expected an address such as 127.0.0.1, 0.0.0.0, ::1 or ::, found \"unix:app.sock\"")
> openUdp(8080)
x E206  wrong arguments to openUdp: got (Int), it is declared as fn openUdp(host: Text, port: Int) -> Result<Int>
```

### nextPacket
Wait for the next packet, or get `None` when the time is over.
Words: receive, recvfrom, udp read, datagram, timeout

`data` holds the bytes and `sender` the address, ready for `sendPacket`. A packet can be empty. The time is in milliseconds, and 0 takes only what is there already.

```duoryn
use udp

fn main() uses net, connect, console {
    let server = openUdp("127.0.0.1", 0)?
    let client = openUdp("127.0.0.1", 0)?
    sendPacket(client, numericAddress("127.0.0.1", listenerPort(server)), "how long am I?")?
    match nextPacket(server, 1000)? {
        Some(question) { if sendPacket(server, question.sender, intText(question.data.len)).isErr() { print("no way back to this sender") } }
        None { print("no question") }
    }
    match nextPacket(client, 1000)? {
        Some(answer) { print(answer.data.asText()) }
        None { print("no answer, ask again") }
    }
}
```

```output
14
```

```edges
use udp
uses net, connect
let door = openUdp("127.0.0.1", 0)?
let here = numericAddress("127.0.0.1", listenerPort(door))
> nextPacket(door, 0)?.isNone()
# Nothing has come.
= true
> sendPacket(door, here, "")?
  nextPacket(door, 1000)?.isSome()
# An empty packet is a packet as well.
= true
> sendPacket(door, here, "one")?
  sendPacket(door, here, "two")?
  nextPacket(door, 1000)?.isSome()
# Each call takes one packet, also when two have come.
= true
> nextPacket(999, 10)?.isSome()
! connection is not open
> nextPacket(door, -1)?.isSome()
! expected a time limit of 0 to 3600000 ms, found -1
> nextPacket(door)?.isSome()
x E206  wrong arguments to nextPacket: got (Int), it is declared as fn nextPacket(id: Int, timeoutMillis: Int) -> Result<Option<Packet>>
```

### sendPacket
Send bytes as one packet to an address.
Words: sendto, udp send, datagram, broadcast

The address is the `sender` of a packet or comes from `numericAddress`. For a server with a name, `addresses` from the module `client` looks it up. A packet holds up to 65,507 bytes, but only about 1,200 surely fit through every network. `Ok` means that the packet has left, not that it has arrived.

```duoryn
use udp

fn main() uses net, connect, console {
    let id = openUdp("127.0.0.1", 0)?
    let nobody = numericAddress("127.0.0.1", 9)
    print(sendPacket(id, nobody, "is anybody there?").isOk())
}
```

```output
true
```

```edges
use udp
uses net, connect
let door = openUdp("127.0.0.1", 0)?
let here = numericAddress("127.0.0.1", listenerPort(door))
> sendPacket(door, here, "tea").isOk()
= true
> sendPacket(door, here, bytes(65507)).isOk()
= true
> sendPacket(door, here, bytes(65508))
# One byte too many.
= Err("a packet has at most 65507 bytes, found 65508")
> sendPacket(door, "127.0.0.1:80", "tea")
# The address comes from `numericAddress`.
= Err("expected the address of a packet or one from numericAddress")
> sendPacket(door, numericAddress("example.org", 80), "tea")
# A name gives no address.
= Err("expected the address of a packet or one from numericAddress")
> sendPacket(door, numericAddress("127.0.0.1", 0), "tea")
# A stranger can write such a sender on a packet, so a server handles this error instead of using `?`.
= Err("no packet can go to port 0")
> sendPacket(999, here, "tea")
= Err("connection is not open")
> sendPacket(door, "tea")
x E206  wrong arguments to sendPacket: got (Int, Bytes), it is declared as fn sendPacket(id: Int, to: Bytes, data: Bytes) -> Result<Bool>
```

### packetPlace
Show who has sent a packet, as a host with its port.
Words: sender, remote address, peer, ip and port, log

`addressText` gives only the address, without the port. Never trust either of them as a proof who somebody is.

```duoryn
use udp

fn main() uses console {
    print(packetPlace(numericAddress("192.0.2.7", 53)))
    print(packetPlace(numericAddress("2001:db8::7", 53)))
}
```

```output
192.0.2.7:53
[2001:db8::7]:53
```

```edges
use udp
> packetPlace(numericAddress("127.0.0.1", 0))
= "127.0.0.1:0"
> packetPlace(numericAddress("::ffff:192.0.2.7", 53))
= "192.0.2.7:53"
> packetPlace(numericAddress("2001:0db8:0:0:0:0:0:7", 65535))
# The shortest form is shown.
= "[2001:db8::7]:65535"
> packetPlace(bytes(0))
= ""
> packetPlace("127.0.0.1")
= ""
```
