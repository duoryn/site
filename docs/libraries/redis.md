---
title: Redis
group: Databases and storage
summary: Keep values that many programs share, count, and send messages through a Redis server.
module: redis
guide: Redis
---

Redis is a server that keeps values in memory under a key, such as `visits/7`. Programs use it for values that may disappear, for counters and for messages. The module also speaks to other servers with the same protocol. Every example here needs a running server, except the first.

Keys and values are `Bytes`. A `Text` can stand in their place, and `tryText(value)?` turns an answer back into a text. All functions return a `Result`, because the server may not answer.

## Connect

### redisAt
Read the address of a server, as in `redis://user:password@host:6379/0`.
Words: connect, connection string, url, client, open, valkey, cache server, tls

This only reads the text. The first command opens a connection, and later ones use it again. User, password, port and the number of the database can be left out. `rediss://` with a second `s` encrypts the connection.

```duoryn
use redis

fn main() {
    var db = redisAt("redis://cache.example.org/2")?
    db.timeoutMillis = 500
    print(db.host + " port " + intText(db.port) + ", database " + intText(db.database))
}
```

```output
cache.example.org port 6379, database 2
```

```edges
> redisAt("redis://localhost")?.port
= 6379
> redisAt("redis://localhost")?.database
= 0
> redisAt("redis://:tea%2Fcake@localhost")?.password
# A password without a user starts with the colon.
= "tea/cake"
> redisAt("rediss://localhost")?.secure
= true
> redisAt("unix:///run/redis.sock?db=3")?.host
= "unix:/run/redis.sock"
> redisAt("")
= Err("expected a URL that starts with redis://, rediss:// or unix://, found something else")
> redisAt("localhost:6379")
= Err("expected a URL that starts with redis://, rediss:// or unix://, found \"localhost:\"")
> redisAt("redis://")
= Err("expected a host, or a host with a port from 1 to 65535 in the redis URL, such as redis://127.0.0.1:6379")
> redisAt("redis://ada@localhost")
= Err("the redis URL has a user without a password, expected redis://user:password@host or redis://:password@host")
> redisAt("redis://ada:tea/cake@localhost")
= Err("the redis URL has a / or ? in front of its @, write them as %2F and %3F in a password")
> redisAt("redis://localhost:0")
= Err("expected a host, or a host with a port from 1 to 65535 in the redis URL, such as redis://127.0.0.1:6379")
> redisAt("redis://localhost/first")
= Err("expected the number of a database such as 0 in the redis URL, found something else")
> redisAt("redis://localhost/-1")
= Err("expected the number of a database such as 0 in the redis URL, found something else")
> redisAt("redis://localhost?timeout=5")
# Change the field `timeoutMillis` of the record for this.
= Err("unknown option \"timeout\" in the redis URL, there are db, roots and protocol")
```

## Store and read values

### redisSet
Store a value under a key, for some time or for good.
Words: put, write, cache, SETEX, ttl, expire, save, session

The last value is the time in milliseconds after which the key disappears. 0 keeps it for good.

```duoryn check
use redis

fn main() uses connect, files, clock, random, console {
    let db = redisAt("redis://127.0.0.1:6379")?
    redisSet(db, "weather/paris", "sunny, 24 degrees", 60000)?
    print("kept for one minute")
}
```

