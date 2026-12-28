---
title: MySQL and MariaDB
group: Databases and storage
summary: Read and change the tables of a MySQL or MariaDB database, with records for the rows.
module: mysql
guide: MySQL and MariaDB
---

The module `mysql` speaks to MySQL 8.4, MariaDB 11 and later versions by itself, no other library is needed. The examples need a running server. They expect its address in the variable `DATABASE_URL` of the environment, so that no password stands in the program.

| You want | Use |
| --- | --- |
| Rows as records | `mysqlSelect` |
| Insert, update, delete | `mysqlQuery` |
| Several changes, all or none | `mysqlBegin`, `mysqlQueryOn`, `mysqlFinish` |

The functions work like those for [PostgreSQL](/docs/libraries/postgres). Only the values are written in another way: here every value is a `?`.

## Connect

### mysqlAt
Read the address of a database, as in `mysql://user:password@host:3306/database`.
Words: connect, connection string, database url, dsn, mariadb, login, sql, tls, ssl

This only reads the text. The first statement opens a connection, and later ones use it again. A server on another machine needs TLS with a certificate for its name, without any setting. Name an authority of your own with `?roots=/etc/app/ca.pem`.

```duoryn
use mysql

fn main() {
    let db = mysqlAt("mysql://ada@db.example.org/shop")?
    print(db.host + " port " + intText(db.port) + ", database " + db.database)
    print(db.connections, "connections,", db.timeoutMillis, "ms")
}
```

```output
db.example.org port 3306, database shop
16 connections, 10000 ms
```

Change a field afterwards, such as `db.timeoutMillis = 3000` on a `var`. In a password, write `%2F` for `/`, `%40` for `@` and `%25` for `%`. A server with many requests reads the address once, in a constant.

```duoryn check
use http
use mysql

const DB: Result<MySql> uses env = shopDatabase()

fn shopDatabase() -> Result<MySql> uses env { return mysqlAt(environment("DATABASE_URL")?) }

fn customers() -> Result<Text> uses env, connect, files, clock, random {
    return Ok(mysqlValue(mysqlQuery(DB?, "select count(*) as n from customers", [])?, 0, "n").getOr("0"))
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

```edges
> mysqlAt("mysql://ada@localhost")?.port
# Without a port it is 3306.
= 3306
> mysqlAt("mariadb://ada@localhost/shop")?.database
= "shop"
> mysqlAt("mysql://ada:tea%2Fcake@localhost/shop")?.password
= "tea/cake"
> mysqlAt("mysql://ada@/shop?socket=/run/mysqld/mysqld.sock")?.host
# A local socket.
= "unix:/run/mysqld/mysqld.sock"
> mysqlAt("mysql://ada@db.example.org/shop")?.security
# TLS for every host but this machine.
= "auto"
> mysqlAt("")
= Err("expected a URL that starts with mysql:// or mariadb://, found something else")
> mysqlAt("postgres://ada@localhost/shop")
= Err("expected a URL that starts with mysql:// or mariadb://, found \"postgres:\"")
> mysqlAt("mysql://localhost/shop")
= Err("the mysql URL names no user, expected mysql://user:password@host:3306/database")
> mysqlAt("mysql://ada:tea/cake@localhost/shop")
= Err("the mysql URL has a / or a ? in front of its @, write them as %2F and %3F in a password")
> mysqlAt("mysql://ada:50%@localhost/shop")
= Err("a % in the mysql URL stands in front of two hexadecimal digits, write %25 for the character itself")
> mysqlAt("mysql://ada@localhost/shop?security=on")
= Err("expected the security auto, verify-full, verify-ca or disable, found \"on\"")
> mysqlAt("mysql://ada@localhost/shop?timeout=5")
# Change the field `timeoutMillis` of the record for this.
= Err("unknown option \"timeout\" in the mysql URL, there are socket, security and roots")
```

## Read rows

Values never belong into the text of a statement. Write a `?` for each of them, and give the values in the list behind it, in the same order. A value is `Some(text)`, also for a number, or `None` for NULL. So nobody can change your statement with a name such as `'; drop table customers`.

