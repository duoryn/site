---
title: Protection against quantum computers
group: Security
summary: Agree on keys and sign messages in a way that a future quantum computer cannot break either.
module: quantum
---

```duoryn
use crypto
use quantum

fn main() uses random, console {
    // The owner keeps the secret and gives away the public key.
    let secret = randomBytes(64)?
    let wrapped = mlkemWrap(mlkemKey(secret)?, randomBytes(32)?)?
    // Only the owner gets the same shared secret out of what was sent.
    print(sameSecret(mlkemOpen(secret, wrapped.sent)?, wrapped.shared))
}
```

```output
true
```

A large quantum computer could break the usual ways to agree on a key and to sign. Nobody has such a computer today, but somebody can record encrypted messages now and read them later. This module has two published standards against that. Encryption with `encryptBytes` and the digests of `crypto` need no replacement.

| You want | Use |
| --- | --- |
| Agree on a secret key with somebody | `mlkemKey`, `mlkemWrap`, `mlkemOpen` |
| Sign, so that everybody can check it | `mldsaKey`, `mldsaSign`, `mldsaSigned` |
| The same at the highest level | `mlkem1024Key`, `mldsa87Key` and their partners |

Nobody has reviewed these functions independently yet.

## Agree on a key

This is ML-KEM-768 of the standard FIPS 203. One side makes a secret and gives away the public key. The other side wraps a new shared secret with this public key and sends it back. Then both have the same 32 bytes, and whoever has listened does not have them.

### mlkemKey
Make the public key for a secret of 64 random bytes.
Words: kyber, ml-kem, kem, public key, key pair, post-quantum, FIPS 203

Keep the secret and send the public key. Everybody may see the public key, but the other side has to know that it is really yours.

```duoryn
use quantum

fn main() uses random, console {
    let secret = randomBytes(64)?
    let publicKey = mlkemKey(secret)?
    print(publicKey.len)
}
```

```output
1184
```

```edges
uses console
> mlkemKey(bytes(64, 7))?.len
= 1184
> mlkemKey(bytes(64, 7))? == mlkemKey(bytes(64, 7))?
# The same secret always gives the same public key.
= true
> mlkemKey(bytes(32, 7))?.len
# The secret is twice as long as for the other functions.
! a secret for ML-KEM has 64 bytes, found 32
> mlkemKey("")?.len
! a secret for ML-KEM has 64 bytes, found 0
```

### mlkemWrap
Make a new shared secret for the owner of a public key.
Words: encapsulate, encaps, kyber, ml-kem, send key, key exchange, post-quantum

`noise` is 32 new random bytes for each call. Keep `shared` and send `sent`.

```duoryn
use quantum

fn main() uses random, console {
    let publicKey = mlkemKey(randomBytes(64)?)?
    let wrapped = mlkemWrap(publicKey, randomBytes(32)?)?
    print("send", wrapped.sent.len, "bytes, keep", wrapped.shared.len)
}
```

```output
send 1088 bytes, keep 32
```

```edges
uses console
let publicKey = mlkemKey(bytes(64, 7)).getOr("")
let noise = bytes(32, 8)
> mlkemWrap(publicKey, noise)?.shared.len
= 32
> mlkemWrap(publicKey, noise)?.shared == mlkemWrap(publicKey, noise)?.shared
# The same noise gives the same secret, so take new random bytes each time.
= true
> mlkemWrap(publicKey, "short")?.sent.len
! the noise for ML-KEM has 32 bytes, found 5
> mlkemWrap(publicKey, "")?.sent.len
! the noise for ML-KEM has 32 bytes, found 0
> mlkemWrap("", noise)?.sent.len
! a public key of ML-KEM-768 has 1184 bytes, found 0
> mlkemWrap(bytes(64, 7), noise)?.sent.len
# This is the length of a secret and not of a public key.
! a public key of ML-KEM-768 has 1184 bytes, found 64
> mlkemWrap(bytes(1184, 255), noise)?.sent.len
! the public key of ML-KEM is damaged
```

### mlkemOpen
Get the shared secret out of what the other side has sent.
Words: decapsulate, decaps, unwrap, kyber, ml-kem, receive key, post-quantum

