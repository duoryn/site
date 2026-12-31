---
title: Certificates of your own
group: Security
summary: Make certificates for tests and for your own network, and the request that a public authority signs.
module: certificates
guide: Certificates of your own
---

A certificate is a file that proves the name of a server. With it goes a private key, which only the server knows. For a website that everybody visits, a public authority has to sign the certificate. For a test, or between services of your own, your program can make everything itself.

| You want | Use |
| --- | --- |
| A quick test with https on your own computer | `selfSignedCertificate` |
| Several services that trust each other | `newAuthority` once, then `signedCertificate` for each service |
| A certificate that browsers accept | `newPrivateKey` and `certificateRequest`, then a public authority signs |

## Make a certificate

### selfSignedCertificate
Make a certificate that signs itself, for a test.
Words: self-signed, openssl req, localhost, test certificate, dev https, x509

The names are those with which clients call the server, also as numbers such as `"127.0.0.1"`. The last value is how many days it holds. The result has two texts for two files: `chain` with the certificate and `key` with the private key. [`useCertificate`](/docs/libraries/https) takes both files.

```duoryn
use certificates

fn main() uses random, clock, files, console {
    let made = selfSignedCertificate(["localhost", "127.0.0.1"], 30)?
    writeFile("test.pem", made.chain)?
    writeFile("test.key", made.key)?
    print(made.chain.lines()[0])
    print(made.key.lines()[0])
}
```

```output
-----BEGIN CERTIFICATE-----
-----BEGIN PRIVATE KEY-----
```

A client accepts it only when it names the file itself, as in `FetchRequest { url: "https://localhost:8443/", roots: "test.pem" }`. Browsers show a warning.

```edges
uses random, clock
> selfSignedCertificate(["localhost"], 30).isOk()
= true
> selfSignedCertificate(["*.shop.internal"], 30).isOk()
# The star stands for one more part in front.
= true
> selfSignedCertificate([], 30).isOk()
= false
> selfSignedCertificate(["localhost"], 0).isOk()
= false
> selfSignedCertificate(["not a name"], 30).isOk()
= false
> selfSignedCertificate("localhost", 30)
x E206  wrong arguments to selfSignedCertificate: got (Text, Int), it is declared as fn selfSignedCertificate(names: List<Text>, days: Int) -> Result<NewCertificate>
```

### newAuthority, signedCertificate
Make an authority of your own, and let it sign the certificates of your services.
Words: ca, certificate authority, root certificate, internal tls, mtls, sign

Every client gets the certificate of the authority once. Afterwards it accepts each service with a certificate from there, also those that you add later.

```duoryn
use certificates

fn main() uses random, clock, console {
    let authority = newAuthority("Shop internal", 3650)?
    let database = signedCertificate(authority, ["db.shop.internal", "10.0.0.5"], 90)?
    let mail = signedCertificate(authority, ["mail.shop.internal"], 90)?
    print(database.key != mail.key)
    print(authority.chain.contains("BEGIN CERTIFICATE"))
}
```

```output
true
true
```

Keep the key of the authority on a computer that is no server. With it anybody makes certificates that your clients accept.

```edges
uses random, clock
let authority = newAuthority("Shop internal", 3650)?
> signedCertificate(authority, ["db.internal"], 90).isOk()
= true
> signedCertificate(authority, ["10.0.0.5", "::1"], 90).isOk()
= true
> newAuthority("", 3650).isOk()
= false
> newAuthority("Shop internal", -1).isOk()
= false
> signedCertificate(authority, [], 90).isOk()
= false
> signedCertificate(NewCertificate { chain: "", key: "" }, ["db.internal"], 90).isOk()
= false
```

## Let a public authority sign

### newPrivateKey
Make a private key as the text of a PEM file.
Words: generate key, ec key, p-256, prime256v1, openssl genpkey

The key is for P-256, which every browser and server knows. Write it to a file at once: whoever loses it needs a new certificate, and whoever reads it can pretend to be your server.

```duoryn
use certificates

fn main() uses random, files, console {
    let key = newPrivateKey()?
    writeFile("shop.key", key)?
    print(key.lines()[0])
}
```

```output
-----BEGIN PRIVATE KEY-----
```

```edges
uses random
> newPrivateKey()?.contains("PRIVATE KEY")
= true
> newPrivateKey()? == newPrivateKey()?
# Each call makes another one.
= false
```

### certificateRequest, pemText
Make the request that an authority signs, and write bytes in the PEM format.
Words: csr, certificate signing request, pkcs10, acme, let's encrypt, pem, base64

The request holds the names and the public key, never the private one. The protocol ACME, with which Let's Encrypt works, takes it as `base64Url(request)`. Other authorities want a text, which `pemText` makes.

```duoryn
use certificates

fn main() uses random, console {
    let key = newPrivateKey()?
    let request = certificateRequest(["www.example.com", "example.com"], key)?
    print(pemText("CERTIFICATE REQUEST", request).lines()[0])
}
```

```output
-----BEGIN CERTIFICATE REQUEST-----
```

```edges
uses random
let key = newPrivateKey()?
> certificateRequest(["www.example.com"], key).isOk()
= true
> certificateRequest([], key).isOk()
= false
> certificateRequest(["www.example.com"], "no key").isOk()
x E501  nothing uses key, delete this line, or call it _key when only the work matters
> pemText("NOTE", "tea")
= "-----BEGIN NOTE-----\ndGVh\n-----END NOTE-----\n"
> pemText("NOTE", "")
= "-----BEGIN NOTE-----\n-----END NOTE-----\n"
```