```edges
uses net, connect, files, clock, random
var db = redisAt("redis://127.0.0.1:1")?
> redisSet(db, "price/tea", "350", 0)
# No server answers at this address.
= Err("connection refused: 127.0.0.1:1")
> redisSet(db, "price/tea", "350", -1)
= Err("expected expireMillis from 1, or 0 to keep the value, found -1")
> redisSet(db, "price/tea", "350")
# The time belongs to every call, 0 keeps the value for good.
x E206  wrong arguments to redisSet: got (Redis, Bytes, Bytes), it is declared as fn redisSet(db: Redis, key: Bytes, value: Bytes, expireMillis: Int) -> Result<Bool>
> redisSet(db, "price/tea", 350, 0)
# A number becomes a text first.
x E206  wrong arguments to redisSet: got (Redis, Bytes, Int, Int), it is declared as fn redisSet(db: Redis, key: Bytes, value: Bytes, expireMillis: Int) -> Result<Bool>
> db.timeoutMillis = 0
  redisSet(db, "price/tea", "350", 0)
= Err("expected timeoutMillis from 1 to 3600000, found 0")
> let _silent = openListener("unix:silent.sock", 0)?
  db.host = "unix:silent.sock"
  db.timeoutMillis = 50
  redisSet(db, "price/tea", "350", 0)
# This server takes the connection and never answers. The value may be stored or not.
= Err("timed out after 50 ms without the whole answer: silent.sock")
```

### redisGet
Read the value of a key, or `None` when there is none.
Words: get, fetch, lookup, cache, load, read

A cache looks here first and works the value out only when it is missing.

```duoryn check
use redis

fn main() uses connect, files, clock, random, console {
    let db = redisAt("redis://127.0.0.1:6379")?
    match redisGet(db, "weather/paris")? {
        Some(value) { print(tryText(value)?) }
        None {
            print("asking the weather service")
            redisSet(db, "weather/paris", "sunny, 24 degrees", 60000)?
        }
    }
}
```

```edges
uses connect, files, clock, random
let db = redisAt("redis://127.0.0.1:1")?
> tryText(redisGet(db, "price/tea")?.getOr("no price"))
# A server that does not answer is an `Err`. A missing key is `Ok(None)`.
! connection refused: 127.0.0.1:1
> redisGet(db, "price/tea").getOr(None) == None
# With `getOr` a broken connection looks like a missing key.
= true
> redisGet(db, 7)
x E206  wrong arguments to redisGet: got (Redis, Int), it is declared as fn redisGet(db: Redis, key: Bytes) -> Result<Option<Bytes>>
> redisGet("redis://127.0.0.1:1", "price/tea")
x E206  wrong arguments to redisGet: got (Text, Bytes), it is declared as fn redisGet(db: Redis, key: Bytes) -> Result<Option<Bytes>>
```

### redisSetNew
Store a value only when the key has none yet.
Words: SETNX, lock, mutex, only once, if not exists, unique, distributed lock

Of several programs that try at the same time, only one gets `true`. Always give a time, so that the key also disappears when this program stops in the middle.

```duoryn check
use redis

fn main() uses connect, files, clock, random, console {
    let db = redisAt("redis://127.0.0.1:6379")?
    if redisSetNew(db, "report/2026-12", "started", 600000)? { print("this program writes the report") } else { print("another one is at it") }
}
```

```edges
uses connect, files, clock, random
let db = redisAt("redis://127.0.0.1:1")?
> redisSetNew(db, "lock/report", "ada", 60000)
# After an error nobody knows who has the lock, so do not go on.
= Err("connection refused: 127.0.0.1:1")
> redisSetNew(db, "lock/report", "ada", -5)
= Err("expected expireMillis from 1, or 0 to keep the value, found -5")
> redisSetNew(db, "lock/report", "ada")
x E206  wrong arguments to redisSetNew: got (Redis, Bytes, Bytes), it is declared as fn redisSetNew(db: Redis, key: Bytes, value: Bytes, expireMillis: Int) -> Result<Bool>
```

### redisDelete
Delete a key with everything in it.
Words: del, remove, unset, invalidate cache, clear

The result is `false` when there was no such key.

```duoryn check
use redis

fn main() uses connect, files, clock, random, console {
    let db = redisAt("redis://127.0.0.1:6379")?
    if redisDelete(db, "session/ada")? { print("logged out") } else { print("was not logged in") }
}
```

```edges
uses connect, files, clock, random
let db = redisAt("redis://127.0.0.1:1")?
> redisDelete(db, "session/ada")
= Err("connection refused: 127.0.0.1:1")
> redisDelete(db, ["session/ada", "session/bo"])
# It takes one key. For several, send `DEL` with `redisCommand`.
x E206  wrong arguments to redisDelete: got (Redis, List<Text>), it is declared as fn redisDelete(db: Redis, key: Bytes) -> Result<Bool>
```

