---
title: Passwords, tokens and encryption
group: Security
summary: Store passwords safely, make login tokens, encrypt data, and sign it.
module: crypto
hidden: ed25519Proof
guide: Stored passwords; Signed tokens; Keys and signatures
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

Never store the password itself, and never its `sha256`: that is so quick that an attacker with your data can try billions of passwords. `passwordHash` uses Argon2id. It takes about 80 ms and 19 MiB of memory on purpose, and each guess costs an attacker as much. The text has a random salt in it, so the same password gives another one each time. Store the whole text.

```duoryn
use crypto

fn main() uses random, console {
    let stored = passwordHash("three green teapots")?
    print(stored.startsWith("$argon2id$v=19$m=19456,t=2,p=1$"))
    print(stored == passwordHash("three green teapots")?)
}
```

```output
true
false
```

```edges
uses random
> passwordHash("tea")?.len
= 97
> passwordHash("")?.len
# An empty password works as well, so ask for a length first.
= 97
> passwordHash("tea")? == passwordHash("tea")?
# The random salt makes every text different. Compare with `passwordMatches`.
= false
> passwordMatches("ä 😀", passwordHash("ä 😀")?)
= true
> passwordHash("x".repeat(1000))?.len
# The stored text always has the same length.
= 97
> passwordHash(1234)
x E206  wrong arguments to passwordHash: got (Int), it is declared as fn passwordHash(password: Text) -> Result<Text>, intText(n) makes a Text
```

### passwordMatches
Check a password at the login against the stored text.
Words: verify password, check password, compare password, login, bcrypt compare

First comes what the person has typed, then the stored text. The other way round, the answer is always `false`. Do not compare two calls of `passwordHash` either, they always differ. When there is no user with this name, pass an empty text. That takes as long as a real check, so a stranger cannot find out which names exist. Texts of PBKDF2, from Duoryn up to 0.12.0, take only about as long, so renew them at the next login with `passwordOutdated`.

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

```edges
uses random
> passwordMatches("Tea", passwordHash("tea")?)
= false
> passwordMatches("tea ", passwordHash("tea")?)
# A blank at the end counts.
= false
> passwordMatches(passwordHash("tea")?, "tea")
# First the typed password, then the stored text.
= false
> passwordMatches("", "")
= false
> passwordMatches("tea", "tea")
# A text that is not from `passwordHash` never matches.
= false
> let stored = passwordHash("tea")?
  passwordMatches("tea", stored.slice(0, stored.len - 1))
= false
```

### passwordOutdated
Whether a stored text is older or weaker than what `passwordHash` makes today.
Words: rehash, needs rehash, upgrade hash, migrate passwords, argon2, pbkdf2

Programs with a version before 0.13.0 stored passwords with PBKDF2. `passwordMatches` still takes those texts, and those of other programs with Argon2id. Nobody can turn an old text into a new one without the password. So ask after a successful login, when the password is there, and store a new text.

```duoryn
use crypto

fn main() uses random, console {
    let salt = bytes(16, 7)
    let stored = "$pbkdf2-sha256$i=600000$" + base64(salt).replace("=", "") + "$" + base64(pbkdf2Sha256("tea", salt, 600000)).replace("=", "")
    if passwordMatches("tea", stored) && passwordOutdated(stored) {
        let better = passwordHash("tea")?
        print("store the new text:", better.startsWith("$argon2id$"))
    }
}
```

```output
store the new text: true
```

```edges
uses random
> passwordOutdated(passwordHash("tea")?)
= false
> passwordOutdated("$argon2id$v=19$m=4096,t=3,p=1$c2FsdHNhbHQ$aGFzaGhhc2hoYXNoaGFzaA")
# Less memory than today.
= true
> passwordOutdated("")
= true
> passwordOutdated("tea")
# It only looks at the start of the text. `passwordMatches` checks the password.
= true
```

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