### mysqlSelect
Read rows as a list of records.
Words: select, query, fetch rows, read table, sql, map to struct, find

Each field takes the column with its name. Other columns are left out.

| Column | Field |
| --- | --- |
| `int`, `bigint` and other whole numbers | `Int` |
| `tinyint(1)`, `boolean` | `Bool` |
| `float`, `double` | `Float` |
| `decimal` | `Decimal` or `Text` |
| `json` of MySQL | A record or a list |
| Text, dates and times, such as `2026-12-27 10:30:00` in UTC | `Text` |
| `blob`, `binary` | `Text` with Base64 |
| A column that can hold NULL | An `Option`, such as `Option<Text>` |

```duoryn check
use mysql

record Customer { id: Int, name: Text, phone: Option<Text> }

fn main() uses env, connect, files, clock, random, console {
    let db = mysqlAt(environment("DATABASE_URL")?)?
    let city = "Paris"
    let customers = mysqlSelect<Customer>(db, "select id, name, phone from customers where city = ? order by name", [Some(city)])?
    for c in customers { print(c.id, c.name, c.phone.getOr("no phone")) }
}
```

One row is a list with one item, and no row is an empty list. Ask for its length before you take the first one.

```edges
uses connect, files, clock, random
record Customer { id: Int, name: Text }
var db = mysqlAt("mysql://ada@127.0.0.1:1/shop")?
> mysqlSelect<Customer>(db, "select id, name from customers", [])
# No server answers at this address.
= Err("connection refused: 127.0.0.1:1")
> mysqlSelect(db, "select id, name from customers", [])
# Name the record between `<` and `>`.
x E212  nothing tells the type T of mysqlSelect, write mysqlSelect<Type>(...)
> mysqlSelect<Customer>(db, "select id, name from customers where id = ?", ["17"])
# Each value is `Some(text)` or `None`.
x E206  wrong arguments to mysqlSelect: got (MySql, Text, List<Text>), it is declared as fn mysqlSelect<T>(db: MySql, sql: Text, values: List<Option<Text>>) -> Result<List<T>>
> mysqlSelect<Customer>(db, "select id, name from customers where id = ?", [Some(17)])
# A number becomes a text first, as in `Some(intText(17))`.
x E206  wrong arguments to mysqlSelect: got (MySql, Text, List<Option<Int>>), it is declared as fn mysqlSelect<T>(db: MySql, sql: Text, values: List<Option<Text>>) -> Result<List<T>>
> db.timeoutMillis = 0
  mysqlSelect<Customer>(db, "select id, name from customers", [])
= Err("expected timeoutMillis from 1 to 3600000, found 0")
> db.connections = 0
  mysqlSelect<Customer>(db, "select id, name from customers", [])
= Err("expected at least 1 in connections, found 0")
> db.security = "on"
  mysqlSelect<Customer>(db, "select id, name from customers", [])
= Err("expected the security auto, verify-full, verify-ca or disable, found \"on\"")
```

### mysqlValue
Get one value of an answer by its row and the name of its column.
Words: cell, field, column, scalar, single value, count

It works on the answer of `mysqlQuery` and `mysqlQueryOn`. Rows count from 0. The value is a text, and `None` stands for NULL, for a row that is not there and for an unknown column.

```duoryn check
use mysql

fn main() uses env, connect, files, clock, random, console {
    let db = mysqlAt(environment("DATABASE_URL")?)?
    let answer = mysqlQuery(db, "select count(*) as orders, max(total) as highest from orders", [])?
    print(mysqlValue(answer, 0, "orders").getOr("0") + " orders")
    print("highest: " + mysqlValue(answer, 0, "highest").getOr("none"))
}
```

