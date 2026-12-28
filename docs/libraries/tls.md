---
title: TLS connections
group: Web and network
summary: Encrypt a connection with a protocol of your own, and check who is at the other end.
module: tls
hidden: tlsFailure, tlsOpen, tlsTake, tlsSettled, tlsKeys, tlsFinished, tlsBits, tlsNumber, tlsSized, tlsMessage, tlsHex, tlsExpand, tlsExtensions, certRead, certHost, certListed
guide: Encrypted connections
---

TLS is the encryption behind `https`. You need this page only for a protocol of your own. `fetch`, `sendMail`, `connectSocket` and the modules for databases encrypt by themselves, and a server uses [`useCertificate`](/docs/libraries/https).

## Encrypt a connection

### tlsStart
Encrypt an open connection and check the name of the server.
Words: ssl, encrypt, handshake, certificate, secure socket, tls client

Call it directly after `dial`, before you send anything else. From then on `sendData` and `receiveData` encrypt and decrypt by themselves. The server has to prove its name with a certificate that an authority known to your system has signed. When it cannot, the result is an error, and only `closeConnection` is of use then.

The third value names the protocol inside of the encryption, such as `"http/1.1"`, or is empty. The fourth is a PEM file with your own authorities, or empty for those of the system. The last one is the moment when it has to be done.

```duoryn check
use client
use tls

fn main() uses connect, files, clock, random, console {
    let end = monotonicNanos() + 10 * 1000000000
    let id = dial("example.com", 443, "", end)?
    tlsStart(id, "example.com", "http/1.1", "", end)?
    sendData(id, "HEAD / HTTP/1.1\r\nHost: example.com\r\nConnection: close\r\n\r\n", 5000)?
    print(receiveData(id, 15, 5000)?.asText())
    closeConnection(id)
}
```

```text
HTTP/1.1 200 OK
```

The result is a digest of the certificate, 32 bytes or more. Some protocols want it for their login, and all others ignore it.

```edges
use client
uses net, connect, files, clock, random
let door = openListener("127.0.0.1", 0)?
let end = monotonicNanos() + 200000000
let id = dial("127.0.0.1", listenerPort(door), "", end)?
> tlsStart(id, "shop.example", "", "", end)?.len
# This server takes the connection and never answers.
! timed out
> sendData(acceptConnection(door)?.getOr(id), "220 mail.shop.example ready\r\n", 1000)?
  tlsStart(id, "shop.example", "", "", end)?.len
# This server speaks plain text, as many do on another port.
! TLS: the server answers without TLS
> closeConnection(acceptConnection(door)?.getOr(id))
  tlsStart(id, "shop.example", "", "", end)?.len
! connection lost
> tlsStart(0, "shop.example", "", "", end)?.len
! TLS: connection is not open
> closeConnection(id)
  tlsStart(id, "shop.example", "", "", end)?.len
! TLS: connection is not open
> tlsStart(id, "shop.example", end)?.len
# The protocol and the file with the authorities stay, `""` for none.
x E206  wrong arguments to tlsStart: got (Int, Text, Int), it is declared as fn tlsStart(id: Int, host: Text, protocol: Text, roots: Text, end: Int) -> Result<Bytes>
> tlsStart("shop.example", id, "", "", end)?.len
x E206  wrong arguments to tlsStart: got (Text, Int, Text, Text, Int), it is declared as fn tlsStart(id: Int, host: Text, protocol: Text, roots: Text, end: Int) -> Result<Bytes>, parseInt(text) reads a number
```

### tlsStartUnnamed
Encrypt an open connection without a check of the name.
Words: verify-ca, skip hostname, private certificate, internal, self-signed

The certificate still has to come from an authority that you trust, but it may be for any name. Use this only with a private authority that signs nothing but certificates of this one server. With the authorities of the system, everybody who owns any certificate could stand in for your server.

```duoryn check
use client
use tls

fn main() uses connect, files, clock, random, console {
    let end = monotonicNanos() + 10 * 1000000000
    let id = dial("10.0.0.7", 7000, "", end)?
    tlsStartUnnamed(id, "10.0.0.7", "", "/etc/shop/authority.pem", end)?
    sendData(id, "stock tea\n", 5000)?
    print(receiveData(id, 1000, 5000)?.asText())
    closeConnection(id)
}
```

```edges
use client
uses net, connect, files, clock, random
let door = openListener("127.0.0.1", 0)?
let end = monotonicNanos() + 200000000
let id = dial("127.0.0.1", listenerPort(door), "", end)?
> tlsStartUnnamed(id, "10.0.0.7", "", "authority.pem", end)?.len
# This server never answers. The file is read only after its certificate has come, so a missing one shows late.
! timed out
> tlsStartUnnamed(0, "10.0.0.7", "", "authority.pem", end)?.len
! TLS: connection is not open
> tlsStartUnnamed(id, "", "", "authority.pem", 0)?.len
# The time is over already.
! timed out
> tlsStartUnnamed(id, "10.0.0.7", "authority.pem", end)?.len
x E206  wrong arguments to tlsStartUnnamed: got (Int, Text, Text, Int), it is declared as fn tlsStartUnnamed(id: Int, host: Text, protocol: Text, roots: Text, end: Int) -> Result<Bytes>
```