```edges
let secret = "12345678901234567890"
> loginCode(secret, 30) == loginCode(secret, 59)
# A code holds for half a minute.
= true
> loginCode(secret, 1111111109)
# Zeros in front belong to the code, so it is a text.
= "081804"
> loginCode(secret, 1798102800000) == loginCode(secret, 1798102800)
# The time is in seconds, not in milliseconds.
= false
> loginCode("", 59).len
= 6
> loginCode(secret, -60)
# The time counts from 1970, so it is never negative.
! expected a byte from 0 to 255, found -2
> loginCode(secret, "59")
x E206  wrong arguments to loginCode: got (Bytes, Text), it is declared as fn loginCode(secret: Bytes, seconds: Int) -> Text, parseInt(text) reads a number
```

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

```edges
let secret = "12345678901234567890"
> loginCodeStep(secret, "287082", 59, 0)
= Some(1)
> loginCodeStep(secret, "287082", 89, 0)
# The code of the half minute before still counts.
= Some(1)
> loginCodeStep(secret, "287082", 90, 0)
= None
> loginCodeStep(secret, "287082", 59, 1)
# This step has been used already.
= None
> loginCodeStep(secret, "287 082", 59, 0)
# Remove blanks with `replace(" ", "")` first.
= None
> loginCodeStep(secret, "", 59, 0)
= None
> loginCodeStep("short", loginCode("short", 59), 59, 0)
# A secret needs 10 bytes or more.
= None
> loginCodeStep(secret, 287082, 59, 0)
x E206  wrong arguments to loginCodeStep: got (Bytes, Int, Int, Int), it is declared as fn loginCodeStep(secret: Bytes, code: Text, seconds: Int, last: Int) -> Option<Int>, intText(n) makes a Text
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

```edges
> base32("")
= ""
> base32("a")
= "ME"
> base32("hello")
= "NBSWY3DP"
> base32("foobar")
# There are no signs `=` at the end.
= "MZXW6YTBOI"
> base32(bytes(20, 255)).len
= 32
> base32(7)
x E206  wrong arguments to base32: got (Int), it is declared as fn base32(data: Bytes) -> Text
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

```edges
> signToken("{}", "a key")
# The payload stands between the dots, and everybody can read it.
= "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.e30.2Y5R8zT81KBN6ka7MnSwB2-SyI6GE3745_kirBEn4e8"
> signToken("{\"sub\":\"ada\"}", "key 1") == signToken("{\"sub\":\"ada\"}", "key 2")
= false
> tryText(fromBase64Url(signToken("{\"sub\":\"ada\"}", "a key").split(".")[1])?)
# Nobody needs the key for this.
= Ok("{\"sub\":\"ada\"}")
> tokenPayload(signToken("{}", ""), "", 0)
# With an empty key everybody could make such a token.
! the key for the tokens is empty
> tokenPayload(signToken("tea", "a key"), "a key", 0)
# The payload has to be a JSON object.
= Err("invalid JSON at byte 0: expected a value")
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

```edges
let key = bytes(32, 7)
let token = signToken("{\"sub\":\"ada\",\"exp\":1000}", key)
> tokenPayload(token, key, 999)
= Ok("{\"sub\":\"ada\",\"exp\":1000}")
> tokenPayload(token, key, 1000)
# At the time `exp` it has ended.
= Err("token has expired 0 s ago")
> tokenPayload(token, bytes(32, 8), 999)
= Err("signature is wrong")
> tokenPayload(token + "x", key, 999)
= Err("signature is wrong")
> tokenPayload("", key, 999)
= Err("expected a token with three parts between dots, found 1")
> tokenPayload("a.b.c", key, 999)
= Err("expected base64, found the impossible length of 1 characters")
> tokenPayload("Bearer " + token, key, 999)
# Take the word `Bearer` off first.
= Err("signature is wrong")
> tokenPayload(token, "", 999)
= Err("the key for the tokens is empty")
> tokenPayload(token, key, 999000)
# The time is in seconds, not in milliseconds.
= Err("token has expired 998000 s ago")
> tokenPayload(signToken("{\"sub\":\"ada\"}", key), key, 9999999999)
# Without `exp` a token never ends.
= Ok("{\"sub\":\"ada\"}")
> tokenPayload(signToken("{\"nbf\":2000}", key), key, 1000)
= Err("token is not valid yet, only in 1000 s")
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