Pass the shared bytes through `hkdfSha256` of `crypto` before you encrypt with them.

```duoryn
use crypto
use quantum

fn main() uses random, console {
    // Ada makes a secret and sends the public key to Bo.
    let secret = randomBytes(64)?
    let publicKey = mlkemKey(secret)?
    // Bo wraps a shared secret, encrypts with it and sends both.
    let wrapped = mlkemWrap(publicKey, randomBytes(32)?)?
    let letter = encryptBytes(hkdfSha256(wrapped.shared, "", "letters to Ada", 32)?, "Tea at five?")?
    // Ada opens it and reads the letter.
    let shared = mlkemOpen(secret, wrapped.sent)?
    print(tryText(decryptBytes(hkdfSha256(shared, "", "letters to Ada", 32)?, letter)?)?)
}
```

```output
Tea at five?
```

If something was changed on the way, `mlkemOpen` gives other bytes and no error. You notice it at the first message, which `decryptBytes` then refuses.

This way of agreeing on a key is newer than X25519. Use both and join the results, then an attacker has to break both.

```duoryn
use crypto
use quantum

fn main() uses random, console {
    // The two secrets of Ada, whose public keys Bo has.
    let old = randomBytes(32)?
    let new = randomBytes(64)?
    // Bo sends his own X25519 key and the wrapped secret.
    let his = randomBytes(32)?
    let wrapped = mlkemWrap(mlkemKey(new)?, randomBytes(32)?)?
    let keyOfBo = hkdfSha256(sharedSecret(his, exchangeKey(old)?)? + wrapped.shared, "", "letters", 32)?
    let keyOfAda = hkdfSha256(sharedSecret(old, exchangeKey(his)?)? + mlkemOpen(new, wrapped.sent)?, "", "letters", 32)?
    print(sameSecret(keyOfBo, keyOfAda))
}
```

```output
true
```

```edges
uses console
let secret = bytes(64, 7)
let wrapped = mlkemWrap(mlkemKey(secret)?, bytes(32, 8))?
> mlkemOpen(secret, wrapped.sent)? == wrapped.shared
= true
> mlkemOpen(bytes(64, 9), wrapped.sent)? == wrapped.shared
# Another secret gives other bytes and no error.
= false
> var sent = wrapped.sent
  sent[0] = bitXor(sent[0], 1)
  mlkemOpen(secret, sent)? == wrapped.shared
= false
> mlkemOpen(secret, "")?.len
! a wrapped secret of ML-KEM-768 has 1088 bytes, found 0
> mlkemOpen(secret, wrapped.shared)?.len
# Send `wrapped.sent`, never `wrapped.shared`.
! a wrapped secret of ML-KEM-768 has 1088 bytes, found 32
> mlkemOpen("short", wrapped.sent)?.len
! a secret for ML-KEM has 64 bytes, found 5
```

## Sign

This is ML-DSA-65 of the standard FIPS 204. The owner of the secret signs, and everybody who has the public key can check. A signature has 3,309 bytes, about fifty times as many as one of Ed25519. So use it where a signature has to hold for many years, such as for software updates.

### mldsaKey
Make the public key for a secret of 32 random bytes.
Words: dilithium, ml-dsa, public key, key pair, post-quantum, FIPS 204

```duoryn
use quantum

fn main() uses random, console {
    let secret = randomBytes(32)?
    let publicKey = mldsaKey(secret)?
    print(publicKey.len)
}
```

```output
1952
```

```edges
uses console
> mldsaKey(bytes(32, 7))?.len
= 1952
> mldsaKey(bytes(32, 7))? == mldsaKey(bytes(32, 8))?
= false
> mldsaKey(bytes(64, 7))?.len
! a secret for ML-DSA has 32 bytes, found 64
> mldsaKey("")?.len
! a secret for ML-DSA has 32 bytes, found 0
```

### mldsaSign
Sign a message with the secret.
Words: dilithium, ml-dsa, signature, sign, seal, post-quantum

The message stays readable. A signature shows who has written it, it does not hide anything.

```duoryn
use quantum

fn main() uses random, console {
    let secret = randomBytes(32)?
    let seal = mldsaSign(secret, "version 2 of the shop")?
    print(seal.len)
}
```

