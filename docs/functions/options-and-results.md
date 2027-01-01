---
title: Options and results
group: Values
summary: Handle a value that can be missing and work that can fail, and name the cases of an enum.
from: Options, results and enums
---

An `Option<T>` is a value that can be missing, such as the result of a search. A `Result<T>` is the outcome of work that can fail, with a text that says why. The `T` stands for the type of the value, for example `Option<Int>`.

| You want | Use |
| --- | --- |
| Handle both cases | `match` |
| Take another value instead | `getOr(other)` |
| Pass the failure on to the caller | `?` |
| Only ask | `isSome()`, `isNone()`, `isOk()`, `isErr()` |

The compiler does not let you use the value before you have done one of these.

## A value that can be missing

### Some, None
Make an Option with a value, or one without.
Words: null, nil, nullptr, optional, nullopt, missing, maybe, no value, return nothing, undefined

`None` needs its type where nothing else tells it: `None<Int>()`.

```duoryn
record Guest { name: Text, table: Option<Int> }

fn main() {
    for guest in [Guest { name: "Ada", table: Some(4) }, Guest { name: "Bo", table: None }] {
        match guest.table {
            Some(number) { print(guest.name, "sits at table", number) }
            None { print(guest.name + " has no table") }
        }
    }
}
```

```output
Ada sits at table 4
Bo has no table
```

```edges
> Some("")
# An empty text is a value and not missing.
= Some("")
> None<Int>()
= None
> let age: Option<Int> = None
  age
= None
> let nothing = None
  nothing
x E206  None needs its type here, such as None<Int>()
> let age: Option<Int> = 5
  age
x E206  type mismatch: expected Option<Int>, got Int, wrap the value in Some(...)
> let age: Int = None
  age
# Only an Option can be `None`. Its type is `Option<Int>`.
x E206  type mismatch: expected Int, got None
> Some(5) + 1
x E206  type mismatch: expected Int, got Option<Int>, take the Option apart with match or getOr(value)
> Some(5) == Some(5)
= true
> toJson([Some(5), None])
# In JSON a missing value is `null`.
= "[5,null]"
> null
x E205  unknown variable: null, Duoryn has None<T>()
```

### isSome, isNone
Ask whether there is a value, without taking it.
Words: has value, has_value, is null, is empty, exists, check for null, == null

When you need the value as well, `match` is shorter.

```duoryn
fn main() {
    let names = ["Ada", "Bo"]
    print(names.find(name => name == "Bo").isSome())
    print(names.find(name => name == "Zoe").isNone())
}
```

```output
true
true
```

```edges
let names = ["Ada", ""]
> names.find(name => name == "").isSome()
# The empty text was found, so there is a value.
= true
> names.find(name => name == "Zoe").isSome()
= false
> names.find(name => name == "Ada") != None
# The same question as `isSome()`.
= true
> names.find(name => name == "Ada") != null
x E205  unknown variable: null, Duoryn has None<T>()
> if names.find(name => name == "Ada") { print("found") }
  1
# Write `.isSome()` behind it.
x E206  type mismatch: expected Bool, got Option<Text>, take the Option apart with match or getOr(value), a condition compares, such as text != ""
> "".isNone()
# A Text is always there. Compare with `== ""`.
x E205  wrong arguments to isNone: got (Text), write option.isNone() -> Bool
> parseInt("x").isNone()
# A Result has `isErr()`.
x E205  wrong arguments to isNone: got (Result<Int>), write option.isNone() -> Bool
```

## Work that can fail

### Ok, Err
End a function with its result, or with the reason why it failed.
Words: error, exception, throw, raise, return error, fail, success, error message

Write into the reason what you expected and what was there. `?` behind a call passes its error on.

```duoryn
fn age(text: Text) -> Result<Int> {
    let years = parseInt(text)?
    if years < 0 || years > 130 { return Err("expected an age from 0 to 130, found " + text) }
    return Ok(years)
}

fn main() {
    for text in ["36", "360", "old"] {
        match age(text) {
            Ok(years) { print(years) }
            Err(reason) { print(reason) }
        }
    }
}
```

```output
36
expected an age from 0 to 130, found 360
expected an Int, found "old"
```

A Result that nobody looks at is an error of the compiler. When a failure does not matter, say so with `let _ = age(text)`.