```edges
uses console
let empty = "{\"keys\":[]}"
let key = PrivateKey { algorithm: "EdDSA", secret: bytes(32, 7) }
let keys = "{\"keys\":[" + publicJson(key, "key-1").getOr("") + "]}"
let rules = TokenRules { issuer: "me", audience: "shop" }
let claims = "{\"iss\":\"me\",\"aud\":\"shop\",\"exp\":1000}"
let token = signTokenWith(claims, key, "key-1").getOr("")
> verifyToken(token, keys, rules, 999)
= Ok("{\"iss\":\"me\",\"aud\":\"shop\",\"exp\":1000}")
> verifyToken(token, keys, rules, 1059)
# `skew` allows 60 seconds for clocks that differ.
= Ok("{\"iss\":\"me\",\"aud\":\"shop\",\"exp\":1000}")
> verifyToken(token, keys, rules, 1060)
= Err("token has expired 60 s ago")
> verifyToken(token, keys, TokenRules { issuer: "you", audience: "shop" }, 999)
= Err("token comes from another issuer: \"me\"")
> verifyToken(token, keys, TokenRules { issuer: "me", audience: "" }, 999)
= Err("name the issuer and the audience of the tokens")
> verifyToken(token, empty, rules, 999)
# Load the keys once more, perhaps the provider has new ones.
= Err("unknown key: \"key-1\"")
> verifyToken(token, "", rules, 999)
= Err("expected a JWKS document with keys")
> verifyToken(signToken(claims, "secret"), keys, rules, 999)
# Tokens from `signToken` need `tokenPayload`.
= Err("expected the algorithm RS256, ES256 or EdDSA, found \"HS256\"")
> verifyToken(signTokenWith("{\"iss\":\"me\",\"aud\":\"shop\"}", key, "key-1")?, keys, rules, 999)
# Here `exp` has to be there.
= Err("missing value at /exp")
> let other = PrivateKey { algorithm: "EdDSA", secret: bytes(32, 8) }
  verifyToken(signTokenWith(claims, other, "key-1")?, keys, rules, 999)
= Err("signature is wrong")
> verifyToken("", keys, rules, 999)
= Err("expected a token with three parts between dots, found 1")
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

```edges
uses console
let key = PrivateKey { algorithm: "EdDSA", secret: bytes(32, 7) }
> signTokenWith("{}", key, "")?.split(".").len
= 3
> tryText(fromBase64Url(signTokenWith("{}", key, "key-1")?.split(".")[0])?)
= Ok("{\"alg\":\"EdDSA\",\"typ\":\"JWT\",\"kid\":\"key-1\"}")
> tryText(fromBase64Url(signTokenWith("{}", key, "")?.split(".")[0])?)
# An empty name is left out.
= Ok("{\"alg\":\"EdDSA\",\"typ\":\"JWT\"}")
> signTokenWith("{}", PrivateKey { algorithm: "EdDSA", secret: "short" }, "")
= Err("a secret for Ed25519 has 32 bytes, found 5")
> signTokenWith("{}", PrivateKey { algorithm: "HS256", secret: bytes(32) }, "")
# A token with a common secret comes from `signToken`.
= Err("expected the algorithm RS256, ES256 or EdDSA, found \"HS256\"")
> signTokenWith("{}", "my key", "")
x E206  wrong arguments to signTokenWith: got (Text, Text, Text), it is declared as fn signTokenWith(payload: Text, key: PrivateKey, kid: Text) -> Result<Text>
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

