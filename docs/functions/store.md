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

```edges
uses database, files, console
> dbPut("shop.db", "tea", "3")
= Ok(true)
> dbPut("shop.db", "tea", "")?
  dbGet("shop.db", "tea")
# An empty text is a text. It is not the same as no key.
= Ok(Some(""))
> dbPut("shop.db", "", "x")?
  dbGet("shop.db", "")
# An empty key works like any other.
= Ok(Some("x"))
> dbPut("shop.db", "tea ", "x")?
  dbGet("shop.db", "tea")
# The key has a blank at its end.
= Ok(None)
> dbPut("shop.db", "Tea", "x")?
  dbGet("shop.db", "tea")
= Ok(None)
> dbPut("shop.db", "ä/😀", "ü\n")?
  dbGet("shop.db", "ä/😀")
= Ok(Some("ü\n"))
> dbPut("shop.db", "tea", 3)
# Texts only. Use `intText(3)`, or `toJson` for a record.
x E205  wrong arguments to dbPut: got (Text, Text, Int), write dbPut(path: Text, key: Text, text: Text) -> Result<Bool> uses database, intText(n) makes a Text
> dbPut("no/shop.db", "tea", "3")
= Err("its folder does not exist: no/shop.db")
> writeFile("notes.txt", "Buy milk")?
  dbPut("notes.txt", "tea", "3")
# A file that is something else stays as it is.
= Err("this file is no store: notes.txt")
> dbPut("shop.db", "tea", "3")
  dbGet("shop.db", "tea")
# The first line needs a `?`.
x E502  nothing looks at this Result, so a failure would go unnoticed, use match, or ? to pass it on, or let _ = to ignore it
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

```edges
uses database, console
> dbGet("missing.db", "tea")
# A store that is not there yet has no keys, and that is no error.
= Ok(None)
> dbPut("shop.db", "tea", "3")?
  dbGet("shop.db", "coffee")
= Ok(None)
> dbPut("shop.db", "tea", "3")?
  dbGet("shop.db", "coffee")?.getOr("0")
= "0"
> dbPut("shop.db", "tea", "3")?
  dbGet("shop.db", "tea")? + 1
# First take the text out with `getOr`, then read the number with `parseInt`.
x E206  type mismatch: expected Text, got Option<Text>, take the Option apart with match or getOr(value)
> dbGet(".", "tea")
= Err("expected a file, found a folder: .")
> dbPut("shop.db", "tea", "3")?
  dbGet("shop.db", "te")
# Only the whole key counts.
= Ok(None)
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

```edges
uses database, console
> dbDelete("missing.db", "tea")
= Ok(false)
> dbPut("shop.db", "tea", "3")?
  dbDelete("shop.db", "tea")?
  dbGet("shop.db", "tea")
= Ok(None)
> dbBatch("shop.db", ["tea/1", "tea/2"], ["a", "b"])?
  dbDelete("shop.db", "tea/")
# Only the exact key counts. Find the others with `dbKeys`.
= Ok(false)
> dbPut("shop.db", "tea", "3")?
  dbDelete("shop.db", "tea")?
  dbPut("shop.db", "tea", "4")?
  dbGet("shop.db", "tea")
= Ok(Some("4"))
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

```edges
uses database, console
let keys = ["b", "a/2", "a/10", "a", "B", "ä"]
> dbKeys("missing.db", "", "", 10)
= Ok([])
> dbBatch("t.db", keys, keys)?
  dbKeys("t.db", "", "", 10)
# The order is the one of the bytes: upper case first, `ä` last.
= Ok(["B","a","a/10","a/2","b","ä"])
> dbBatch("t.db", keys, keys)?
  dbKeys("t.db", "a", "", 10)
= Ok(["a","a/10","a/2"])
> dbBatch("t.db", keys, keys)?
  dbKeys("t.db", "a/", "a/10", 10)
= Ok(["a/2"])
> dbBatch("t.db", keys, keys)?
  dbKeys("t.db", "a/", "a/11", 10)
# The last key of the page before may be gone by now.
= Ok(["a/2"])
> dbBatch("t.db", keys, keys)?
  dbKeys("t.db", "c", "", 10)
= Ok([])
> dbBatch("t.db", keys, keys)?
  dbKeys("t.db", "", "", 1)
= Ok(["B"])
> dbBatch("t.db", keys, keys)?
  dbKeys("t.db", "", "", 0)
= Err("expected a limit of 1 to 1000000 keys, found 0")
> dbBatch("t.db", keys, keys)?
  dbKeys("t.db", "", "", -1)
= Err("expected a limit of 1 to 1000000 keys, found -1")
> dbBatch("t.db", keys, keys)?
  dbKeys("t.db", "", "", 1000001)
= Err("expected a limit of 1 to 1000000 keys, found 1000001")
> dbBatch("t.db", keys, keys)?
  dbKeys("t.db", "a/*", "", 10)