```edges
fn age(text: Text) -> Result<Int> {
    let years = parseInt(text)?
    if years < 0 || years > 130 { return Err("expected an age from 0 to 130, found " + text) }
    return Ok(years)
}
> age("130")
= Ok(130)
> age("131")
= Err("expected an age from 0 to 130, found 131")
> age("")
# This reason comes from `parseInt`, the `?` passed it on.
= Err("expected an Int, found \"\"")
> age("131")?
# In `main` the program stops with the reason.
! expected an age from 0 to 130, found 131
> age("36") + 1
x E206  type mismatch: expected Int, got Result<Int>, a ? behind the call passes its failure on, getOr(value) replaces it and match handles it
> age("36")
  1
x E502  nothing looks at this Result, so a failure would go unnoticed, use match, or ? to pass it on, or let _ = to ignore it
> let _ = age("old")
  1
= 1
> age("36") == Ok(36)
= true
> age("131") == Err("too old")
# Two failures are equal when their reasons are.
= false
> let problem = Err("too old")
  problem
# Write `Err<Int>("too old")`.
x E209  use Err<T>(message) outside a Result function
> Err<Int>(5)
# The reason is always a text.
x E206  type mismatch: expected Text, got Int, intText(n) makes a Text
```

### isOk, isErr
Ask whether something went well, without looking at the value or the reason.
Words: success, failed, is_ok, is_err, check for error, succeeded, valid

```duoryn
fn main() {
    let inputs = ["12", "x", "7"]
    print(inputs.count(input => parseInt(input).isOk()))
    if parseInt("x").isErr() { print("not a number") }
}
```

```output
2
not a number
```

```edges
> parseInt("12").isOk()
= true
> parseInt("").isErr()
= true
> let input = parseInt("12")
  if input.isOk() { print(input + 1) }
  1
# Asking does not take the value out. Use `match` for both.
x E206  type mismatch: expected Int, got Result<Int>, input in line 2 is a Result, write ? behind parseInt(...) there, or take it apart with match
> if parseInt("12") { print("a number") }
  1
x E206  type mismatch: expected Bool, got Result<Int>, a ? behind the call passes its failure on, getOr(value) replaces it and match handles it, a condition compares, such as n != 0
> Some(5).isOk()
# An Option has `isSome()`.
x E205  wrong arguments to isOk: got (Option<Int>), write result.isOk() -> Bool
```

## For both

### getOr
Take the value, or another one when it is missing or the work has failed.
Words: default value, unwrap_or, value_or, fallback, or else, ??, ?:, otherwise

The other value is worked out only when it is needed. The reason of a failure is lost, so use `match` when somebody has to see it.

```duoryn
fn main() {
    let port = parseInt("not set").getOr(8080)
    print(port)
    let cities = ["Rome", "Oslo"]
    print(cities.find(city => city.startsWith("P")).getOr("no city"))
}
```

```output
8080
no city
```

```edges
> parseInt("x").getOr(0)
= 0
> parseInt("7").getOr(1 / 0)
# Nobody needs the other value, so it is not worked out.
= 7
> parseInt("x").getOr(1 / 0)
! division by zero
> parseInt("x").getOr("none")
# The other value has the same type.
x E206  type mismatch: expected Int, got Text, parseInt(text) reads a number
> Some("").getOr("empty")
# An empty text is a value.
= ""
> None<Text>().getOr("empty")
= "empty"
> parseInt("x").getOr(parseInt("8").getOr(0))
= 8
> (5).getOr(0)
# An Int cannot be missing.
x E205  wrong arguments to getOr: got (Int, Int), write m.getOr(key: K, other: V) -> V or option.getOr(other: T) -> T or result.getOr(other: T) -> T
> let n = parseInt("x").getOr()
  n
x E104  expected a value, found )
```

### map
Change the value inside, and leave a missing one or an error as it is.
Words: transform, then, and_then, fmap, optional chaining, ?., apply to value

It saves a `match` with an arm that only passes the failure on. The name in front of `=>` stands for the value.