```edges
uses random
let key = bytes(32, 7)
> encryptBytes(key, "")?.len
# 28 bytes come on top of the data.
= 28
> encryptBytes(key, "tea")? == encryptBytes(key, "tea")?
# The same data gives other bytes each time.
= false
> encryptBytes("my password", "tea")?.len
# Make a key from a password with `pbkdf2Sha256`.
! an encryption key has 32 bytes, found 11
> encryptBytes("", "tea")?.len
! an encryption key has 32 bytes, found 0
> encryptBytes(hexText(key), "tea")?.len
# These are 64 letters. Pass the bytes themselves.
! an encryption key has 32 bytes, found 64
```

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

```edges
uses random
let key = bytes(32, 7)
> tryText(decryptBytes(key, encryptBytes(key, "tea")?)?)
= Ok("tea")
> decryptBytes(key, encryptBytes(key, "")?)?.len
= 0
> decryptBytes(bytes(32, 8), encryptBytes(key, "tea")?)?.len
! the key is wrong or the data has changed
> var safe = encryptBytes(key, "tea")?
  safe[20] = bitXor(safe[20], 1)
  decryptBytes(key, safe)?.len
# One changed bit is enough.
! the key is wrong or the data has changed
> decryptBytes(key, encryptBytes(key, "tea")? + "x")?.len
! the key is wrong or the data has changed
> decryptBytes(key, "")?.len
! expected at least 28 bytes from encryptBytes(), found 0
> decryptBytes("short", encryptBytes(key, "tea")?)?.len
! an encryption key has 32 bytes, found 5
> decryptBytes(key, base64(encryptBytes(key, "tea")?))?.len
# Turn the text back with `fromBase64` first.
! the key is wrong or the data has changed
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

```edges
let secret = bytes(32, 7)
> hkdfSha256(secret, "", "cookies", 32)?.len
= 32
> hkdfSha256(secret, "", "", 32)?.len
# The purpose can be empty, but then all keys are the same.
= 32
> hkdfSha256(secret, "", "cookies", 0)?.len
! a derived key has 1 to 8160 bytes, asked for 0
> hkdfSha256(secret, "", "cookies", 8160)?.len
= 8160
> hkdfSha256(secret, "", "cookies", 8161)?.len
! a derived key has 1 to 8160 bytes, asked for 8161
> hkdfSha256(secret, "", "cookies", 64)?.take(32) == hkdfSha256(secret, "", "cookies", 32)?
# A longer key starts with the shorter one. Another purpose gives another key.
= true
> hkdfSha256("", "", "cookies", 32)?.len
# Nobody checks the secret, so an empty one gives a key that everybody can make.
= 32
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

```edges
uses console
let ada = bytes(32, 7)
> exchangeKey(ada)?.len
= 32
> exchangeKey("short")?.len
! a secret for X25519 has 32 bytes, found 5
> exchangeKey("")?.len
! a secret for X25519 has 32 bytes, found 0
> sharedSecret(ada, "short")?.len
! the keys of X25519 have 32 bytes, found 32 and 5
> sharedSecret(ada, bytes(32))?.len
# A key of zeros would give everybody the same secret.
! this public key gives everybody the same secret, so it is no real one
> sharedSecret(ada, exchangeKey(bytes(32, 8))?)? == sharedSecret(bytes(32, 8), exchangeKey(ada)?)?
= true
```

## Digests

A digest is a short value from data of any size. The same data always gives the same digest, and nobody can get the data back from it.

### sha256, sha384, sha512
Get a digest of a file or a message, to compare or name it.
Words: hash, checksum, fingerprint, sha2, digest, file hash, integrity

Take `sha256` unless somebody asks for a longer one. Not for passwords, they need `passwordHash`.

```duoryn
use crypto

fn main() {
    print(hexText(sha256("tea")))
    print(sha256("tea") == sha256("Tea"))
    print(sha384("tea").len, sha512("tea").len)
}
```

```output
a9f74d1ec36ebdeb2da3f6e5868090cd2a2d20b3dcca7b62f60304b1d3d9ef42
false
48 64
```

