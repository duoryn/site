---
title: Passwords, tokens and encryption
group: Security
summary: Store passwords safely, make login tokens, encrypt data, and sign it.
module: crypto
---

Each function here has one purpose, and most mistakes come from taking the wrong one. Look for your purpose in this table first. A secret or a key is always made with `randomBytes`, never with a name or a word.

| You want to | Use | Not |
| --- | --- | --- |
| Store the password of a user | `passwordHash`, `passwordMatches` | `sha256`, `encryptBytes` |
| Remember a login in a cookie | `base64Url(randomBytes(32)?)` | `uuid` |
| Hand out a token that expires by itself | `signToken`, `tokenPayload` | |
| Accept the login of another provider | `verifyToken` | `tokenPayload` |
| Hide data from others | `encryptBytes`, `decryptBytes` | `base64` |
| See whether a file has changed | `sha256` | `sha1` |
| Check a message with a key that both sides have | `hmacSha256`, `sameSecret` | `sha256`, `==` |
| Sign, so that everybody can check it | `ed25519Sign`, `ed25519Signed` | |

These functions have passed the published test values. Nobody has reviewed them independently yet.

## Passwords

### passwordHash
Make a text that you store instead of a password.
Words: hash password, bcrypt, argon2, scrypt, store password, register, sign up, salt

Never store the password itself, and never its `sha256`: that is so quick that an attacker with your data can try billions of passwords. `passwordHash` takes about 65 ms on purpose, and each guess costs an attacker as much. It has a random salt in it, so the same password gives another text each time. Store the whole text.

```duoryn
use crypto

fn main() uses random, console {
    let stored = passwordHash("three green teapots")?
    print(stored.startsWith("$pbkdf2-sha256$i=600000$"))
    print(stored == passwordHash("three green teapots")?)
}
```

```output
true
false
```

### passwordMatches
Check a password at the login against the stored text.
Words: verify password, check password, compare password, login, bcrypt compare

First comes what the person has typed, then the stored text. The other way round, the answer is always `false`. Do not compare two calls of `passwordHash` either, they always differ. When there is no user with this name, pass an empty text. That takes as long as a real check, so a stranger cannot find out which names exist.

```duoryn
use crypto

fn main() uses random, console {
    let stored = passwordHash("three green teapots")?
    print(passwordMatches("three green teapots", stored))
    print(passwordMatches("three red teapots", stored))
    print(passwordMatches("three green teapots", ""))
}
```

```output
true
false
false
```

Count the failed logins for each name and stop after some of them. Otherwise somebody can go on guessing, and keep your server busy with it.

### loginCode
Get the six digits that an authenticator app shows at a moment.
Words: totp, 2fa, two-factor, one-time password, otp, authenticator, mfa

You need it for tests, or to write such an app. To check what a person has typed, use `loginCodeStep`. The time is in seconds, `unixMillis() / 1000`.

```duoryn
use crypto

fn main() {
    let secret = "12345678901234567890"
    print(loginCode(secret, 59))
    print(loginCode(secret, 60))
}
```

```output
287082
359152
```

The secret here is the one from the published examples. Yours is `randomBytes(20)?`, another one for each person.

### loginCodeStep
Check the six digits from an authenticator app as a second step of the login.
Words: totp, verify code, 2fa, two-factor, one-time password, otp, mfa

The result is the number of the half minute that the code belongs to, or `None` for a wrong code. Store this number for the person and pass it as `last` at the next login, and 0 at the first one. So no code works twice. Limit the attempts, since there are only a million codes. A secret below 10 bytes gives `None` for every code.

```duoryn
use crypto

fn main() {
    let secret = "12345678901234567890"
    let typed = "287082"
    match loginCodeStep(secret, typed, 59, 0) {
        Some(step) {
            print("welcome")
            print(loginCodeStep(secret, typed, 59, step).isNone())
        }
        None { print("wrong code") }
    }
}
```

```output
welcome
true
```

### base32
Write a secret in the form that authenticator apps want.
Words: base32 encode, totp secret, qr code, otpauth, authenticator setup

The app reads it from an address, mostly as a QR code. The secret in this example is made up of zeros.

```duoryn
use crypto

fn main() {
    let secret = bytes(20)
    print("otpauth://totp/Shop:ada?secret=" + base32(secret) + "&issuer=Shop")
}
```

