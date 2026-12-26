---
title: Protection against quantum computers
group: Security
summary: Agree on keys and sign messages in a way that a future quantum computer cannot break either.
module: quantum
---

A large quantum computer could break the usual ways to agree on a key and to sign. Nobody has such a computer today, but somebody can record encrypted messages now and read them later. This module has two published standards against that. Encryption with `encryptBytes` and the digests of `crypto` need no replacement.

| You want | Use |
| --- | --- |
| Agree on a secret key with somebody | `mlkemKey`, `mlkemWrap`, `mlkemOpen` |
| Sign, so that everybody can check it | `mldsaKey`, `mldsaSign`, `mldsaSigned` |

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

### mlkemWrap
Make a new shared secret for the owner of a public key.
Words: encapsulate, encaps, kyber, ml-kem, send key, key exchange, post-quantum

`noise` is 32 new random bytes for each call. Keep `shared` and send `sent`.

```duoryn
use quantum

fn main() uses random, console {
    let publicKey = mlkemKey(randomBytes(64)?)?
    let wrapped = mlkemWrap(publicKey, randomBytes(32)?)?
    print("send " + intText(wrapped.sent.len) + " bytes, keep " + intText(wrapped.shared.len))
}
```

```output
send 1088 bytes, keep 32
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
