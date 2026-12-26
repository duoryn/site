---
title: PostgreSQL
group: Data and queues
summary: Read and change the tables of a PostgreSQL database, with records for the rows.
module: postgres
---

The module `postgres` speaks to a PostgreSQL server by itself, no other library is needed. The examples need a running server. They expect its address in the variable `DATABASE_URL` of the environment, so that no password stands in the program.

| You want | Use |
| --- | --- |
| Rows as records | `pgSelect` |
| Insert, update, delete | `pgQuery` |
| Several changes, all or none | `pgBegin`, `pgQueryOn`, `pgFinish` |
| Several statements that do not need each other | `pgQueryAll` |

## Connect

### postgresAt
Read the address of a database, as in `postgres://user:password@host:5432/database`.
Words: connect, connection string, database url, dsn, open, login, sql, tls, ssl

This only reads the text. The first statement opens a connection, and later ones use it again. Add `?sslmode=verify-full` when the server is on another machine, because nothing is encrypted without it.

```duoryn
use postgres

fn main() {
    let db = postgresAt("postgres://ada@db.example.org/shop?sslmode=verify-full")?
    print(db.host + " port " + intText(db.port) + ", database " + db.database)
    print(intText(db.connections) + " connections, " + intText(db.timeoutMillis) + " ms")
}
```

```output
db.example.org port 5432, database shop
16 connections, 10000 ms
```

Change a field afterwards, such as `db.timeoutMillis = 3000` on a `var`. In a password, write `%2F` for `/`, `%40` for `@` and `%25` for `%`.

```duoryn stops
use postgres

fn main() {
    let db = postgresAt("postgres://ada:tea/cake@localhost/shop")?
    print(db.host)
}
```

```output
main.duo:4: the postgres URL has a / in front of its @, write it as %2F in a password
```

A server with many requests reads the address once, in a constant.

```duoryn check
use http
use postgres

const DB: Result<Postgres> uses env = shopDatabase()

fn shopDatabase() -> Result<Postgres> uses env { return postgresAt(environment("DATABASE_URL")?) }

fn customers() -> Result<Text> uses env, connect, files, clock, random {
    return Ok(pgValue(pgQuery(DB?, "select count(*) as n from customers", [])?, 0, "n").getOr("0"))
}

fn handle(_req: Request) -> Response uses env, connect, files, clock, random, console {
    match customers() {
        Ok(count) { return Response { body: count + " customers" } }
        Err(reason) {
            eprint(reason)
            return Response { status: 500, body: "try again later" }
        }
    }
}

fn main() uses net, env, connect, files, clock, random, console {
    listen(8080)?
    serveHttp(handle, 8)
}
```

## Read rows

Values never belong into the text of a statement. Write `$1`, `$2` and so on, and give the values in the list behind it. A value is `Some(text)`, also for a number, or `None` for NULL. So nobody can change your statement with a name such as `'; drop table customers`.

### pgSelect
Read rows as a list of records.
Words: select, query, fetch rows, read table, sql, map to struct, find

Each field takes the column with its name. Other columns are left out.

| Column | Field |
| --- | --- |
| `integer`, `bigint` | `Int` |
| `double precision` | `Float` |
| `boolean` | `Bool` |
| `json`, `jsonb` | A record or a list |
| Everything else, such as `text`, `numeric`, `date` and `timestamptz` | `Text` |
| A column that can hold NULL | An `Option`, such as `Option<Text>` |

```duoryn check
use postgres

record Customer { id: Int, name: Text, phone: Option<Text> }

fn main() uses env, connect, files, clock, random, console {
    let db = postgresAt(environment("DATABASE_URL")?)?
    let city = "Paris"
    let customers = pgSelect<Customer>(db, "select id, name, phone from customers where city = $1 order by name", [Some(city)])?
    for c in customers { print(intText(c.id) + " " + c.name + " " + c.phone.getOr("no phone")) }
}
```

One row is a list with one item, and no row is an empty list.