```edges
let answer = MySqlRows { columns: ["name", "phone"], rows: [[Some("Ada"), None], [Some("Bo"), Some("")]] }
> mysqlValue(answer, 0, "name")
= Some("Ada")
> mysqlValue(answer, 0, "phone")
# NULL
= None
> mysqlValue(answer, 1, "phone")
# An empty text is not NULL.
= Some("")
> mysqlValue(answer, 2, "name")
# There are two rows, 0 and 1.
= None
> mysqlValue(answer, -1, "name")
= None
> mysqlValue(answer, 0, "Name")
# A misspelled column gives `None` as well. Upper and lower case count.
= None
> mysqlValue(MySqlRows {}, 0, "name")
= None
> mysqlValue(answer, 0, 0)
x E206  wrong arguments to mysqlValue: got (MySqlRows, Int, Int), it is declared as fn mysqlValue(r: MySqlRows, row: Int, column: Text) -> Option<Text>, intText(n) makes a Text
```

## Change rows

### mysqlQuery
Run one statement, such as an insert, an update or a delete.
Words: execute, exec, insert, update, delete, create table, auto_increment, last insert id, sql, injection

`affected` counts the rows that were added, deleted, or found by an update. `lastId` is the first number that `AUTO_INCREMENT` has given. An error of the server starts with its number, such as `1062` for a value that has to be unique and is there already.

```duoryn check
use mysql

fn main() uses env, connect, files, clock, random, console {
    let db = mysqlAt(environment("DATABASE_URL")?)?
    match mysqlQuery(db, "insert into customers (name, phone) values (?, ?)", [Some("Ada"), None]) {
        Ok(answer) { print("customer", answer.lastId) }
        Err(reason) { print(if reason.startsWith("1062 ") { "this customer exists already" } else { reason }) }
    }
    let raised = mysqlQuery(db, "update products set price = price + ? where kind = ?", [Some(intText(5)), Some("tea")])?
    print(raised.affected, "prices changed")
}
```

It runs a single statement. A `begin` here is an error, because the next `mysqlQuery` can use another connection. Use `mysqlBegin` instead.

```edges
uses net, connect, files, clock, random
var db = mysqlAt("mysql://ada@127.0.0.1:1/shop")?
> mysqlQuery(db, "delete from carts", [])
= Err("connection refused: 127.0.0.1:1")
> mysqlQuery(db, "delete from carts")
# The list of the values stays, also when it is empty.
x E206  wrong arguments to mysqlQuery: got (MySql, Text), it is declared as fn mysqlQuery(db: MySql, sql: Text, values: List<Option<Text>>) -> Result<MySqlRows>
> mysqlQuery(db, "update carts set count = ?", [Some(3)])
x E206  wrong arguments to mysqlQuery: got (MySql, Text, List<Option<Int>>), it is declared as fn mysqlQuery(db: MySql, sql: Text, values: List<Option<Text>>) -> Result<MySqlRows>
> mysqlQuery("mysql://ada@127.0.0.1:1/shop", "delete from carts", [])
# `mysqlAt(...)?` reads the address first.
x E206  wrong arguments to mysqlQuery: got (Text, Text, List<Option<Text>>), it is declared as fn mysqlQuery(db: MySql, sql: Text, values: List<Option<Text>>) -> Result<MySqlRows>
> let _silent = openListener("unix:silent.sock", 0)?
  db.host = "unix:silent.sock"
  db.timeoutMillis = 50
  mysqlQuery(db, "delete from carts", [])
# This server takes the connection and never answers.
= Err("timed out after 50 ms: silent.sock")
```

## Transactions

A transaction is a group of statements that count together or not at all. It needs one connection for all of them.

### mysqlBegin, mysqlFinish
Borrow a connection for a transaction, and give it back.
Words: begin, commit, rollback, transaction, atomic, transfer, lock

`mysqlBegin` only borrows the connection. The statement `begin` starts the transaction and `commit` keeps the changes. `mysqlFinish` rolls back whatever has no `commit`. Put the steps into a function of their own, as here: then `mysqlFinish` also runs when one of them fails.

A table from `create temporary table` and a lock from `get_lock` stay on the connection, and the next caller finds them there. Remove them before `mysqlFinish`.