```edges
> hexText(sha256(""))
= "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"
> sha256("tea").len
= 32
> sha256("tea") == sha256("tea\n")
# A line end changes everything. Tools of the terminal often add one.
= false
> hexText(sha256("ä"))
= "33e6d73fee82904c8d7afb78de1154d1e8dc2a0edb08120e63df5b9385c2d9cc"
> sha512("").len
= 64
> sha256("tea")
# Show it with `hexText`.
x E206  Bytes has no JSON form, use a Text, for example base64(data) from crypto
> sha256(7)
x E206  wrong arguments to sha256: got (Int), it is declared as fn sha256(data: Bytes) -> Bytes
```

### blake2b
Work out the BLAKE2b digest of data, with 1 to 64 bytes.
Words: blake2, hash, checksum, digest, fingerprint

It is as safe as `sha256`. Take it when another program or a protocol asks for it. Otherwise `sha256` is the better choice, because processors have instructions for it.

```duoryn
use crypto

fn main() uses console { print(hexText(blake2b("tea", 32))) }
```

```output
486aeb73b2f8b09bb7e5c3a37c20c8e0142dc88a5076766107141113e29c758e
```

```edges
use crypto
> hexText(blake2b("", 16))
# Nothing at all has a digest as well.
= "cae66941d9efbd404e4d88758ea67670"
> hexText(blake2b("tea", 4))
= "1fb8a626"
> hexText(blake2b("tea", 5))
# A shorter digest is not the start of a longer one.
= "9168fb092f"
> blake2b("tea", 0).len
! expected a digest of 1 to 64 bytes
> blake2b("tea", 65).len
! expected a digest of 1 to 64 bytes
> blake2b("tea")
x E206  wrong arguments to blake2b: got (Bytes), it is declared as fn blake2b(data: Bytes, size: Int) -> Bytes
```

### hmacSha256, hmacSha384, hmacSha512
Get a digest that only somebody with the same key can make.
Words: hmac, mac, sign, webhook signature, message authentication, signed cookie

Use it when both sides have the same key, for example to check that a webhook comes from your payment service. `sha256` alone does not help there, because everybody can work it out. Take `hmacSha256` unless the other side wants a longer one.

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

```edges
> hexText(hmacSha256("key", "tea"))
= "300fb267ae149d11c584ef6523d9e4b45e587714d4af1b5ec882e82c4c8999df"
> hmacSha256("key", "tea") == hmacSha256("tea", "key")
# The key comes first.
= false
> hmacSha256("", "tea").len
# An empty key is no error, but everybody can use it. Check that yours is there.
= 32
> hmacSha256("key", "").len
= 32
> hmacSha512("key", "tea").len
= 64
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

```edges
> sameSecret("tea", "tea")
= true
> sameSecret("tea", "Tea")
= false
> sameSecret("tea", "te")
= false
> sameSecret("", "")
# Two empty secrets are the same. Check that yours is there.
= true
> sameSecret(bytes(3, 65), "AAA")
= true
> sameSecret(hmacSha256("key", "tea"), hexText(hmacSha256("key", "tea")))
# Compare bytes with bytes or text with text.
= false
> sameSecret(7, 7)
x E206  wrong arguments to sameSecret: got (Int, Int), it is declared as fn sameSecret(a: Bytes, b: Bytes) -> Bool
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

```edges
uses console
let secret = bytes(32, 7)
> ed25519Key(secret)?.len
= 32
> ed25519Key("short")?.len
! a secret for Ed25519 has 32 bytes, found 5
> ed25519Sign(secret, "")?.len
= 64
> ed25519Sign("", "tea")?.len
! a secret for Ed25519 has 32 bytes, found 0
> ed25519Signed(ed25519Key(secret)?, "tea", ed25519Sign(secret, "tea")?)
= true
> ed25519Signed(ed25519Key(bytes(32, 8))?, "tea", ed25519Sign(secret, "tea")?)
= false
> ed25519Signed(secret, "tea", ed25519Sign(secret, "tea")?)
# This is the secret. The check needs the public key.
= false
> ed25519Signed(ed25519Key(secret)?, "tea", "")
# A wrong length is `false` and no error.
= false
> ed25519Signed("", "tea", ed25519Sign(secret, "tea")?)
= false
> ed25519Sign(secret, "tea")? == ed25519Sign(secret, "tea")?
= true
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
    print(publicKey.len, "and", seal.len, "bytes")
    print(p256Signed(publicKey, "order 17", seal))
}
```

