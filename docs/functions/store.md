---
title: The built-in store
group: Data and queues
summary: Keep data in one file and find it again by a key, without a database server.
from: The store
---

The store is a small database in one file. It keeps texts, and each has a key: a text that you choose, such as `user/7`. What you store is on the disk when the call returns, and it survives a crash. Several programs can use the same file. It holds up to 240 MiB of data.

The first argument is always the path of the file. The first write creates it. The functions need the permission `database` in the head of your function. Use `toJson` and `fromJson` to keep records.

## Save and read

### dbPut
Store a text under a key.
Words: save, insert, set, write, persist, database, key value, upsert, sqlite

A text that the key had before is replaced.

```duoryn
fn main() uses database, console {
    dbPut("shop.db", "price/tea", "3")?
    dbPut("shop.db", "price/tea", "4")?
    print(dbGet("shop.db", "price/tea")?.getOr("no price"))
}
```

```output
4
```

To keep a record, store it as JSON.

```duoryn
record User { name: Text, age: Int }

fn main() uses database, console {
    dbPut("app.db", "user/7", toJson(User { name: "Ada", age: 36 }))?
    let text = dbGet("app.db", "user/7")?.getOr("")
    let user = fromJson<User>(text)?
    print(user.name)
}
```

```output
Ada
```

### dbGet
Read the text of a key.
Words: load, find, select, get, lookup, query, read value

Two things can happen besides success. A file that cannot be read is an `Err`, which `?` passes on. A key that is not there is no error: the result is `None`.

```duoryn
fn main() uses database, console {
    dbPut("app.db", "color", "green")?
    for key in ["color", "size"] {
        match dbGet("app.db", key)? {
            Some(text) { print(key + " is " + text) }
            None { print(key + " is not set") }
        }
    }
}
```

```output
color is green
size is not set
```

### dbDelete
Remove a key and its text.
Words: remove, erase, drop, delete row, unset

The result tells whether the key was there.

```duoryn
fn main() uses database, console {
    dbPut("tasks.db", "task/1", "Buy milk")?
    print(dbDelete("tasks.db", "task/1")?)
    print(dbDelete("tasks.db", "task/1")?)
}
```

```output
true
false
```

### dbKeys
List the keys that begin with a text, page by page.
Words: list all, iterate, scan, prefix search, range, pagination, all entries, find keys

Choose keys with a common beginning, such as `task/`, and you can list them together. The arguments behind the path are this beginning, the last key of the page before, and the number of keys that you want at most.

```duoryn
fn main() uses database, console {
    dbBatch("tasks.db", ["task/1", "task/2", "task/3", "user/1"], ["Buy milk", "Call Bo", "Rest", "Ada"])?
    print(dbKeys("tasks.db", "task/", "", 2)?.join(", "))
    print(dbKeys("tasks.db", "task/", "task/2", 2)?.join(", "))
}
```

```output
task/1, task/2
task/3
```

The order is the one of texts, so `task/10` stands in front of `task/2`. Write numbers with zeros in front when the order matters.

```duoryn
fn main() uses database, console {
    for n in [2, 10, 1] { dbPut("tasks.db", "task/" + intText(n).padStart(4, "0"), "task " + intText(n))? }
    print(dbKeys("tasks.db", "task/", "", 100)?.join(", "))
}
```

```output
task/0001, task/0002, task/0010
```

## Change several things safely

### dbBatch
Store several texts together, all of them or none.
Words: transaction, bulk insert, many rows, atomic, all or nothing

The first list has the keys and the second one the texts. After a crash you never find only a part of them. One `dbBatch` is also much faster than many `dbPut`.

```duoryn
fn main() uses database, console {
    dbBatch("shop.db", ["order/1", "order/1/state"], ["2 x tea", "paid"])?
    print(dbGet("shop.db", "order/1")?.getOr("missing"))
    print(dbGet("shop.db", "order/1/state")?.getOr("missing"))
}
```

```output
2 x tea
paid
```

