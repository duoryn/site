---
title: Redis
group: Data and queues
summary: Keep values that many programs share, count, and send messages through a Redis server.
module: redis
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

### redisTransaction
Send several commands that nobody else can come between.
Words: MULTI, EXEC, transaction, atomic, together

Nobody sees a state in between. When the server does not know one of the commands, none of them runs. But it takes nothing back: a command that fails while it runs is `Refused` in the list, and the others stay done.

```duoryn check
use redis

fn main() uses connect, files, clock, random, console {
    let db = redisAt("redis://127.0.0.1:6379")?
    let answers = redisTransaction(db, [["DECRBY", "stock/tea", "1"], ["RPUSH", "orders", "tea for Ada"]])?
    match answers[0] { Number(left) { print(intText(left) + " left") } else { print("the stock is not a number") } }
}
```

## Messages

A channel passes a message to all programs that listen at this moment. Nobody gets it later. For work that must not be lost, use the topic Background jobs.

### redisPublish
Send a message to all who listen to a channel right now.
Words: publish, pubsub, broadcast, notify, event, send, chat

The result is the number of listeners. 0 means that nobody has got it.

```duoryn check
use redis

fn main() uses connect, files, clock, random, console {
    let db = redisAt("redis://127.0.0.1:6379")?
    let listeners = redisPublish(db, "news", "The shop opens at nine")?
    print(intText(listeners) + " listeners")
}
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