```output
otpauth://totp/Shop:ada?secret=AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA&issuer=Shop
```

## Tokens

A token is a text that a program shows to prove who it is. The tokens here are JSON web tokens, or JWT: a payload in JSON, and a signature behind it. Everybody can read the payload, but only the owner of the key can make or change one. So never put a secret into it.

### signToken
Make a token that only your own services check.
Words: jwt, json web token, HS256, bearer, session token, login token, create jwt

The payload is a JSON text. `exp` is the time in seconds at which the token ends. Without it, the token never ends. The key is at least 32 random bytes. Every service that checks the tokens needs the same key and can make tokens too.

```duoryn
use crypto

record Login { sub: Text, exp: Int }

fn main() uses random, clock, console {
    let key = randomBytes(32)?
    let inAnHour = unixMillis() / 1000 + 3600
    let token = signToken(toJson(Login { sub: "ada", exp: inAnHour }), key)
    print(token.split(".").len)
}
```

```output
3
```

### tokenPayload
Check a token from `signToken` and get its payload.
Words: verify jwt, decode jwt, HS256, validate token, expired, claims

A changed token, another key and a token whose time is over are an `Err`. The last value is the time in seconds, `unixMillis() / 1000`. The numbers here are fixed, so that you can see what happens later.

```duoryn
use crypto

record Login { sub: Text, exp: Int }

fn main() uses random, console {
    let key = randomBytes(32)?
    let token = signToken(toJson(Login { sub: "ada", exp: 1798761600 }), key)
    let login = fromJson<Login>(tokenPayload(token, key, 1798760000)?)?
    print("hello " + login.sub)
    match tokenPayload(token, key, 1798765200) {
        Ok(payload) { print(payload) }
        Err(reason) { print(reason) }
    }
}
```

```output
hello ada
token has expired 3600 s ago
```

### verifyToken
Check a token that somebody else has signed, such as the login of another provider.
Words: jwt, RS256, ES256, EdDSA, jwks, openid connect, oidc, oauth, sso, id token

`keys` is the document with the public keys of the provider, called JWKS. Load it with `fetch`, keep it, and load it again from time to time. `issuer` and `audience` in the rules are needed: without the audience, a token that was made for another shop would open yours too. This program plays both sides.

```duoryn
use crypto

record Login { iss: Text, aud: Text, sub: Text, exp: Int }

fn main() uses random, console {
    // The provider signs with a secret key and publishes the other half.
    let providerKey = PrivateKey { algorithm: "EdDSA", secret: randomBytes(32)? }
    let login = Login { iss: "https://login.example", aud: "shop", sub: "ada", exp: 1798761600 }
    let token = signTokenWith(toJson(login), providerKey, "key-1")?
    let keys = "{\"keys\":[" + publicJson(providerKey, "key-1")? + "]}"
    // The shop checks the token.
    let rules = TokenRules { issuer: "https://login.example", audience: "shop" }
    print(fromJson<Login>(verifyToken(token, keys, rules, 1798760000)?)?.sub)
    match verifyToken(token, keys, TokenRules { issuer: "https://login.example", audience: "bank" }, 1798760000) {
        Ok(payload) { print(payload) }
        Err(reason) { print(reason) }
    }
}
```

```output
ada
token is for another audience: "shop"
```

### signTokenWith
Make a token with a private key, so that others can check it without your secret.
Words: jwt, RS256, ES256, EdDSA, service account, cloud login, client assertion

Many cloud services want such a token for a login. The last value is the name of the key, or `""` without one.

```duoryn check
use crypto

record Claims { iss: Text, aud: Text, iat: Int, exp: Int }

fn main() uses files, clock, console {
    let key = privateKey(readText("service-key.pem")?)?
    let now = unixMillis() / 1000
    let claims = Claims { iss: "robot@shop.example", aud: "https://cloud.example/token", iat: now, exp: now + 3600 }
    print(signTokenWith(toJson(claims), key, "")?)
}
```

## Encryption

### encryptBytes
Encrypt data, so that nobody without the key can read or change it.
Words: encrypt, cipher, aes, chacha20, poly1305, aead, secret, protect, hide

The key is 32 random bytes. Keep it apart from the data, for example in the environment of the server. Whoever loses the key loses the data. The same data gives other bytes each time. The method is ChaCha20 with Poly1305.