```duoryn
record User { name: Text, age: Int }

fn main() {
    let users = [User { name: "Ada", age: 36 }]
    for name in ["Ada", "Zoe"] {
        let age = users.find(user => user.name == name).map(user => user.age)
        print(name, age.getOr(-1))
    }
    print(parseInt("20").map(n => n * 2).getOr(0))
}
```

```output
Ada 36
Zoe -1
40
```

```edges
> Some(5).map(n => n + 1)
= Some(6)
> None<Int>().map(n => n + 1)
= None
> Some("tea").map(t => t.len)
# The value inside can become one of another type.
= Some(3)
> parseInt("x").map(n => n + 1).isErr()
# The error stays.
= true
```

## The names of an enum

An enum is a type with a fixed set of cases, such as `enum Size { Small Medium Large }`. See [Records and enums](/docs/syntax/records-and-enums).

### name
Get the name of the case as a text.
Words: enum to string, print an enum, to_string, variant name, show

It has no parentheses. `print` needs this text, because it does not take an enum.

```duoryn
enum Size { Small Medium Large }

fn main() {
    let size = Size.Medium
    print(size.name)
}
```

```output
Medium
```

```edges
enum Size { Small Medium Large as "XL" }
enum Shape { Circle(radius: Float) Empty }
let size = Size.Medium
> size.name
= "Medium"
> Size.Large.name
# The text behind `as` counts only in JSON.
= "Large"
> toJson(Size.Large)
= "\"XL\""
> Shape.Circle(2.0).name
# The values inside are left out.
= "Circle"
> size.name()
# Leave out the parentheses.
x E205  wrong arguments to name: got (Size), write color.name -> Text
> print(size)
  1
x E206  print cannot show a value of the enum Size, write print(size.name) for its variant
> "size: " + size
# Write `"size: " + size.name`.
x E206  type mismatch: expected Text, got Size, toJson(value) makes a Text
> size.name == "medium"
= false
> size == Size.Medium
# To compare, nobody needs the name.
= true
```

### from
Find the case of an enum by its name.
Words: string to enum, parse an enum, valueOf, from string, convert text to enum
Form: `ENUM.from(TEXT)`

The result is an `Option`, because there may be no case with this name. Capital and small letters count. It works only for an enum in which no case carries values.

```duoryn
enum Size { Small Medium Large }

fn main() {
    for word in ["Large", "large"] {
        match Size.from(word) {
            Some(size) { print("found " + size.name) }
            None { print("no size " + quoted(word)) }
        }
    }
}
```

```output
found Large
no size "large"
```

```edges
enum Size { Small Medium Large as "XL" }
enum Shape { Circle(radius: Float) Empty }
> Size.from("Small")
= Some("Small")
> Size.from("small")
= None
> Size.from(" Small")
= None
> Size.from("")
= None
> Size.from("XL")
# The text behind `as` counts only in JSON.
= None
> Size.from("Huge").getOr(Size.Small).name
= "Small"
> Size.from("Small") == Size.Small
# Write `== Some(Size.Small)`.
x E206  type mismatch: expected Option<Size>, got Size, wrap the value in Some(...)
> Size.from(1)
x E206  type mismatch: expected Text, got Int, intText(n) makes a Text
> Shape.from("Empty")
# One of its cases carries a value, so there is no `from`.
x E210  Shape.from needs an enum without values, compare the text and write Shape.Circle(radius: Float)
```

### all
Get a list of all cases of an enum.
Words: enum values, iterate over an enum, values(), Object.values, list of options, all cases, CaseIterable, menu
Form: `ENUM.all`

It has no parentheses. The cases stand in the order in which you have written them. So a menu or a check of every case gets a new case by itself. It works only for an enum in which no case carries values.

```duoryn
enum Size { Small Medium Large }

fn main() {
    print(Size.all.map(size => size.name).join(", "))
    for i, size in Size.all { print(i + 1, size.name) }
}
```

```output
Small, Medium, Large
1 Small
2 Medium
3 Large
```

```edges
enum Size { Small Medium Large as "XL" }
enum Shape { Circle(radius: Float) Empty }
> Size.all
= ["Small","Medium","XL"]
> Size.all.len
= 3
> Size.all[0] == Size.Small
= true
> Size.all()
x E100  expected a comma or ) behind an argument, found (
> Shape.all
x E210  Shape.all needs an enum without values, because Shape.Circle(radius: Float) has many
```
