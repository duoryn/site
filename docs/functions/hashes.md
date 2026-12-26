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

```edges
> crc32c("")
= 0
> crc32c("a")
= 3251651376
> crc32c("123456789")
# The usual test value of this checksum, `e3069283` in hex.
= 3808858755
> crc32c("tea") == crc32c("Tea")
= false
> crc32c("tea", 0) == crc32c("tea")
# 0 is the start for the first part.
= true
> crc32c("", 5)
# Nothing more leaves the checksum as it was.
= 5
> crc32c("milk", crc32c("tea")) == crc32c("teamilk")
= true
> crc32c("tea", crc32c("milk")) == crc32c("teamilk")
# The order of the parts counts.
= false
> crc32c("tea", -1)
! expected a CRC-32C of 0 to 4294967295, found -1
> crc32c("tea", 4294967296)
! expected a CRC-32C of 0 to 4294967295, found 4294967296
> crc32c("tea".asBytes()) == crc32c("tea")
= true
> crc32c(5)
x E205  wrong arguments to crc32c: got (Int), write crc32c(data: Bytes) -> Int or crc32c(data: Bytes, before: Int) -> Int, the value is an Int already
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

```edges
use crypto
> hexText(digest(256, ""))
# Nothing at all has a digest as well.
= "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"
> digest(256, "tea").len
= 32
> digest(384, "tea").len
= 48
> digest(512, "tea").len
= 64
> digest(256, "tea") == digest(256, "Tea")
= false
> digest(256, "tea") == digest(256, "tea\n")
# A line end at the end of a file changes everything.
= false
> digest(128, "tea").len
! expected a digest of 256, 384 or 512 bits
> digest("tea")
x E205  wrong arguments to digest: got (Text), write digest(bits: Int, data: Bytes) -> Bytes
> hexText(digest(256, "tea")).slice(0, 8)
# A short form is handy to show, but not safe to compare.
= "a9f74d1e"
> digest(256, "tea").asText()
# The bytes are no text, use `hexText` of `crypto`.
! invalid UTF-8 at byte 0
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

```edges
use crypto
> keyedDigest(256, "key", "tea").len
= 32
> keyedDigest(512, "key", "tea").len
= 64
> keyedDigest(256, "key", "tea") == hmacSha256("key", "tea")
= true
> keyedDigest(256, "key", "tea") == keyedDigest(256, "tea", "key")
# The key stands in front of the message.
= false
> keyedDigest(256, "", "tea").len
# An empty key is no error, but anybody can make this digest.
= 32
> keyedDigest(256, "key", "").len
= 32
> keyedDigest(256, "k".repeat(1000), "tea").len
= 32
> keyedDigest(256, "key", "tea") == keyedDigest(256, "Key", "tea")
= false
> keyedDigest(100, "key", "tea").len
! expected a digest of 256, 384 or 512 bits
> keyedDigest("key", "tea")
x E205  wrong arguments to keyedDigest: got (Text, Text), write keyedDigest(bits: Int, key: Bytes, data: Bytes) -> Bytes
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

```edges
use crypto
> hexText(stretchedKey("password", "salt", 1))
# The known test value for these inputs, but one round protects nothing.
= "120fb6cffcf8b32c43e7225256c4f837a86548c92ccc35480805987cb70be17b"
> stretchedKey("tea", "salt", 1000).len
= 32
> stretchedKey("tea", "salt", 1000) == stretchedKey("tea", "salt", 1000)
= true
> stretchedKey("tea", "salt", 1000) == stretchedKey("tea", "salt", 1001)
# Keep the number of rounds beside the salt, you need the same one again.
= false
> stretchedKey("tea", "salt", 1000) == stretchedKey("tea", "Salt", 1000)
= false
> stretchedKey("", "", 1).len
# Nothing checks that the password is good.
= 32
> stretchedKey("tea", "salt", 0).len
! expected at least one round
> stretchedKey("tea", "salt", -1).len
! expected at least one round
> stretchedKey("tea", 5, 1000)
x E205  wrong arguments to stretchedKey: got (Text, Int, Int), write stretchedKey(password: Bytes, salt: Bytes, rounds: Int) -> Bytes
```