```duoryn
use crypto

fn main() uses random, console {
    let key = randomBytes(32)?
    let safe = encryptBytes(key, "the code of the door is 1234")?
    print(safe.len)
    print(tryText(decryptBytes(key, safe)?)?)
}
```

```output
56
the code of the door is 1234
```

To keep the result in a text, such as a JSON field, use `base64(safe)`. For a key from a password, see `pbkdf2Sha256`.

### decryptBytes
Read data that was encrypted with `encryptBytes`.
Words: decrypt, decipher, open, aes, chacha20, unlock

A wrong key and a single changed byte are errors. So you never work with data that somebody has altered.

```duoryn stops
use crypto

fn main() uses random, console {
    let safe = encryptBytes(randomBytes(32)?, "the code of the door is 1234")?
    let otherKey = randomBytes(32)?
    print(decryptBytes(otherKey, safe)?.len)
}
```

```output
main.duo:6: the key is wrong or the data has changed
```

### hkdfSha256
Make several keys from one strong secret, one for each purpose.
Words: hkdf, derive key, key derivation, kdf, subkey, expand

The text names the purpose. Another purpose gives another key, and nobody can work out one from the other. The secret has to be random already, so this is not for passwords. The salt can be empty, and the last value is the number of bytes.

```duoryn
use crypto

fn main() uses random, console {
    let secret = randomBytes(32)?
    let forCookies = hkdfSha256(secret, "", "cookies", 32)?
    let forFiles = hkdfSha256(secret, "", "files", 32)?
    print(forCookies == forFiles)
    print(forFiles == hkdfSha256(secret, "", "files", 32)?)
}
```

```output
false
true
```

### exchangeKey, sharedSecret
Agree on a key with somebody, even when others are listening.
Words: x25519, diffie-hellman, ecdh, key exchange, curve25519, public key

Each side keeps 32 random bytes and sends the other one its `exchangeKey`. Then `sharedSecret` gives both the same bytes. Pass them through `hkdfSha256` before you use them. You also have to know that the key really comes from the other side, for example through a signature.

```duoryn
use crypto

fn main() uses random, console {
    let ada = randomBytes(32)?
    let bo = randomBytes(32)?
    let fromAda = exchangeKey(ada)?
    let fromBo = exchangeKey(bo)?
    let keyOfAda = hkdfSha256(sharedSecret(ada, fromBo)?, "", "chat", 32)?
    let keyOfBo = hkdfSha256(sharedSecret(bo, fromAda)?, "", "chat", 32)?
    print(sameSecret(keyOfAda, keyOfBo))
}
```

```output
true
```

For a secure connection to a server you need none of this. Use an address with `https://`.

## Digests

A digest is a short value from data of any size. The same data always gives the same digest, and nobody can get the data back from it.

### sha256, sha512
Get a digest of a file or a message, to compare or name it.
Words: hash, checksum, fingerprint, sha2, digest, file hash, integrity

Take `sha256` unless somebody asks for the longer one. Not for passwords, they need `passwordHash`.

```duoryn
use crypto

fn main() {
    print(hexText(sha256("tea")))
    print(sha256("tea") == sha256("Tea"))
    print(sha512("tea").len)
}
```

```output
a9f74d1ec36ebdeb2da3f6e5868090cd2a2d20b3dcca7b62f60304b1d3d9ef42
false
64
```

### hmacSha256, hmacSha512
Get a digest that only somebody with the same key can make.
Words: hmac, mac, sign, webhook signature, message authentication, signed cookie

Use it when both sides have the same key, for example to check that a webhook comes from your payment service. `sha256` alone does not help there, because everybody can work it out. Take `hmacSha256` unless the other side wants the longer one.

```duoryn
use crypto

fn main() uses random, console {
    let key = randomBytes(32)?
    let message = "{\"order\":17,\"paid\":true}"
    let sent = hexText(hmacSha256(key, message))
    print(sameSecret(sent, hexText(hmacSha256(key, message))))
    print(sameSecret(sent, hexText(hmacSha256(key, message.replace("17", "18")))))
    print(hmacSha512(key, message).len)
}
```

```output
true
false
64
```

### sameSecret
Compare two secrets without showing by the time how much was right.
Words: constant time compare, timing attack, equal, memcmp, timingSafeEqual, compare tokens