```duoryn check
use mysql

fn main() uses env, connect, files, clock, random, console {
    let db = mysqlAt(environment("DATABASE_URL")?)?
    let id = mysqlBegin(db)?
    let result = move(id, db, "Ada", "Bo", 500)
    mysqlFinish(id, db)
    match result {
        Ok(_done) { print("done") }
        Err(reason) { print("nothing has changed: " + reason) }
    }
}

fn move(id: Int, db: MySql, from: Text, to: Text, cents: Int) -> Result<Bool> uses connect, files, clock, random {
    let amount = Some(intText(cents))
    mysqlQueryOn(id, db, "begin", [])?
    let taken = mysqlQueryOn(id, db, "update accounts set cents = cents - ? where name = ? and cents >= ?", [amount, Some(from), amount])?
    if taken.affected != 1 { return Err("not enough money") }
    let given = mysqlQueryOn(id, db, "update accounts set cents = cents + ? where name = ?", [amount, Some(to)])?
    if given.affected != 1 { return Err("unknown account") }
    mysqlQueryOn(id, db, "commit", [])?
    return Ok(true)
}
```

When two transactions wait for each other, the server ends one of them with the error `1213`. Then every statement but `rollback` fails, so nothing runs outside of the transaction. Run the whole transaction again. Statements such as `create table` end a transaction and keep what it has done so far, so leave them out.

```edges
uses connect, clock, files, random
let db = mysqlAt("mysql://ada@127.0.0.1:1/shop")?
> mysqlBegin(db)
= Err("connection refused: 127.0.0.1:1")
> mysqlFinish(999, db)
# There is no such connection, so nothing went back.
= false
> mysqlBegin()
x E206  wrong arguments to mysqlBegin: got (), it is declared as fn mysqlBegin(db: MySql) -> Result<Int>
> mysqlFinish(1)
x E206  wrong arguments to mysqlFinish: got (Int), it is declared as fn mysqlFinish(id: Int, db: MySql) -> Bool
```

### mysqlQueryOn, mysqlSelectOn
Run a statement on a connection from `mysqlBegin`, as an answer or as records.
Words: transaction, statement, select for update, same connection

They work like `mysqlQuery` and `mysqlSelect` and take the number of the connection first. `for update` keeps the rows that you read from changing until the end of your transaction.

```duoryn check
use mysql

record Stock { left: Int }

fn reserve(id: Int, db: MySql, product: Text) -> Result<Bool> uses connect, files, clock, random {
    mysqlQueryOn(id, db, "begin", [])?
    let found = mysqlSelectOn<Stock>(id, db, "select `left` from stock where product = ? for update", [Some(product)])?
    if found.len == 0 || found[0].left == 0 { return Ok(false) }
    mysqlQueryOn(id, db, "update stock set `left` = `left` - 1 where product = ?", [Some(product)])?
    mysqlQueryOn(id, db, "commit", [])?
    return Ok(true)
}

fn main() uses env, connect, files, clock, random, console {
    let db = mysqlAt(environment("DATABASE_URL")?)?
    let id = mysqlBegin(db)?
    let result = reserve(id, db, "tea")
    mysqlFinish(id, db)
    print(if result? { "reserved" } else { "sold out" })
}
```

```edges
uses connect, files, clock, random
record Stock { left: Int }
let db = mysqlAt("mysql://ada@127.0.0.1:1/shop")?
> mysqlQueryOn(999, db, "begin", [])
# The number comes from `mysqlBegin`.
= Err("connection is not open: 127.0.0.1:1")
> mysqlSelectOn<Stock>(999, db, "select 1 as `left`", [])
= Err("connection is not open: 127.0.0.1:1")
> mysqlQueryOn(db, "begin", [])
# The number of the connection comes first.
x E206  mysqlQueryOn takes 4 values, found 3, it is declared as fn mysqlQueryOn(id: Int, db: MySql, sql: Text, values: List<Option<Text>>) -> Result<MySqlRows>
```