### redisExpire
Let a key disappear after some time from now.
Words: ttl, timeout, PEXPIRE, lifetime, expiry

The time is in milliseconds. Use it for keys that other commands have made, since `redisSet` takes a time by itself.

```duoryn check
use redis

fn main() uses connect, files, clock, random, console {
    let db = redisAt("redis://127.0.0.1:6379")?
    redisCommand(db, ["RPUSH", "seen/ada", "tea", "cup"])?
    print(redisExpire(db, "seen/ada", 3600000)?)
}
```

```edges
uses connect, files, clock, random
let db = redisAt("redis://127.0.0.1:1")?
> redisExpire(db, "cart/7", 1000)
= Err("connection refused: 127.0.0.1:1")
> redisExpire(db, "cart/7", 0)
= Err("expected at least 1 millisecond, found 0, use redisDelete() for now")
> redisExpire(db, "cart/7", -1)
= Err("expected at least 1 millisecond, found -1, use redisDelete() for now")
> redisExpire(db, "cart/7", 1.5)
# The time is a whole number of milliseconds.
x E206  wrong arguments to redisExpire: got (Redis, Bytes, Float), it is declared as fn redisExpire(db: Redis, key: Bytes, millis: Int) -> Result<Bool>, toFloat(n) turns the Int into a Float, x.toInt() drops the decimals of the Float
```

### redisIncrement
Add to a number and get the sum.
Words: counter, INCR, INCRBY, count, rate limit, visits, decrement

A key that is not there counts as 0, and a negative number subtracts. Several programs can count at the same time, and no step is lost. This example allows 100 requests in a minute.

```duoryn check
use redis

fn main() uses connect, files, clock, random, console {
    let db = redisAt("redis://127.0.0.1:6379")?
    let count = redisIncrement(db, "requests/ada", 1)?
    if count == 1 { redisExpire(db, "requests/ada", 60000)? }
    print(if count > 100 { "please wait a minute" } else { "welcome" })
}
```

```edges
uses connect, files, clock, random
let db = redisAt("redis://127.0.0.1:1")?
> redisIncrement(db, "visits", 1)
= Err("connection refused: 127.0.0.1:1")
> redisIncrement(db, "visits")
# The step belongs to every call.
x E206  wrong arguments to redisIncrement: got (Redis, Bytes), it is declared as fn redisIncrement(db: Redis, key: Bytes, by: Int) -> Result<Int>
> redisIncrement(db, "visits", "1")
x E206  wrong arguments to redisIncrement: got (Redis, Bytes, Text), it is declared as fn redisIncrement(db: Redis, key: Bytes, by: Int) -> Result<Int>, parseInt(text) reads a number
> redisIncrement(db, "visits", 0.5)
# For a number with a point, send `INCRBYFLOAT` with `redisCommand`.
x E206  wrong arguments to redisIncrement: got (Redis, Bytes, Float), it is declared as fn redisIncrement(db: Redis, key: Bytes, by: Int) -> Result<Int>, toFloat(n) turns the Int into a Float, x.toInt() drops the decimals of the Float
```

## Any other command

### redisCommand
Send any command of the server, such as `HSET`, `LPUSH` or `EVAL`.
Words: command, raw, hash, list, set, HGET, LPUSH, SADD, ZADD, EVAL

Each word of the command is an item of the list. So a value with blanks stays one value and can never become another command. An error of the server is the answer `Refused`, not an `Err`.

```duoryn check
use redis

fn main() uses connect, files, clock, random, console {
    let db = redisAt("redis://127.0.0.1:6379")?
    redisCommand(db, ["HSET", "cart/7", "green tea", "2"])?
    match redisCommand(db, ["HGET", "cart/7", "green tea"])? {
        Data(value) { print(tryText(value)?) }
        Number(value) { print(value) }
        Items(items) { print(items.len) }
        Nothing { print("not in the cart") }
        Refused(reason) { print("the server says: " + reason) }
    }
}
```

