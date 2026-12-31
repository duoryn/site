---
title: Encryption for a server
group: Web and network
summary: Let your own server answer https and wss addresses with a certificate.
module: https, http2
hidden: httpsAnswer
guide: A server with https; HTTP/2
---

With `https` nobody between the browser and your server can read or change anything. The server needs a certificate for that, a file that proves its name, and the private key that belongs to it. One call in `main` turns it on, and the rest of an [HTTP server](/docs/libraries/http) stays as it is.

If a proxy in front of your server already does `https`, you do not need this module.

## Turn it on

### useCertificate
Give the server its certificate and its private key.
Words: tls, ssl, certificate, pem, private key, letsencrypt, secure, wss, 443

Call it after `listen` and before `serveHttp`. The first file has the certificates, the second one the key, both in the PEM format, which is text with lines such as `-----BEGIN CERTIFICATE-----`.

To try it on your own computer, make a certificate for `localhost`:

```text
$ openssl req -x509 -newkey ec -pkeyopt ec_paramgen_curve:prime256v1 -nodes -days 30 -subj /CN=localhost -addext subjectAltName=DNS:localhost -out cert.pem -keyout key.pem
```

```duoryn check
use http
use https

fn handle(_req: Request) -> Response { return Response { body: "Safe and sound\n" } }

fn main() uses net, files, clock, random {
    listen(8080)?
    useCertificate("cert.pem", "key.pem")?
    serveHttp(handle, 4)
}
```

```text
$ curl --cacert cert.pem https://localhost:8080
Safe and sound
$ curl http://localhost:8080
This port speaks HTTPS, not plain HTTP
```

A browser warns about this certificate, because you have signed it yourself. For a public site, a certificate authority signs one for your name. Then use `listenOn("0.0.0.0", 443)` and its two files, usually called `fullchain.pem` and `privkey.pem`. New files take effect without a restart.

A missing file, or a key that belongs to another certificate, is an error before the server answers anybody:

```duoryn
use https

fn main() uses net, files, clock, random, console {
    match useCertificate("cert.pem", "key.pem") {
        Ok(_) { print("ready") }
        Err(reason) { print(reason) }
    }
}
```

```output
cannot read the certificate: no such file or folder: cert.pem
```

One port speaks either `http` or `https`. To send people from the old address to the new one, run this small server beside the first one:

```duoryn check
use http

fn handle(_req: Request) -> Response uses net {
    responseHeader("Location", "https://shop.example" + requestTarget())
    return Response { status: 308 }
}

fn main() uses net {
    listenOn("0.0.0.0", 8080)?
    serveHttp(handle, 2)
}
```

```text
$ curl -s -i "http://localhost:8080/tea?size=2" | grep Location
Location: https://shop.example/tea?size=2
```

A real one listens on port 80, where browsers look for `http` addresses.

```edges
uses files, clock, random, net
> useCertificate("cert.pem", "key.pem")
= Err("cannot read the certificate: no such file or folder: cert.pem")
> writeFile("cert.pem", "")?
  useCertificate("cert.pem", "key.pem")
= Err("no certificate in the file cert.pem, expected one that starts with -----BEGIN CERTIFICATE-----")
> writeFile("cert.pem", "-----BEGIN PRIVATE KEY-----\nAAAA\n-----END PRIVATE KEY-----\n")?
  useCertificate("cert.pem", "key.pem")
# The certificate stands first, the key second.
= Err("no certificate in the file cert.pem, expected one that starts with -----BEGIN CERTIFICATE-----")
> writeFile("cert.pem", "-----BEGIN CERTIFICATE-----\nAAAA\n-----END CERTIFICATE-----\n")?
  useCertificate("cert.pem", "key.pem")
# The text between the two lines is damaged.
= Err("malformed certificate in the file cert.pem")
> createDir("certs")?
  useCertificate("certs", "key.pem")
= Err("cannot read the certificate: expected a file, found a folder: certs")
> useCertificate("", "")
= Err("cannot read the certificate: invalid file name: ")
> useCertificate("cert.pem")
# The key belongs to it, also when one file holds both. Name it twice then.
x E206  wrong arguments to useCertificate: got (Text), it is declared as fn useCertificate(chain: Text, key: Text) -> Result<Bool>
> useCertificate("cert.pem".asBytes(), "key.pem")
x E206  wrong arguments to useCertificate: got (Bytes, Text), it is declared as fn useCertificate(chain: Text, key: Text) -> Result<Bool>, tryText(data) makes a Text, hexText(data) of the module crypto shows any bytes such as a digest, readText(path) reads a file as a Text
```

## Make pages with many parts load faster

### useHttp2
Let browsers ask for many things at once over one connection.
Words: http2, h2, h2c, multiplexing, streams, alpn, grpc server

One line before `serveHttp` is enough, and the handler stays as it is. The number says how many processes translate between HTTP/2 and your workers. One for four processors is usually right. Clients that do not know HTTP/2 go on with HTTP/1.1 at the same port.

```duoryn check
use http
use http2
use https

fn handle(req: Request) -> Response { return Response { body: "hello from " + req.path } }

fn main() uses net, connect, clock, files, random {
    listen(443)?
    useCertificate("fullchain.pem", "key.pem")?
    useHttp2(2)
    serveHttp(handle, 8)
}
```

Browsers use HTTP/2 only with a certificate. Without one only programs do, for example those with [gRPC](/docs/libraries/grpc).

```edges
uses net, connect, clock
> useHttp2("2")
x E206  wrong arguments to useHttp2: got (Text), it is declared as fn useHttp2(processes: Int), parseInt(text) reads a number
> useHttp2(0)
  1
! expected 1 to 1024 processes for HTTP/2, found 0
```