# The sign `*` has no special meaning.
= Ok([])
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

```edges
uses database, console
> dbBatch("shop.db", ["a", "b"], ["1", "2"])
= Ok(true)
> dbBatch("shop.db", ["a", "b"], ["1"])
= Err("expected equal nonempty key and value lists")
> let none: List<Text> = []
  dbBatch("shop.db", none, none)
# Ask for `keys.len > 0` first.
= Err("expected equal nonempty key and value lists")
> dbBatch("shop.db", ["a", "a"], ["1", "2"])?
  dbGet("shop.db", "a")
# For a key that stands there twice, the last text counts.
= Ok(Some("2"))
> dbBatch("shop.db", ["a", "b"], ["1", "x".repeat(251658240)])
# The second text is too large, so the first one is not stored either.
= Err("the store is full, its current data may take 240 MiB: shop.db")
> dbBatch("shop.db", ["a"], [1])
x E206  type mismatch: expected List<Text>, got List<Int>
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

```edges
uses database, console
> dbReplace("shop.db", "n", "", "1")
# The key does not exist, and that is not an empty text.
= Ok(false)
> dbPut("shop.db", "n", "1")?
  dbReplace("shop.db", "n", "1", "2")
= Ok(true)
> dbPut("shop.db", "n", "1")?
  dbReplace("shop.db", "n", "5", "6")?
  dbGet("shop.db", "n")
= Ok(Some("1"))
> dbPut("shop.db", "n", "1")?
  dbReplace("shop.db", "n", "1", "1")
= Ok(true)
> dbPut("shop.db", "n", "1")?
  let first = dbReplace("shop.db", "n", "1", "2")?
  let second = dbReplace("shop.db", "n", "1", "3")?
  [first, second]
= [true,false]
> dbReplace("shop.db", "n", None, "1")
# Use `dbChange` to create a key that must be new.
x E206  type mismatch: expected Text, got None
```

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

```edges
uses database, console
> dbChange("shop.db", "a", None, ["a"], [Some("1")])
= Ok(true)
> dbPut("shop.db", "a", "1")?
  dbChange("shop.db", "a", None, ["a"], [Some("2")])
= Ok(false)
> dbPut("shop.db", "a", "1")?
  dbChange("shop.db", "a", Some("1"), ["a", "b"], [None, Some("1")])?
  dbKeys("shop.db", "", "", 10)
= Ok(["b"])
> dbChange("shop.db", "a", None, ["b"], [None])
# Deleting a key that is not there is no error.
= Ok(true)
> dbChange("shop.db", "a", None, ["b", "c"], [Some("1")])
= Err("expected equal nonempty key and value lists")
> dbChange("shop.db", ["a", "b"], [None], ["c"], [Some("1")])
= Err("expected equal nonempty lists of known keys and their texts")
> let none: List<Text> = []
  dbChange("shop.db", none, [], ["c"], [Some("1")])
= Err("expected equal nonempty lists of known keys and their texts")
> let none: List<Text> = []
  dbChange("shop.db", "a", None, none, [])
= Err("expected equal nonempty key and value lists")
> dbChange("shop.db", "a", None, ["a"], ["1"])
# A new text stands in `Some`.
x E206  type mismatch: expected List<Option<Text>>, got List<Text>
> dbChange("shop.db", "a", "1", ["a"], [Some("2")])
x E206  type mismatch: expected Option<Text>, got Text, wrap the value in Some(...)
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

```edges
uses database, files, console
> dbBackup("missing.db")?.len
! no such file or folder: missing.db
> dbPut("shop.db", "tea", "3")?
  writeFile("copy.db", dbBackup("shop.db")?)?
  dbPut("shop.db", "tea", "4")?
  dbGet("copy.db", "tea")
# The copy keeps what was there at its time.
= Ok(Some("3"))
> writeFile("notes.txt", "no store")?
  dbBackup("notes.txt")?.len
! this file is no store: notes.txt
> dbPut("shop.db", "tea", "3")?
  dbDelete("shop.db", "tea")?
  writeFile("copy.db", dbBackup("shop.db")?)?
  dbKeys("copy.db", "", "", 10)
= Ok([])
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

```edges
uses database, files, console
> dbPut("shop.db", "tea", "3")?
  dbRecover("shop.db")?.len
# The store is fine, so there is no text about something missing.
= 1
> dbRecover("missing.db")?.len
! no such file or folder: missing.db
> writeFile("notes.txt", "no store")?
  dbRecover("notes.txt")?.len
! nothing in this file shows that it was a store: notes.txt
> writeFile("empty.db", "")?
  dbRecover("empty.db")?.len
! this file is empty and no store: empty.db
> dbPut("shop.db", "tea", "3")?
  let data = readFile("shop.db")?
  writeFile("shop.db", data.take(data.len - 10))?
  dbRecover("shop.db")?.len
# The end of the file is missing. The two texts behind the new store tell about it.
= 3
```