### dbReplace
Replace a text only if nobody has changed it since you read it.
Words: compare and swap, cas, optimistic lock, counter, race condition, concurrent update

Reading a number, adding 1 and storing it again goes wrong when two programs do it at the same time: one of the steps gets lost. `dbReplace` gives `false` in that case. Then read again and try once more.

```duoryn
fn countVisit(store: Text) -> Result<Int> uses database {
    while true {
        let old = dbGet(store, "visits")?.getOr("0")
        let next = parseInt(old)? + 1
        if dbReplace(store, "visits", old, intText(next))? { return Ok(next) }
    }
}

fn main() uses database, console {
    dbPut("site.db", "visits", "41")?
    print(countVisit("site.db")?)
}
```

```output
42
```

The key has to exist already. `dbReplace` gives `false` for a missing one as well, so this loop would never end without the `dbPut` in front. Use `dbChange` with `None` to create a key that must be new.

### dbChange
Store and delete several texts together, but only if a key still has the text that you expect.
Words: transaction, compare and swap, conditional update, insert if not exists, transfer, rename key

`None` as the expected text means that the key must not be there yet. So a name can be taken only once:

```duoryn
fn main() uses database, console {
    print(dbChange("users.db", "name/ada", None<Text>(), ["name/ada"], [Some("user 7")])?)
    print(dbChange("users.db", "name/ada", None<Text>(), ["name/ada"], [Some("user 8")])?)
}
```

```output
true
false
```

`None` among the new texts deletes a key. This program moves a task from one key to another in one step:

```duoryn
fn main() uses database, console {
    dbPut("tasks.db", "open/1", "Buy milk")?
    print(dbChange("tasks.db", "open/1", Some("Buy milk"), ["open/1", "done/1"], [None<Text>(), Some("Buy milk")])?)
    print(dbKeys("tasks.db", "", "", 10)?.join(", "))
}
```

```output
true
done/1
```

With two lists you can expect the texts of several keys, for example of both accounts of a transfer.

```duoryn
fn main() uses database, console {
    let names = ["account/ada", "account/bo"]
    dbBatch("bank.db", names, ["100", "20"])?
    print(dbChange("bank.db", names, [Some("100"), Some("20")], names, [Some("70"), Some("50")])?)
    print(dbGet("bank.db", "account/bo")?.getOr(""))
}
```

```output
true
50
```

## Copies and repair

### dbBackup
Get a checked copy of the whole store while it is in use.
Words: copy database, export, snapshot, dump, save a copy

Do not copy the file of a store with other tools while a program writes to it. The copy could end in the middle of a change. In a terminal, `duoryn db backup shop.db copy.db` does the same.

```duoryn
fn main() uses database, files, console {
    dbPut("shop.db", "price/tea", "3")?
    writeFile("copy.db", dbBackup("shop.db")?)?
    print(dbGet("copy.db", "price/tea")?.getOr("missing"))
}
```

```output
3
```

### dbRecover
Save what is left of a store with a damaged file.
Words: repair, corrupt database, restore, broken file, rescue

The first item of the result is a new store as the contents of a file. Then come texts about what is missing, none when the store is fine. Write it to a new path and keep the damaged file. A backup is better, if you have one. In a terminal, use `duoryn db recover shop.db saved.db`.

This program damages one byte on purpose, and one of two prices can be saved.

```duoryn
fn main() uses database, files, console {
    dbBatch("shop.db", ["price/tea", "price/cake"], ["3", "5"])?
    var data = readFile("shop.db")?
    data[data.indexOf("cake")] = 67
    writeFile("shop.db", data)?
    let saved = dbRecover("shop.db")?
    writeFile("saved.db", saved[0])?
    print(dbKeys("saved.db", "", "", 10)?.join(", "))
    for reason in saved.slice(1, saved.len) { print(reason.asText()) }
}
```

```output
price/tea
left out 43 damaged bytes at 8242, a key in them has its older value now or is missing
```