```duoryn check
use postgres

record Customer { id: Int, name: Text }

fn main() uses env, connect, files, clock, random, console {
    let db = postgresAt(environment("DATABASE_URL")?)?
    let found = pgSelect<Customer>(db, "select id, name from customers where id = $1", [Some("17")])?
    if found.len == 0 { print("no such customer") } else { print(found[0].name) }
}
```

### pgValue
Get one value of an answer by its row and the name of its column.
Words: cell, field, column, scalar, single value, count

It works on the answer of `pgQuery`, `pgQueryOn` and `pgQueryAll`. Rows count from 0. The value is a text, and `None` stands for NULL, for a row that is not there and for an unknown column.

```duoryn check
use postgres

fn main() uses env, connect, files, clock, random, console {
    let db = postgresAt(environment("DATABASE_URL")?)?
    let answer = pgQuery(db, "select count(*) as orders, max(total) as highest from orders", [])?
    print(pgValue(answer, 0, "orders").getOr("0") + " orders")
    print("highest: " + pgValue(answer, 0, "highest").getOr("none"))
}
```

### pgRecords
Turn an answer that you already have into records.
Words: convert rows, map rows, to struct, rows to list

For a single statement `pgSelect` is shorter. Use this one for the answers of `pgQueryAll`, or for an `insert` with `returning`, where you also want `affected`. It takes the `Result` itself, so there is no `?` behind `pgQuery`.

```duoryn check
use postgres

record Order { id: Int, product: Text }

fn main() uses env, connect, files, clock, random, console {
    let db = postgresAt(environment("DATABASE_URL")?)?
    let answer = pgQuery(db, "insert into orders (product) values ($1), ($2) returning id, product", [Some("tea"), Some("cup")])
    for order in pgRecords<Order>(answer)? { print("order " + intText(order.id) + ": " + order.product) }
}
```

In a test you can write the answer yourself and need no server.

```duoryn
use postgres

record Order { id: Int, product: Text }

fn main() {
    // The type 20 stands for bigint and 25 for text.
    let answer = Rows { columns: ["id", "product"], types: [20, 25], rows: [[Some("7"), Some("tea")]] }
    print(toJson(pgRecords<Order>(Ok(answer))?))
}
```

```output
[{"id":7,"product":"tea"}]
```

## Change rows

### pgQuery
Run one statement, such as an insert, an update or a delete.
Words: execute, exec, insert, update, delete, create table, sql, statement, parameter, injection

`affected` counts the rows that the statement has changed. An error of the server starts with its code of five characters, such as `23505` for a value that has to be unique and is there already.

```duoryn check
use postgres

fn main() uses env, connect, files, clock, random, console {
    let db = postgresAt(environment("DATABASE_URL")?)?
    match pgQuery(db, "insert into customers (name, phone) values ($1, $2)", [Some("Ada"), None]) {
        Ok(answer) { print(intText(answer.affected) + " added") }
        Err(reason) { print(if reason.startsWith("23505") { "this customer exists already" } else { reason }) }
    }
    let raised = pgQuery(db, "update products set price = price + $1 where kind = $2", [Some(intText(5)), Some("tea")])?
    print(intText(raised.affected) + " prices changed")
}
```

It runs a single statement. A `begin` here is an error, because the next `pgQuery` can use another connection. Use `pgBegin` instead.

### pgQueryAll, pgStatement
Send several statements at once and save the time of the way between them.
Words: batch, pipeline, many queries, round trip, several statements, bulk

`pgStatement` holds one statement with its values. The answers have the same order. Each statement counts for itself: when one fails, the others stay. If all of them have to succeed together, use a transaction.

```duoryn check
use postgres

record Bill { number: Text, cents: Int }

fn main() uses env, connect, files, clock, random, console {
    let db = postgresAt(environment("DATABASE_URL")?)?
    let customer = Some("17")
    let answers = pgQueryAll(db, [pgStatement("select name from customers where id = $1", [customer]), pgStatement("select number, cents from bills where customer = $1", [customer])])
    print(pgValue(answers[0]?, 0, "name").getOr("unknown"))
    for bill in pgRecords<Bill>(answers[1])? { print(bill.number + " " + intText(bill.cents)) }
}
```