```output
65 and 64 bytes
true
```

```edges
uses console
let secret = bytes(32, 7)
> p256Key(secret)?.len
= 65
> p256Key("short")?.len
! a secret for P-256 has 32 bytes, found 5
> p256Key(bytes(32))?.len
# A few numbers are no secrets here. `randomBytes(32)` practically never gives one.
! this number is outside of the secrets of P-256, take 32 random bytes
> p256Key(bytes(32, 255))?.len
! this number is outside of the secrets of P-256, take 32 random bytes
> p256Signed(p256Key(secret)?, "", p256Sign(secret, "")?)
= true
> p256Signed(p256Key(secret)?, "Tea", p256Sign(secret, "tea")?)
= false
> p256Signed(p256Key(secret)?, "tea", "")
= false
> p256Signed(ed25519Key(secret)?, "tea", p256Sign(secret, "tea")?)
# A key of the other kind never fits.
= false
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

```edges
uses console
> privateKey("")?.algorithm
! expected a private key that starts with -----BEGIN PRIVATE KEY-----
> privateKey("service-key.pem")?.algorithm
# Pass the text of the file: `readText("service-key.pem")?`.
! expected a private key that starts with -----BEGIN PRIVATE KEY-----
> privateKey("-----BEGIN PRIVATE KEY-----\nAAAA\n-----END PRIVATE KEY-----\n")?.algorithm
! the private key is damaged
> privateKey("-----BEGIN ENCRYPTED PRIVATE KEY-----\nAAAA\n-----END ENCRYPTED PRIVATE KEY-----\n")?.algorithm
! this private key is encrypted, decrypt it first with openssl pkey
> privateKey("-----BEGIN PUBLIC KEY-----\nAAAA\n-----END PUBLIC KEY-----\n")?.algorithm
# This is the public half.
! expected a private key that starts with -----BEGIN PRIVATE KEY-----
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

```edges
uses console
> signWith(PrivateKey { algorithm: "EdDSA", secret: bytes(32, 7) }, "")?.len
= 64
> signWith(PrivateKey { algorithm: "ES256", secret: bytes(32, 7) }, "tea")?.len
= 64
> signWith(PrivateKey { algorithm: "EdDSA", secret: "" }, "tea")?.len
! a secret for Ed25519 has 32 bytes, found 0
> signWith(PrivateKey { algorithm: "eddsa", secret: bytes(32, 7) }, "tea")?.len
# Upper and lower case count.
! expected the algorithm RS256, ES256 or EdDSA, found "eddsa"
> signWith(PrivateKey { algorithm: "RS256", secret: bytes(32, 7) }, "tea")?.len
# An RSA key comes from `privateKey`, it has more parts.
! the numbers of this RSA key do not belong together
> signWith(bytes(32, 7), "tea")
x E206  wrong arguments to signWith: got (Bytes, Bytes), it is declared as fn signWith(key: PrivateKey, message: Bytes) -> Result<Bytes>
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

```edges
uses console
let key = PrivateKey { algorithm: "EdDSA", secret: bytes(32, 7) }
> publicJson(key, "key-1")
= Ok("{\"kid\":\"key-1\",\"use\":\"sig\",\"alg\":\"EdDSA\",\"kty\":\"OKP\",\"crv\":\"Ed25519\",\"x\":\"6kpsY-KcUgq-9VB7Ey7F-ZVHdq6-vnuSQh7qaRRG0iw\"}")
> publicJson(key, "")
= Ok("{\"use\":\"sig\",\"alg\":\"EdDSA\",\"kty\":\"OKP\",\"crv\":\"Ed25519\",\"x\":\"6kpsY-KcUgq-9VB7Ey7F-ZVHdq6-vnuSQh7qaRRG0iw\"}")
> publicJson(PrivateKey { algorithm: "EdDSA", secret: "short" }, "mine")
= Err("a secret for Ed25519 has 32 bytes, found 5")
> publicJson(key, "a \"b\"")?.contains("a \\\"b\\\"")
= true
```

## Bytes as text

These forms hide nothing. Everybody can turn them back.

### hexText, fromHex
Write bytes as hexadecimal digits, and read them back.
Words: hex, hexadecimal, hex encode, hex decode, bytes to hex, to_hex, unhexlify, %x

```duoryn
use crypto

