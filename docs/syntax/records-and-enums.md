---
title: Records and enums
group: Syntax
summary: Make types of your own, with named fields or with one of several forms.
from: Syntax
guide: Records and generics; Enums
programs: orders
---

## Records

### record
Make a type of your own with several named fields.
Words: struct, class, object, type, fields, data class, tuple, define a type
Form: `record NAME { FIELD: TYPE, FIELD: TYPE }`

The name starts with a capital letter. Functions stand outside of the record and take it as a parameter.

```duoryn
record Person {
    name: Text
    age: Int
}

fn describe(person: Person) -> Text {
    return person.name + ", " + intText(person.age)
}

fn main() {
    print(describe(Person { name: "Ada", age: 36 }))
}
```

```output
Ada, 36
```

```edges
record Person {
    name: Text
    age: Int
}
fn describe(person: Person) -> Text { return person.name + ", " + intText(person.age) }
fn ada() -> Person { return Person { name: "Ada", age: 36 } }
> ada().mail
x E210  unknown field mail of Person, it has name, age
> ada().Name
x E210  unknown field Name of Person, did you mean name? It has name, age
> ada().describe()
# The same as `describe(ada())`.
= "Ada, 36"
> ada() == Person { age: 36, name: "Ada" }
# Two records are equal when all fields are.
= true
> ada() < ada()
# Compare a field: `a.age < b.age`.
x E206  Person has only the operators == and !=
> print(ada())
  1
x E206  print requires Int, Bool, Float, Decimal or Text, got Person, write print(toJson(ada()))
> toJson(ada())
= "{\"name\":\"Ada\",\"age\":36}"
> record City { name: Text }
  1
# A record stands outside of all functions.
x E205  unknown variable: record
```

### NAME { }
Create a value of a record, and read or change its fields.
Words: constructor, new, create object, instance, struct literal, initialize, dot, set a field, copy
Form: `NAME { FIELD: VALUE, FIELD: VALUE }`

The fields can stand in any order. Only a record in a `var` can change. Every variable has its own value: a change of `later` never shows up in `order`.

```duoryn
record Order { item: Text, count: Int }

fn main() {
    let order = Order { item: "tea", count: 2 }
    var later = order
    later.count = 5
    print(order.count)
    print(later.count)
}
```

```output
2
5
```

```edges
record Order { item: Text, count: Int }
let order = Order { item: "tea", count: 2 }
> Order { item: "tea" }
x E210  missing field count of Order
> Order { item: "tea", count: "2" }
x E206  type mismatch: expected Int, got Text, parseInt(text) reads a number
> Order { item: "tea", count: 2, price: 5 }
x E210  unknown field price of Order, it has item, count
> Order { item: "tea", count: 2, count: 3 }
x E210  the field count stands twice
> Order("tea", 2)
x E205  Order is a record and no function, write Order { item: Text, count: Int }
> new Order { item: "tea", count: 2 }
x E205  unknown variable: new, leave out new
> Order { item = "tea", count = 2 }
x E205  Order is a record, a value is written Order { item: Text, count: Int }
> let item = "tea"
  Order { item, count: 2 }
# Write `item: item`.
x E205  Order is a record, a value is written Order { item: Text, count: Int }
> order.count = 5
  order
x E208  order cannot change, declare it with var in line 3
> var orders = [order, order]
  orders[0].count = 9
  orders
# Each place in the list has its own value.
= [{"item":"tea","count":9},{"item":"tea","count":2}]
```

### FIELD = VALUE
Give a field of a record a value that is used when nobody names one.
Words: default value, default parameter, optional field, optional argument, settings, preset
Form: `record NAME { FIELD: TYPE = VALUE }`

A parameter of a function has no such value. Pass a record when a function has many settings.

```duoryn
record Settings {
    name: Text
    port: Int = 8080
    open: Bool = true
}

fn main() {
    let shop = Settings { name: "shop" }
    let test = Settings { name: "test", port: 9000 }
    print(shop.port)
    print(test.port)
}
```

```output
8080
9000
```

```edges
record Settings {
    name: Text
    port: Int = 8080
    tags: List<Text> = []
}
> Settings { name: "shop" }
= {"name":"shop","port":8080,"tags":[]}
> Settings { name: "shop", port: 0 }
# 0 is a value like any other.
= {"name":"shop","port":0,"tags":[]}
> Settings { port: 9000 }
# `name` has no value of its own.
x E210  missing field name of Settings
> var first = Settings { name: "a" }
  first.tags.push("new")
  first.tags.len + Settings { name: "b" }.tags.len
# Every record gets a new list, so the second one is empty.
= 1
> fromJson<Settings>("{\"name\":\"shop\"}")
# A field that the JSON leaves out gets its value too.
= Ok({"name":"shop","port":8080,"tags":[]})
> fromJson<Settings>("{\"port\":80}")
= Err("missing value at /name")
```

## Enums

### enum
Make a type that is exactly one of several cases.
Words: enumeration, variant, union, tagged union, sum type, one of, state, constants
Form: `enum NAME { CASE CASE(FIELD: TYPE) }`

Write the name of the enum in front to make a value: `State.Open`. A case can carry values of its own. `match` tells the cases apart, and the compiler names the ones that you forget.

```duoryn
enum State { Open Paid(amount: Int) Cancelled }

fn label(state: State) -> Text {
    return match state {
        Open { "waiting for the money" }
        Paid(amount) { "paid " + intText(amount) }
        Cancelled { "cancelled" }
    }
}

fn main() {
    print(label(State.Open))
    print(label(State.Paid(1200)))
}
```

```output
waiting for the money
paid 1200
```

```edges
enum State { Open Paid(amount: Int) Cancelled }
let state = State.Paid(1200)
> state.name
= "Paid"
> State.Paid(5) == State.Paid(6)
# The values inside count as well.
= false
> state.amount
x E210  unknown field amount of State, an enum has only name, take its values apart with match
> match state { Paid(amount) { amount } else { 0 } }
= 1200
> match state { Open { 0 } Paid(amount) { amount } }
x E214  match of State has no arm for Cancelled, add it or else { }
> State.Paid
x E214  Paid needs its values: State.Paid(amount: Int)
> State.Open(5)
x E214  Open has no values, write State.Open
> State.Closed
x E210  unknown variant Closed of State, it has Open, Paid, Cancelled
> Open
x E205  unknown variable: Open, write State.Open
> print(State.Open)
  1
x E206  print cannot show a value of the enum State, write print(State.Open.name) for its variant or print(toJson(State.Open)) for all of it
> state == "Paid"
# Compare `state.name == "Paid"`.
x E206  type mismatch: expected State, got Text
> toJson(state)
= "{\"type\":\"Paid\",\"amount\":1200}"
```