## Transactions

A transaction is a group of statements that count together or not at all. It needs one connection for all of them.

### pgBegin, pgFinish
Borrow a connection for a transaction, and give it back.
Words: begin, commit, rollback, transaction, atomic, transfer, lock

`pgBegin` only borrows the connection. The statement `begin` starts the transaction and `commit` keeps the changes. `pgFinish` rolls back whatever has no `commit`. Put the steps into a function of their own, as here: then `pgFinish` also runs when one of them fails.

```duoryn check
use postgres

fn main() uses env, connect, files, clock, random, console {
    let db = postgresAt(environment("DATABASE_URL")?)?
    let id = pgBegin(db)?
    let result = move(id, db, "Ada", "Bo", 500)
    pgFinish(id, db)
    match result {
        Ok(_done) { print("done") }
        Err(reason) { print("nothing has changed: " + reason) }
    }
}

fn move(id: Int, db: Postgres, from: Text, to: Text, cents: Int) -> Result<Bool> uses connect, files, clock, random {
    let amount = Some(intText(cents))
    pgQueryOn(id, db, "begin", [])?
    let taken = pgQueryOn(id, db, "update accounts set cents = cents - $1 where name = $2 and cents >= $1", [amount, Some(from)])?
    if taken.affected != 1 { return Err("not enough money") }
    let given = pgQueryOn(id, db, "update accounts set cents = cents + $1 where name = $2", [amount, Some(to)])?
    if given.affected != 1 { return Err("unknown account") }
    pgQueryOn(id, db, "commit", [])?
    return Ok(true)
}
```

When two transactions get into each other's way, the server ends one of them with `40001` or `40P01`. Run the whole transaction again then.

### pgQueryOn
Run one statement on the connection of a transaction.
Words: execute in transaction, begin, commit, insert, update

The first value is the number from `pgBegin`. A plain `pgQuery` in between would use another connection and so would not belong to the transaction.

```duoryn check
use postgres

fn main() uses env, connect, files, clock, random, console {
    let db = postgresAt(environment("DATABASE_URL")?)?
    let id = pgBegin(db)?
    let result = clear(id, db)
    pgFinish(id, db)
    print(intText(result?) + " old carts deleted")
}

fn clear(id: Int, db: Postgres) -> Result<Int> uses connect, files, clock, random {
    pgQueryOn(id, db, "begin", [])?
    pgQueryOn(id, db, "delete from cart_lines where cart in (select id from carts where old)", [])?
    let carts = pgQueryOn(id, db, "delete from carts where old", [])?
    pgQueryOn(id, db, "commit", [])?
    return Ok(carts.affected)
}
```

### pgSelectOn
Read rows as records within a transaction.
Words: select for update, lock row, read in transaction

`for update` keeps others from changing the row until the transaction ends.

```duoryn check
use postgres

record Product { name: Text, stock: Int }

fn main() uses env, connect, files, clock, random, console {
    let db = postgresAt(environment("DATABASE_URL")?)?
    let id = pgBegin(db)?
    let result = sell(id, db, "7")
    pgFinish(id, db)
    print("sold: " + result?)
}

fn sell(id: Int, db: Postgres, product: Text) -> Result<Text> uses connect, files, clock, random {
    pgQueryOn(id, db, "begin", [])?
    let found = pgSelectOn<Product>(id, db, "select name, stock from products where id = $1 for update", [Some(product)])?
    if found.len == 0 || found[0].stock == 0 { return Err("sold out") }
    pgQueryOn(id, db, "update products set stock = stock - 1 where id = $1", [Some(product)])?
    pgQueryOn(id, db, "commit", [])?
    return Ok(found[0].name)
}
```
