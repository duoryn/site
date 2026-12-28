---
title: Missing values and errors
group: Syntax
summary: Say that a value can be missing or that work can fail, and pass failures on.
from: Syntax
guide: Handling errors
programs: results
---

## Missing values and errors

### Option
A value that can be missing: `Some(value)` or `None`.
Words: null, nil, optional, nullable, nullptr, missing, maybe, undefined, no value, Some, None
Form: `Option<TYPE>`

There is no null. A type such as `Option<Text>` says that the value can be missing, and you cannot use it before you have looked. `getOr` gives another value for a missing one.

```duoryn
fn main() {
    let names = ["Ada", "Bo", "Cy"]
    match names.find(name => name.startsWith("B")) {
        Some(name) { print("found " + name) }
        None { print("nobody") }
    }
    print(names.find(name => name == "Zoe").getOr("nobody"))
}
```

```output
found Bo
nobody
```

```edges
let names = ["Ada", "Bo"]
> names.find(name => name == "Bo")
= Some("Bo")
> names.find(name => name == "Zoe")
= None
> names.find(name => name == "Bo").upper()
x E205  wrong arguments to upper: got (Option<Text>), write text.upper() -> Text, take the Option apart with match or getOr(value)
> names.find(name => name == "Bo") == "Bo"
x E206  type mismatch: expected Option<Text>, got Text, wrap the value in Some(...)
> names.find(name => name == "Zoe") == None
= true
> let found: Option<Text> = "Ada"
  found
x E206  type mismatch: expected Option<Text>, got Text, wrap the value in Some(...)
> let found: Option<Text> = null
  found
# Write `None`.
x E205  unknown variable: null, Duoryn has None<T>()
> let found: Text = None
  found
# Only an Option can be `None`.
x E206  type mismatch: expected Text, got None
> match names.find(name => name == "Bo") { Some(name) { name } }
x E214  a match of an Option has the arms Some(value) { } and None { }, found }
> if names.find(name => name == "Bo") { print("found") }
  1
x E206  type mismatch: expected Bool, got Option<Text>, take the Option apart with match or getOr(value), a condition compares, such as text != ""
> names.find(name => name == "Zoe")?
x E209  ? behind an Option needs a function that returns an Option, write getOr(value) for a missing one or take it apart with match
> Some("").isSome()
# An empty text is a value and not missing.
= true
```

### Result
The outcome of something that can fail: `Ok(value)` or `Err(reason)`.
Words: exception, error, throw, try catch, error handling, failure, errno, raise, Ok, Err
Form: `Result<TYPE>`

There are no exceptions. A function that can fail gives a `Result`, and the compiler does not let you ignore it. `match` handles both cases, and the program goes on.

```duoryn
fn half(n: Int) -> Result<Int> {
    if n % 2 != 0 { return Err(intText(n) + " is odd") }
    return Ok(n / 2)
}

fn main() {
    for n in [10, 7] {
        match half(n) {
            Ok(value) { print(value) }
            Err(reason) { print("sorry, " + reason) }
        }
    }
}
```

```output
5
sorry, 7 is odd
```

```edges
fn half(n: Int) -> Result<Int> {
    if n % 2 != 0 { return Err(intText(n) + " is odd") }
    return Ok(n / 2)
}
> half(10)
= Ok(5)
> half(7)
= Err("7 is odd")
> half(7).getOr(0)
= 0
> half(7)?
! 7 is odd
> half(10) + 1
x E206  type mismatch: expected Int, got Result<Int>, a ? behind the call passes its failure on, getOr(value) replaces it and match handles it
> half(10)
  1
x E502  nothing looks at this Result, so a failure would go unnoticed, use match, or ? to pass it on, or let _ = to ignore it
> let result = half(10)
  1
x E502  nothing looks at result, so a failure would go unnoticed, use match, or ? behind the value to pass it on, or call it _result to ignore it
> let _ = half(7)
  1
# The failure is ignored on purpose.
= 1
> half(10) == 5
x E206  type mismatch: expected Result<Int>, got Int, wrap the value in Ok(...)
> match half(7) { Ok(n) { n } }
x E214  a match of a Result has the arms Ok(value) { } and Err(reason) { }, found }
> try { half(7) }
  1
x E205  unknown variable: try, return a Result and take it apart with match
> throw "odd"
  1
x E205  unknown variable: throw, return a Result and take it apart with match
```

### ?
Take the value of a Result, or end the function with the error.
Words: question mark, propagate, unwrap, try, pass on an error, rethrow, early return
Form: `EXPRESSION?`

The function around it needs a `Result` too, because it returns the error. In `main` an error ends the program and shows the reason.

```duoryn
fn total(lines: List<Text>) -> Result<Int> {
    var sum = 0
    for line in lines { sum += parseInt(line)? }
    return Ok(sum)
}

fn main() {
    print(total(["5", "7"])?)
    match total(["5", "seven"]) {
        Ok(sum) { print(sum) }
        Err(reason) { print(reason) }
    }
}
```

```output
12
expected an Int, found "seven"
```

```duoryn stops
fn main() {
    let age = parseInt("twenty")?
    print(age)
}
```

```output
main.duo:2: expected an Int, found "twenty"
```

```edges
fn total(lines: List<Text>) -> Result<Int> {
    var sum = 0
    for line in lines { sum += parseInt(line)? }
    return Ok(sum)
}
> total([])
= Ok(0)
> total(["5", "x", "y"])
# The first failure ends the function, nobody looks at "y".
= Err("expected an Int, found \"x\"")
> total(["5"])? + 1
= 6
> total(["x"])? + 1
! expected an Int, found "x"
> 5?
x E209  ? stands behind a Result or an Option, got Int, a choice between two values is written if n == 1 { a } else { b }
> parseInt("5")??
x E209  ? stands behind a Result or an Option, got Int, a choice between two values is written if n == 1 { a } else { b }
> ["tea"].find(name => name == "tea")?
# `main` can pass on an error, but no missing value.
x E209  ? behind an Option needs a function that returns an Option, write getOr(value) for a missing one or take it apart with match
> let n = ?parseInt("5")
  n
# The sign stands behind the call.
x E104  expected a value, found ?
```