`SELECT`, `WATCH` and other commands that change a connection are an error, because all functions share the connections. Name the database in the address instead.

```edges
uses connect, files, clock, random
let db = redisAt("redis://127.0.0.1:1")?
> match redisCommand(db, []) { Ok(_) { "sent" } Err(reason) { reason } }
= "expected a command such as GET with its values, found an empty list"
> match redisCommand(db, ["select", "2"]) { Ok(_) { "sent" } Err(reason) { reason } }
# Small letters make no difference.
= "SELECT changes a connection that other commands use as well, so expected the user and the database in redisAt(), redisTransaction() or redisSubscribe() instead"
> match redisCommand(db, ["GET price/tea"]) { Ok(_) { "sent" } Err(reason) { reason } }
# This is one single word. Write `["GET", "price/tea"]`.
= "connection refused: 127.0.0.1:1"
> redisCommand(db, "GET price/tea")
x E206  wrong arguments to redisCommand: got (Redis, Text), it is declared as fn redisCommand(db: Redis, words: List<Bytes>) -> Result<RedisAnswer>
> redisCommand(db, ["EXPIRE", "cart/7", 60])
# Every word is a text, also a number.
x E206  type mismatch: expected Bytes, got Int
```

### redisAll
Send many commands at once and save the time of the way between them.
Words: pipeline, batch, bulk, many commands, round trip, MGET

The answers have the order of the commands. One that fails leaves the others alone, and other programs can come in between.

```duoryn check
use redis

fn main() uses connect, files, clock, random, console {
    let db = redisAt("redis://127.0.0.1:6379")?
    let answers = redisAll(db, [["SET", "price/tea", "350"], ["SET", "price/cup", "900"], ["INCRBY", "changes", "2"]])
    for answer in answers {
        match answer? {
            Data(text) { print(tryText(text)?) }
            Number(count) { print(count) }
            else { print("refused") }
        }
    }
}
```

```edges
uses connect, files, clock, random
let db = redisAt("redis://127.0.0.1:1")?
fn told(answer: Result<RedisAnswer>) -> Text { return match answer { Ok(_) { "sent" } Err(reason) { reason } } }
> redisAll(db, []).len
= 0
> redisAll(db, [["INCR", "visits"], ["GET", "visits"]]).map(told)
# Without a connection every command has the error.
= ["connection refused: 127.0.0.1:1","connection refused: 127.0.0.1:1"]
> redisAll(db, [["INCR", "visits"], ["SELECT", "2"]]).map(told)
# When one of the commands is not allowed, none of them is sent.
= ["SELECT changes a connection that other commands use as well, so expected the user and the database in redisAt(), redisTransaction() or redisSubscribe() instead","SELECT changes a connection that other commands use as well, so expected the user and the database in redisAt(), redisTransaction() or redisSubscribe() instead"]
> redisAll(db, ["INCR", "visits"]).len
# It takes a list of commands, and each command is a list.
x E206  wrong arguments to redisAll: got (Redis, List<Text>), it is declared as fn redisAll(db: Redis, commands: List<List<Bytes>>) -> List<Result<RedisAnswer>>
```

### redisTransaction
Send several commands that nobody else can come between.
Words: MULTI, EXEC, transaction, atomic, together

Nobody sees a state in between. When the server does not know one of the commands, none of them runs. But it takes nothing back: a command that fails while it runs is `Refused` in the list, and the others stay done.

```duoryn check
use redis

fn main() uses connect, files, clock, random, console {
    let db = redisAt("redis://127.0.0.1:6379")?
    let answers = redisTransaction(db, [["DECRBY", "stock/tea", "1"], ["RPUSH", "orders", "tea for Ada"]])?
    match answers[0] { Number(left) { print(left, "left") } else { print("the stock is not a number") } }
}
```

