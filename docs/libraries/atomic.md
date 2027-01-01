---
title: Counters and shared values in the store
group: Databases and storage
summary: Change a value of the built-in store so that no change gets lost when several programs work at once.
module: atomic
---

```duoryn
use atomic

fn main() uses database, console {
    for _ in 0..3 { dbUpdate("shop.db", "visits", 0, n => Ok(n + 1))? }
    print(dbUpdate("shop.db", "visits", 0, n => Ok(n + 1))?)
}
```

```output
4
```

[The built-in store](/docs/functions/store) keeps values in a file. To count visits, a program reads the number, adds one and stores it. When two workers of a server do this at the same moment, both can read 7 and both store 8, and one visit is lost. `dbUpdate` does these three steps so that none gets lost.

## Change a value

### dbUpdate
Read a value from the store, change it and store it, safe against others that do the same.
Words: atomic, counter, increment, transaction, race condition, compare and swap, upsert, lost update, getAndUpdate

The values are the file, the key, what counts when the key is not there yet, and a function that turns the old value into the new one. The result is what is stored now.

The value can be of any type that has a JSON form, such as a record. The store keeps it as JSON text.

```duoryn
use atomic

record Account { owner: Text, cents: Int }

fn take(path: Text, key: Text, cents: Int) -> Result<Account> uses database {
    return dbUpdate(path, key, Account { owner: "", cents: 0 }, account => {
        if account.cents < cents { return Err("there is not enough money") }
        var next = account
        next.cents -= cents
        return Ok(next)
    })
}

fn main() uses database, console {
    dbPut("bank.db", "ada", toJson(Account { owner: "Ada", cents: 500 }))?
    print(take("bank.db", "ada", 200)?.cents)
    match take("bank.db", "ada", 400) {
        Ok(account) { print(account.cents) }
        Err(reason) { print(reason) }
    }
    print(dbGet("bank.db", "ada")?.getOr(""))
}
```

```output
300
there is not enough money
{"owner":"Ada","cents":300}
```

An `Err` of your function stores nothing, and `dbUpdate` gives the same error.

When somebody else has changed the key meanwhile, your function runs again with the new value. So it can run several times, and it may not use files, the network or the console. The compiler checks this.

It changes one key. To change several keys together, use `dbChange` of [the store](/docs/functions/store).

```edges
uses database, console
> dbUpdate("a.db", "names", ["Ada"], names => Ok(names + ["Bo"]))?
= ["Ada","Bo"]
> dbPut("a.db", "n", "tea")?
  dbUpdate("a.db", "n", 0, n => Ok(n + 1))
# A value that is no JSON of this type is an error, and it stays as it is.
= Err("invalid JSON at byte 0: expected a value")
> dbUpdate("a.db", "", 0, n => Ok(n + 1))
= Ok(1)
> dbUpdate("a.db", "n", 5, n => Err("no"))
= Err("no")
```