fn main() {
    print(hexText("tea"))
    print(hexText(bytes(4, 255)))
    print(fromHex("746561")?.asText())
}
```

```output
746561
ffffffff
tea
```

```edges
> hexText("")
= ""
> hexText(bytes(1))
# Each byte has two digits, also a small one.
= "00"
> hexText("ä")
= "c3a4"
> hexText("ä").upper()
= "C3A4"
> fromHex("C3a4")?.asText()
= "ä"
> fromHex("abc")?.len
! a hexadecimal text has two digits for each byte, and this one has 3
> fromHex("zz")?.len
! no hexadecimal digit at place 0
> hexText(255)
x E206  wrong arguments to hexText: got (Int), it is declared as fn hexText(data: Bytes) -> Text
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

```edges
> base64("")
= ""
> base64("a")
= "YQ=="
> tryText(fromBase64("YQ")?)
# The signs `=` at the end can be left out.
= Ok("a")
> fromBase64("")?.len
= 0
> fromBase64("YQ=")?.len
! expected base64, found the impossible length of 3 characters
> fromBase64("YWJj\nZGVm")?.len
# Remove line ends first.
! expected base64, found the impossible length of 9 characters
> fromBase64("Y!==")?.len
! expected base64, found another character at position 1
> tryText(fromBase64("_w==")?)
# Bytes are not always a text.
= Err("invalid UTF-8 at byte 0")
> base64(7)
x E206  wrong arguments to base64: got (Int), it is declared as fn base64(data: Bytes) -> Text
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

```edges
> base64Url("")
= ""
> base64Url("a")
= "YQ"
> base64Url(bytes(3, 255)) == base64(bytes(3, 255))
= false
> fromBase64Url("YQ==")?.len
! expected base64 with - and _ and without =, found its other form
> fromBase64Url("____")?.len
= 3
> fromBase64Url("////")?.len
! expected base64 with - and _ and without =, found its other form
> fromBase64Url("Y")?.len
! expected base64, found the impossible length of 1 characters
> fromBase64Url("a b")?.len
! expected base64, found another character at position 1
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

```edges
uses random, clock
> uuid().split("-").map(part => part.len)
= [8,4,4,4,12]
> uuid().slice(14, 15)
# This digit tells the kind: 4 is random.
= "4"
> timeUuid().slice(14, 15)
# 7 starts with the time.
= "7"
```

## Only for other systems

Use these when an existing file, protocol or service demands them, and never for something new.

### sha1, md5
Get the old digests SHA-1 and MD5, which are no longer secure.
Words: sha-1, md5sum, etag, content-md5, old hash, git, websocket, legacy, checksum

People have made different files with the same SHA-1, and for MD5 anybody can do it in seconds. They are here for old protocols, such as the start of a WebSocket connection. For everything else use `sha256`.

```duoryn
use crypto

fn main() {
    print(hexText(sha1("tea")))
    print(hexText(md5("tea")))
}
```

```output
75490f32c06a50051804339453d3fe2f0cd5564b
7239ea2b5dc943f61f3c0a0276c20974
```