```edges
uses connect, files, clock, random
let db = redisAt("redis://127.0.0.1:1")?
> redisTransaction(db, [])?.len
# Without a command it does not even connect.
= 0
> match redisTransaction(db, [["DECR", "stock"], ["INCR", "sold"]]) { Ok(_) { "done" } Err(reason) { reason } }
= "connection refused: 127.0.0.1:1"
> match redisTransaction(db, [["MULTI"], ["DECR", "stock"], ["EXEC"]]) { Ok(_) { "done" } Err(reason) { reason } }
# `MULTI` and `EXEC` are there by themselves.
= "MULTI changes a connection that other commands use as well, so expected the user and the database in redisAt(), redisTransaction() or redisSubscribe() instead"
> match redisTransaction(db, [[]]) { Ok(_) { "done" } Err(reason) { reason } }
= "expected a command such as GET with its values, found an empty list"
```

## Messages

A channel passes a message to all programs that listen at this moment. Nobody gets it later. For work that must not be lost, use [Background jobs](/docs/libraries/jobs).

### redisPublish
Send a message to all who listen to a channel right now.
Words: publish, pubsub, broadcast, notify, event, send, chat

The result is the number of listeners. 0 means that nobody has got it.

```duoryn check
use redis

fn main() uses connect, files, clock, random, console {
    let db = redisAt("redis://127.0.0.1:6379")?
    let listeners = redisPublish(db, "news", "The shop opens at nine")?
    print(listeners, "listeners")
}
```

```edges
uses connect, files, clock, random
let db = redisAt("redis://127.0.0.1:1")?
> redisPublish(db, "news", "The shop opens at nine")
= Err("connection refused: 127.0.0.1:1")
> redisPublish(db, "news")
x E206  wrong arguments to redisPublish: got (Redis, Bytes), it is declared as fn redisPublish(db: Redis, channel: Bytes, data: Bytes) -> Result<Int>
> redisPublish(db, "orders", 17)
# A number becomes a text first, a record goes through `toJson`.
x E206  wrong arguments to redisPublish: got (Redis, Bytes, Int), it is declared as fn redisPublish(db: Redis, channel: Bytes, data: Bytes) -> Result<Int>
```

### redisSubscribe, redisReceive
Listen to channels and take their messages one after another.
Words: subscribe, pubsub, listen, receive, event, channel, consumer, chat

`redisSubscribe` opens a connection of its own and returns its number. `redisReceive` waits as many milliseconds as you say and returns `None` when nothing has come. `closeConnection` ends it.

```duoryn check
use redis

fn main() uses connect, files, clock, random, console {
    let db = redisAt("redis://127.0.0.1:6379")?
    let id = redisSubscribe(db, ["news", "weather"])?
    for _ in 0..10 {
        match redisReceive(id, db, 5000)? {
            Some(message) { print(tryText(message.channel)? + ": " + tryText(message.data)?) }
            None { print("nothing in five seconds") }
        }
    }
    closeConnection(id)
}
```

After an `Err` the connection is closed. Call `redisSubscribe` again then. What was sent in between is lost.

```edges
uses connect, files, clock, random
let db = redisAt("redis://127.0.0.1:1")?
> redisSubscribe(db, ["news"])
= Err("connection refused: 127.0.0.1:1")
> redisSubscribe(db, [])
= Err("expected at least one channel, found an empty list")
> redisSubscribe(db, "news")
# One channel is a list with one item.
x E206  wrong arguments to redisSubscribe: got (Redis, Text), it is declared as fn redisSubscribe(db: Redis, channels: List<Bytes>) -> Result<Int>
> match redisReceive(0, db, 3600001) { Ok(_) { "waited" } Err(reason) { reason } }
# One hour at most. Call it again in a loop.
= "expected a time from 0 to 3600000 milliseconds, found 3600001"
> match redisReceive(0, db, 0) { Ok(_) { "waited" } Err(reason) { reason } }
# 0 is no connection. The number comes from `redisSubscribe`.
= "connection is not open: 127.0.0.1:1"
```
