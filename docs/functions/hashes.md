---
title: Checksums and hashes
group: Security
summary: Short numbers and digests that show whether data has changed.
from: Digests and keys
---

A digest, also called a hash, is a short value that is worked out from data of any size. The same data always gives the same digest, and nobody can get the data back from it. These four operations need no module, but `crypto` has easier names for three of them.

| You want | Use |
| --- | --- |
| Find damage in a file or a message | `crc32c` |
| Compare or name files safely | `sha256` of `crypto`, the same as `digest(256, data)` |
| Show that a message comes from somebody who has the key | `hmacSha256` of `crypto` |
| Store a password | `passwordHash` of `crypto`, none of the functions here |

## Find damage

### crc32c
Work out a small checksum that finds damage by accident.
Words: crc, crc32, checksum, integrity, corruption, parity, castagnoli

It is very fast, but protects against nobody: anybody can make other data with the same checksum. Use a digest when somebody could change the data on purpose.

```duoryn
fn main() {
    let sent = "3 x tea, 10.50"
    let arrived = "3 x tea, 19.50"
    print(crc32c(sent))
    print(crc32c(sent) == crc32c(arrived))
}
```

```output
645557231
false
```

For data that comes in parts, give the checksum of the parts before as the second value.

```duoryn
fn main() {
    let first = crc32c("3 x tea, ")
    print(crc32c("10.50", first) == crc32c("3 x tea, 10.50"))
}
```

```output
true
```

## Digests

### digest
Work out a SHA-2 digest with 256, 384 or 512 bits.
Words: hash, sha256, sha384, sha512, sha2, fingerprint, message digest

Two different texts with the same digest have never been found. The result is `Bytes`, and `hexText` of `crypto` makes it readable. For 256 and 512 bits, `sha256` and `sha512` of `crypto` are shorter to write. Do not store passwords this way: a digest is so quick that an attacker can try billions of them.

```duoryn
use crypto

fn main() {
    print(hexText(digest(256, "tea")))
    print(digest(256, "tea") == sha256("tea"))
    print(digest(384, "tea").len)
}
```

```output
a9f74d1ec36ebdeb2da3f6e5868090cd2a2d20b3dcca7b62f60304b1d3d9ef42
true
48
```

### keyedDigest
Work out a digest that only somebody with the same key can make, called HMAC.
Words: hmac, mac, signature, sign message, webhook, authentication code

The first value is the number of bits, 256, 384 or 512. Compare the result with `sameSecret` of `crypto`, not with `==`, because `==` can show by its time how much of a guess was right.

```duoryn
use crypto

fn main() uses random, console {
    let key = randomBytes(32)?
    let seal = keyedDigest(384, key, "pay 10 to Ada")
    print(seal.len)
    print(sameSecret(seal, keyedDigest(384, key, "pay 10 to Ada")))
    print(sameSecret(seal, keyedDigest(384, key, "pay 99 to Ada")))
}
```

```output
48
true
false
```

### stretchedKey
Turn a password into a key of 32 bytes, slowly on purpose (PBKDF2).
Words: pbkdf2, key derivation, kdf, password to key, rounds, iterations, salt

To store passwords, use `passwordHash` of `crypto`, which chooses the salt and the rounds for you. This one is for a key from a password, for example to encrypt a file. The salt is random, is not secret, and stands beside the encrypted file. The rounds make each guess expensive. 600,000 of them take about 65 ms.

```duoryn
use crypto

fn main() uses random, console {
    let salt = randomBytes(16)?
    let key = stretchedKey("three green teapots", salt, 600000)
    let safe = encryptBytes(key, "my diary")?
    print(tryText(decryptBytes(stretchedKey("three green teapots", salt, 600000), safe)?)?)
}
```

```output
my diary
```