```edges
> hexText(md5(""))
= "d41d8cd98f00b204e9800998ecf8427e"
> md5("tea").len
= 16
> hexText(sha1(""))
= "da39a3ee5e6b4b0d3255bfef95601890afd80709"
> sha1("tea").len
= 20
> sha1("tea") == sha256("tea")
# The two digests have different lengths.
= false
> sha1("tea")
x E206  Bytes has no JSON form, use a Text, for example base64(data) from crypto
```

### argon2id
Turn a password into a key, with the memory and the rounds of your choice.
Words: argon2, kdf, derive key from password, memory hard, encrypt with password, salt

To store the passwords of users, take `passwordHash`, which chooses everything for you. You need this one to encrypt something with a password, or to read what another program has made. After the password and a random salt of 16 bytes come the memory in KiB, the rounds, the lanes and the length of the key. 65536, 3 and 1 are good values for a file. Store the salt and the numbers beside it.

```duoryn
use crypto

fn main() uses random, console {
    let salt = randomBytes(16)?
    let key = argon2id("three green teapots", salt, 65536, 3, 1, 32)
    let safe = encryptBytes(key, "my diary")?
    let again = argon2id("three green teapots", salt, 65536, 3, 1, 32)
    print(tryText(decryptBytes(again, safe)?)?)
}
```

```output
my diary
```

The lanes are worked out one after the other here, so more of them make nothing faster.

```edges
let salt = bytes(16, 7)
> argon2id("tea", salt, 64, 1, 1, 32).len
= 32
> argon2id("tea", salt, 64, 1, 1, 32) == argon2id("tea", salt, 64, 2, 1, 32)
# Every number changes the key, so store them all.
= false
> argon2id("", salt, 64, 1, 1, 32).len
# Nobody checks the password.
= 32
> argon2id("tea", salt.slice(0, 7), 64, 1, 1, 32).len
! expected a salt of at least 8 bytes
> argon2id("tea", salt, 7, 1, 1, 32).len
! expected at least 8 KiB for each lane and at most 4194304 KiB
> argon2id("tea", salt, 64, 0, 1, 32).len
! expected 1 to 255 lanes and 1 to 1000000 rounds
> argon2id("tea", salt, 64, 1, 1, 3).len
! expected a result of 4 to 1048576 bytes
> argon2id("tea", salt)
x E206  wrong arguments to argon2id: got (Bytes, Bytes), it is declared as fn argon2id(password: Bytes, salt: Bytes, memory: Int, rounds: Int, lanes: Int, size: Int) -> Bytes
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

```edges
let salt = bytes(16, 7)
> pbkdf2Sha256("tea", salt, 1).len
= 32
> pbkdf2Sha256("tea", salt, 0) == pbkdf2Sha256("tea", salt, 1)
! expected at least one round
> pbkdf2Sha256("tea", salt, 1000) == pbkdf2Sha256("tea", salt, 1001)
# Store the number of rounds, another one gives another key.
= false
> pbkdf2Sha256("tea", salt, 1000) == pbkdf2Sha256("tea", bytes(16, 8), 1000)
= false
> pbkdf2Sha256("", "", 1).len
# Nobody checks the password and the salt.
= 32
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

```edges
uses console
let modulus = bytes(256, 255)
let exponent = fromBase64("AQAB").getOr("")
> rsaSigned(modulus, exponent, sha256("tea"), bytes(256))
# A wrong signature is `false` and no error.
= false
> rsaSigned(modulus, exponent, sha256("tea"), "")
= false
> rsaSigned("", "", sha256("tea"), "")
= false
> rsaSigned(modulus, exponent, "tea", bytes(256))
# It wants the digest, here `sha256("tea")`.
= false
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

```edges
> rsaStrong("")
= false
> rsaStrong(bytes(255, 255))
= false
> rsaStrong(bytes(256, 128))
= true
> rsaStrong(bytes(256, 127))
# The highest bit is missing, so this number has only 2,047 bits.
= false
> rsaStrong(2048)
x E206  wrong arguments to rsaStrong: got (Int), it is declared as fn rsaStrong(modulus: Bytes) -> Bool
```