```output
3309
```

```edges
uses console
let secret = bytes(32, 7)
> mldsaSign(secret, "")?.len
# The length does not depend on the message.
= 3309
> mldsaSign(secret, "tea")? == mldsaSign(secret, "tea")?
= true
> mldsaSign("", "tea")?.len
! a secret for ML-DSA has 32 bytes, found 0
> mldsaSign(mldsaKey(secret)?, "tea")?.len
# Sign with the secret, not with the public key.
! a secret for ML-DSA has 32 bytes, found 1952
```

### mldsaSigned
Check whether the owner of a public key has signed a message.
Words: verify, check signature, dilithium, ml-dsa, valid, post-quantum

```duoryn
use quantum

fn main() uses random, console {
    let secret = randomBytes(32)?
    let publicKey = mldsaKey(secret)?
    let seal = mldsaSign(secret, "version 2 of the shop")?
    print(mldsaSigned(publicKey, "version 2 of the shop", seal))
    print(mldsaSigned(publicKey, "version 3 of the shop", seal))
}
```

```output
true
false
```

```edges
uses console
let secret = bytes(32, 7)
let publicKey = mldsaKey(secret)?
let seal = mldsaSign(secret, "tea")?
> mldsaSigned(publicKey, "tea", seal)
= true
> mldsaSigned(publicKey, "Tea", seal)
= false
> mldsaSigned(mldsaKey(bytes(32, 8))?, "tea", seal)
= false
> var other = seal
  other[100] = bitXor(other[100], 1)
  mldsaSigned(publicKey, "tea", other)
= false
> mldsaSigned(publicKey, "tea", "")
# A wrong length is `false` and no error.
= false
> mldsaSigned("", "tea", seal)
= false
> mldsaSigned(secret, "tea", seal)
# This is the secret. The check needs the public key.
= false
```

## The highest level

These are the largest forms of the same two standards, ML-KEM-1024 and ML-DSA-87. Some authorities ask for them. Keys, messages and signatures are larger and take more time.

### mlkem1024Key, mlkem1024Wrap, mlkem1024Open
Agree on a secret key at the highest level.
Words: kyber1024, ml-kem-1024, CNSA 2.0, category 5, key exchange

```duoryn
use crypto
use quantum

fn main() uses random, console {
    let secret = randomBytes(64)?
    let publicKey = mlkem1024Key(secret)?
    let wrapped = mlkem1024Wrap(publicKey, randomBytes(32)?)?
    print(publicKey.len, wrapped.sent.len)
    print(sameSecret(mlkem1024Open(secret, wrapped.sent)?, wrapped.shared))
}
```

```output
1568 1568
true
```

```edges
use quantum
> mlkem1024Key(bytes(32, 7))?.len
! a secret for ML-KEM has 64 bytes, found 32
> mlkem1024Wrap(bytes(1184, 7), bytes(32, 7))?.shared.len
# This is the size of a key of mlkemKey.
! a public key of ML-KEM-1024 has 1568 bytes, found 1184
> mlkem1024Open(bytes(64, 7), bytes(1088, 7))?.len
! a wrapped secret of ML-KEM-1024 has 1568 bytes, found 1088
```

### mldsa87Key, mldsa87Sign, mldsa87Signed
Sign a message at the highest level.
Words: dilithium5, ml-dsa-87, CNSA 2.0, category 5, signature

```duoryn
use quantum

fn main() uses random, console {
    let secret = randomBytes(32)?
    let publicKey = mldsa87Key(secret)?
    let message = "Pay 10 to Ada".asBytes()
    let seal = mldsa87Sign(secret, message)?
    print(publicKey.len, seal.len)
    print(mldsa87Signed(publicKey, message, seal), mldsa87Signed(publicKey, "Pay 99 to Ada".asBytes(), seal))
}
```

```output
2592 4627
true false
```

```edges
use quantum
> mldsa87Key(bytes(64, 7))?.len
! a secret for ML-DSA has 32 bytes, found 64
> mldsa87Signed(bytes(10), "tea".asBytes(), bytes(10))
= false
```