`==` can stop at the first difference. A stranger who measures many answers could guess a token part by part. Use `sameSecret` for tokens, keys and signatures, and `==` for everything else.

```duoryn
use crypto

fn main() uses random, console {
    let token = base64Url(randomBytes(32)?)
    print(sameSecret(token, token))
    print(sameSecret(token, "a guess"))
}
```

```output
true
false
```

## Signatures

A signature shows that a message comes from the owner of a secret key and that nobody has changed it. Everybody who has the public key can check it, but not make one. The message stays readable. If both sides have the same key anyway, `hmacSha256` is enough.

### ed25519Key, ed25519Sign, ed25519Signed
Sign a message, and check the signature of somebody else.
Words: sign, verify, signature, public key, private key, key pair, eddsa, curve25519

This is the first choice for something new. The secret is 32 random bytes. Keep it, and publish what `ed25519Key` gives.

```duoryn
use crypto

fn main() uses random, console {
    let secret = randomBytes(32)?
    let publicKey = ed25519Key(secret)?
    let seal = ed25519Sign(secret, "version 2 of the shop")?
    print(ed25519Signed(publicKey, "version 2 of the shop", seal))
    print(ed25519Signed(publicKey, "version 3 of the shop", seal))
}
```

```output
true
false
```

### p256Key, p256Sign, p256Signed
Do the same with the curve P-256, for others who demand it.
Words: ecdsa, secp256r1, prime256v1, ES256, sign, verify, elliptic curve

Use it when another system, a device or a rule asks for ECDSA or ES256. Otherwise take Ed25519.

```duoryn
use crypto

fn main() uses random, console {
    let secret = randomBytes(32)?
    let publicKey = p256Key(secret)?
    let seal = p256Sign(secret, "order 17")?
    print(intText(publicKey.len) + " and " + intText(seal.len) + " bytes")
    print(p256Signed(publicKey, "order 17", seal))
}
```

```output
65 and 64 bytes
true
```

### privateKey
Read a private key from a file that a cloud service or `openssl` has written.
Words: pem, pkcs8, load key, rsa, openssl, key file, service account

The file starts with `-----BEGIN PRIVATE KEY-----`. The function takes its text, not its name.

```duoryn check
use crypto

fn main() uses files, console {
    let key = privateKey(readText("service-key.pem")?)?
    print("a key for " + key.algorithm)
}
```

A typical mistake is to pass the name of the file.

```duoryn stops
use crypto

fn main() {
    let key = privateKey("service-key.pem")?
    print(key.algorithm)
}
```

```output
main.duo:4: expected a private key that starts with -----BEGIN PRIVATE KEY-----
```

### signWith
Sign a message with a key of any kind that `privateKey` reads.
Words: sign, rsa, RS256, ES256, EdDSA, pem, signature

Without a file, `ed25519Sign` is shorter. This program makes its key itself, so that it runs without one.

```duoryn
use crypto

fn main() uses random, console {
    let key = PrivateKey { algorithm: "EdDSA", secret: randomBytes(32)? }
    let seal = signWith(key, "order 17")?
    print(ed25519Signed(ed25519Key(key.secret)?, "order 17", seal))
}
```

```output
true
```

### publicJson
Write the public half of a key as JSON, for others who check your tokens.
Words: jwk, jwks, public key, json web key, well-known, publish key

Others load a list of such keys from your server, `{"keys":[...]}`. The secret is not in it. The second value is a name of your choice for the key, which `signTokenWith` puts into the tokens.

```duoryn
use crypto

fn main() uses random, console {
    let key = PrivateKey { algorithm: "EdDSA", secret: randomBytes(32)? }
    let text = publicJson(key, "key-1")?
    print(jsonGet(text, "/kid")? + ", " + jsonGet(text, "/alg")?)
}
```

```output
key-1, EdDSA
```

## Bytes as text

These forms hide nothing. Everybody can turn them back.

### hexText
Write bytes as hexadecimal digits.
Words: hex, hexadecimal, hex encode, bytes to hex, to_hex, %x

```duoryn
use crypto

fn main() {
    print(hexText("tea"))
    print(hexText(bytes(4, 255)))
}
```

```output
746561
ffffffff
```

### base64, fromBase64
Write bytes as a text of letters and digits, and read them back.
Words: base64 encode, base64 decode, atob, btoa, binary to text, data url

Use it to put a picture or other bytes into JSON. `fromBase64` returns `Bytes`, and `tryText` makes a text from them. It also reads the form of `base64Url`.

```duoryn
use crypto

fn main() {
    let text = base64("tea & cake?")
    print(text)
    print(tryText(fromBase64(text)?)?)
    match fromBase64("not base64!") {
        Ok(data) { print(data.len) }
        Err(reason) { print(reason) }
    }
}
```

```output
dGVhICYgY2FrZT8=
tea & cake?
expected base64, found another character at position 3
```

### base64Url, fromBase64Url
Do the same with characters that can stand in an address or a cookie.
Words: url safe base64, token text, random token, session id, base64 url encode

It writes `-` and `_` instead of `+` and `/`, and no `=` at the end. With `randomBytes(32)` it makes a token for a login or an invitation that nobody can guess.

```duoryn
use crypto

fn main() uses random, console {
    print(base64(bytes(4, 255)) + " or " + base64Url(bytes(4, 255)))
    let token = base64Url(randomBytes(32)?)
    print(token.len)
    print(fromBase64Url(token)?.len)
}
```

```output
/////w== or _____w
43
32
```

## Unique names

### uuid, timeUuid
Make a name that no other computer makes a second time.
Words: guid, unique id, random id, primary key, uuid v4, uuid v7, identifier

Names from `timeUuid` start with the time, so new rows stand behind the old ones. That suits the keys of a database, but it also shows when a name was made. Neither is meant as a secret. For a login token use `base64Url(randomBytes(32)?)`.

```duoryn
use crypto

fn main() uses random, clock, console {
    print(uuid().len)
    print(uuid() == uuid())
    let first = timeUuid()
    sleepMillis(2)
    print(first < timeUuid())
}
```

```output
36
false
true
```

## Only for other systems

Use these when an existing file, protocol or service demands them, and never for something new.

### sha1
Get the old digest SHA-1, which is no longer secure.
Words: sha-1, old hash, git, websocket, legacy, checksum

People have made two different files with the same SHA-1. It is here for old protocols such as the start of a WebSocket connection. For everything else use `sha256`.

```duoryn
use crypto

fn main() {
    print(hexText(sha1("tea")))
}
```

```output
75490f32c06a50051804339453d3fe2f0cd5564b
```

### pbkdf2Sha256
Turn a password into a key of 32 bytes, with the salt and the rounds of your choice.
Words: pbkdf2, derive key from password, kdf, iterations, rounds, salt, encrypt with password

To store the passwords of users, take `passwordHash`, which chooses both for you. You need this one to read what another program has made, or to encrypt a file with a password. Use a random salt of 16 bytes and 600,000 rounds then, and store both beside the file.

```duoryn
use crypto

fn main() uses random, console {
    let salt = randomBytes(16)?
    let key = pbkdf2Sha256("three green teapots", salt, 600000)
    let safe = encryptBytes(key, "my diary")?
    let again = pbkdf2Sha256("three green teapots", salt, 600000)
    print(tryText(decryptBytes(again, safe)?)?)
}
```

```output
my diary
```

### rsaSigned
Check an RSA signature when you only have the two numbers of the public key.
Words: rsa, verify, RS256, pkcs1, modulus, exponent, public key

For tokens, `verifyToken` does all of this. This function wants the digest of the message and not the message itself. Ask `rsaStrong` first.

```duoryn check
use crypto

record Key { n: Text, e: Text }

fn main() uses files, console {
    let key = fromJson<Key>(readText("public-key.json")?)?
    let modulus = fromBase64Url(key.n)?
    let hash = sha256(readFile("order.json")?)
    print(rsaStrong(modulus) && rsaSigned(modulus, fromBase64Url(key.e)?, hash, readFile("order.sig")?))
}
```

### rsaStrong
Ask whether an RSA key is long enough, which means 2,048 bits or more.
Words: rsa, key size, key length, 2048, weak key, modulus

It takes the larger number of the public key, the modulus, as bytes. Shorter keys can be broken.

```duoryn
use crypto

fn main() {
    print(rsaStrong(bytes(256, 255)))
    print(rsaStrong(bytes(128, 255)))
}
```

```output
true
false
```
