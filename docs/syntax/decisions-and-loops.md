---
title: Decisions and loops
group: Syntax
summary: Choose between ways with if and match, and repeat work with for and while.
from: Syntax
guide: Control flow
---

## Decisions

### if
Run lines only when a condition is true.
Words: condition, then, elif, else if, branch, when
Form: `if CONDITION { ... }`

The condition needs no parentheses, but the braces are always needed.

```duoryn
fn main() {
    let temperature = 31
    if temperature > 30 {
        print("It is hot.")
    }
    print("Have a nice day.")
}
```

```output
It is hot.
Have a nice day.
```

```edges
let count = 3
> var word = "few"
  if count > 5 { word = "many" }
  word
# Nothing happens when the condition is false.
= "few"
> var word = "few"
  if (count > 2) { word = "many" }
  word
# Parentheses are allowed, but nobody needs them.
= "many"
> if count = 3 { print("three") }
  1
x E206  a comparison is written ==, a single = changes a variable
> if count { print("some") }
  1
x E206  type mismatch: expected Bool, got Int, a condition compares, such as n != 0
> if count > 2 print("many")
  1
x E100  expected {, found print, a body stands in braces { }
> if count > 2: print("many")
  1
x E100  expected {, found :, a body stands in braces { }
> if 1 < count < 5 { print("some") }
  1
# Write `1 < count && count < 5`.
x E206  type mismatch: expected Bool, got Int, compare one after the other, such as 0 < n && n < 5
> if count > 2 { let word = "many" print(word) }
  word
# Make `var word = ""` in front of the `if` when you need it afterwards.
x E205  unknown variable: word
> if [1].find(n => n == 1) { print("found") }
  1
# Ask with `isSome()`.
x E206  type mismatch: expected Bool, got Option<Int>, take the Option apart with match or getOr(value), a condition compares, such as n != 0
```

### else
Say what happens when the condition of an `if` is false.
Words: otherwise, elif, else if, ternary, conditional operator, ? :, one line if
Form: `if CONDITION { ... } else { ... }`

`else if` adds another condition. The first one that is true decides.

```duoryn
fn main() {
    let age = 15
    if age < 6 {
        print("free")
    } else if age < 18 {
        print("half price")
    } else {
        print("full price")
    }
}
```

```output
half price
```

An `if` with an `else` can also give a value. Use it where other languages have `condition ? a : b`.

```duoryn
fn main() {
    let count = 1
    let word = if count == 1 { "file" } else { "files" }
    print(count, word)
}
```

```output
1 file
```

```edges
let count = 1
> if count == 1 { "file" } else { "files" }
= "file"
> let word = if count == 1 { "file" }
  word
x E206  an if that gives a value needs an else
> let word = if count == 1 { "file" } else { 5 }
  word
# Both parts give the same type.
x E206  type mismatch: expected Text, got Int, intText(n) makes a Text
> let word = if count == 1 { } else { "files" }
  word
x E206  this part needs a value, so its last line has to be an expression, or return, break or continue
> var word = ""
  if count > 1 { word = "files" } elif count == 1 { word = "file" }
  word
x E205  unknown variable: elif, write else if
> count == 1 ? "file" : "files"
# Write `if count == 1 { "file" } else { "files" }`.
x E209  ? stands behind a Result or an Option, got Int, a choice between two values is written if n == 1 { a } else { b }
> var word = ""
  if count > 1 { word = "files" }
  else { word = "file" }
  word
# `else` may stand in a line of its own.
= "file"
> "1 " + if count == 1 { "file" } else { "files" }
= "1 file"
> (if count == 1 { "file" } else { "files" }).upper()
= "FILE"
```

### ==, !=, <, >, <=, >=
Compare two values.
Words: equal, not equal, equals, less than, greater than, compare, comparison, strcmp, at least, at most
Form: `A == B`

`=` gives a value to a name, `==` asks whether two values are equal. `==` and `!=` work for every type and compare the contents, also of lists and records. Texts are ordered by their characters, so all capital letters come before the small ones.

```duoryn
fn main() {
    let stock = 5
    print(stock == 5)
    print(stock != 5)
    print(stock >= 10)
    print("apple" < "banana")
    print([1, 2] == [1, 2])
}
```

```output
true
false
false
true
true
```

```edges
> "tea" == "Tea"
= false
> "Zoe" < "ada"
# Capital letters come first. Compare `a.lower() < b.lower()`.
= true
> "10" < "9"
# Texts are compared sign by sign and not as numbers.
= true
> "ä" < "z"
# Letters outside of a to z come last.
= false
> "tea" < "teapot"
= true
> 0.1 + 0.2 == 0.3
# Compare the distance: `abs(a - b) < 0.001`.
= false
> 5 == 5.0
x E206  type mismatch: expected Int, got Float, toFloat(n) turns the Int into a Float, x.toInt() drops the decimals of the Float
> 5 == "5"
x E206  type mismatch: expected Int, got Text, parseInt(text) reads a number
> [1, 2] == [2, 1]
# The order counts.
= false
> [1, 2] < [1, 3]
x E206  List<Int> has only the operators ==, != and +
> Some(5) == 5
x E206  type mismatch: expected Option<Int>, got Int, wrap the value in Some(...)
> 1 < 2 < 3
# Write `1 < 2 && 2 < 3`.
x E206  type mismatch: expected Bool, got Int, compare one after the other, such as 0 < n && n < 5
> let same = 5 === 5
  same
x E104  expected a value, found =, compare with == and !=
> let other = 5 <> 6
  other
# Write `5 != 6`.
x E104  expected a value, found >, values that differ are compared with !=
```

### &&, ||, !
Join conditions: and, or, not.
Words: and, or, not, logical operators, both, either, negate, between
Form: `A && B`

`&&` is true when both sides are true, `||` when at least one is, and `!` turns a value around. The right side is not looked at when the left side decides. `&&` comes before `||`, so use parentheses when you mix them. A range is two comparisons: `n >= 1 && n <= 10`.

```duoryn
fn main() {
    let age = 25
    let member = false
    let banned = false
    if age >= 18 && !banned { print("may enter") }
    if member || age < 6 { print("pays nothing") }
    if age >= 20 && age < 30 { print("is in the twenties") }
}
```

```output
may enter
is in the twenties
```

```edges
let list = [0]
let n = 3
> list.len > 5 && list[5] == 0
# The left side is false, so nobody asks for `list[5]`.
= false
> list[5] == 0 && list.len > 5
! list index 5 outside range, the list has 1 item
> true || list[5] == 0
= true
> true || false && false
# `&&` comes first: `true || (false && false)`.
= true
> (true || false) && false
= false
> n == 1 || 2
# Write `n == 1 || n == 2`.
x E206  type mismatch: expected Bool, got Int, both sides compare, such as n == 1 || n == 2
> !n == 3
# `!` belongs to `n` alone. Write `!(n == 3)` or `n != 3`.
x E206  type mismatch: expected Bool, got Int, write != or put the comparison in parentheses
> n && true
x E206  type mismatch: expected Bool, got Int, both sides compare, such as n == 1 || n == 2
> let both = true and false
  both
x E205  unknown variable: and, conditions use &&, || and !
> let both = true & false
  both
x E104  expected a value, found &, bits are combined with bitAnd, bitOr, bitXor, shiftLeft and shiftRight
> not true
x E205  unknown variable: not, conditions use &&, || and !
```

### match
Choose between several cases of one value.
Words: switch, case, default, pattern matching, select, when
Form: `match VALUE { CASE { ... } else { ... } }`

Several values can share a case with a comma. Nothing falls through into the next case, so there is no `break`. A number or a text needs an `else` for everything that no case names.

```duoryn
fn main() {
    let day = 6
    match day {
        1, 2, 3, 4, 5 { print("open from 8 to 18") }
        6 { print("open from 9 to 12") }
        else { print("closed") }
    }
}
```

```output
open from 9 to 12
```

A `match` can give a value as well. The last line of each case is that value.

```duoryn
fn main() {
    let country = "FR"
    let greeting = match country {
        "FR" { "Bonjour" }
        "ES" { "Hola" }
        else { "Hello" }
    }
    print(greeting)
}
```

```output
Bonjour
```

```edges
let day = 6
> match day { 6 { "Saturday" } }
x E214  match of Int needs an else arm for all other values
> match day { 5, 6 { "weekend" } 6 { "Saturday" } else { "work" } }
x E214  second arm for 6
> match day { 1..5 { "work" } else { "weekend" } }
# There are no ranges here. Write `1, 2, 3, 4`, or use `if`.
x E100  expected {, found .., match compares with single values, use if for a range
> match day { "6" { "Saturday" } else { "work" } }
x E214  an arm for an Int starts with a constant such as 200, or with else
> match day { 6 { "Saturday" } else { 0 } }
# All parts give the same type.
x E206  type mismatch: expected Text, got Int, intText(n) makes a Text
> match day { case 6 { "Saturday" } else { "work" } }
# Leave out `case`.
x E214  an arm for an Int starts with a constant such as 200, or with else
> match day { 6 { "Saturday" } _ { "work" } }
x E214  else { } takes all other values
> match "FR" { "fr" { "Bonjour" } else { "Hello" } }
# Capital and small letters are different.
= "Hello"
> match day > 5 { true { "weekend" } false { "work" } }
x E206  match requires a Result, an Option, an enum, an Int or a Text, compare other values with if
> match parseInt("x") { Ok(n) { n } }
x E214  a match of a Result has the arms Ok(value) { } and Err(reason) { }, found }
> match parseInt("x") { Ok(n) { n } Err(_) { 0 } }
= 0
> var rounds = 0
  while true { rounds += 1 match rounds { 3 { break } else { } } }
  rounds
# `break` in a `match` ends the loop around it.
= 3
```

## Loops

### for, in
Run lines once for each item of a list, or for each number of a range.
Words: loop, foreach, iterate, repeat, for each, range loop, iterator, enumerate, index, forEach index, position
Form: `for NAME in LIST { ... }`

```duoryn
fn main() {
    let tasks = ["write", "test", "sleep"]
    for task in tasks { print("- " + task) }
}
```

```output
- write
- test
- sleep
```

When you need the position as well, write its name in front. The first position is 0. For a map, go through `map.keys()`.

```duoryn
fn main() {
    let tasks = ["write", "test", "sleep"]
    for i, task in tasks { print(intText(i + 1) + ". " + task) }
}
```

```output
1. write
2. test
3. sleep
```

```edges
> var rounds = 0
  for _ in emptyList<Int>() { rounds += 1 }
  rounds
# An empty list gives no round.
= 0
> var list = [1, 2, 3]
  for n in list { list.push(n) }
  list
# The loop goes through the list as it was at the start.
= [1,2,3,1,2,3]
> var list = [1, 2, 3]
  for n in list { n *= 2 }
  list
x E208  n cannot change here, copy it first: var other = n
> var list = [1, 2, 3]
  for i in 0..list.len { list[i] *= 2 }
  list
# This changes the items in the list.
= [2,4,6]
> for n in [1, 2] { print(n) }
  n
# The name ends with the loop.
x E205  unknown variable: n
> for letter in "tea" { print(letter) }
  1
x E206  for needs a List, Bytes or a range, text.asBytes() makes Bytes
> var list: List<Text> = []
  for i, name in ["tea", "milk"] { list.push(intText(i) + name) }
  list
= ["0tea","1milk"]
> var list: List<Int> = []
  for i, n in 5..8 { list.push(i) }
  list
x E206  two names in front of in are the position and the item of a list, a range needs one, such as for n in 0..10 { }
> for n in 5 { print(n) }
  1
# Write `0..5`.
x E206  for needs a List, Bytes or a range, got Int, such as for i in 0..n { }
> for name of ["tea"] { print(name) }
  1
x E100  expected in behind the name name, found of, a loop is written for item in items { } or for i in 0..n { }
> let prices = emptyMap<Text, Int>()
  for name in prices { print(name) }
  1
x E206  for needs a List, Bytes or a range, map.keys() and map.values() make lists
> for (int i = 0; i < 3; i++) { print(i) }
  1
# Write `for i in 0..3 { print(i) }`.
x E104  expected a name, found (, a loop is written for i in 0..n { }
```

### 0..n
Count from one number up to another one, without the last.
Words: range, for i, count, loop n times, from to, ..=, step, count down, enumerate
Form: `for NAME in FROM..TO { ... }`

`1..4` gives 1, 2 and 3. Write `1..n + 1` to include `n`. A range stands only behind `in`, and it always goes up by one: `3..0` runs no round at all. For other steps use `while`.

```duoryn
fn main() {
    for i in 1..4 { print(i) }
    for i in 0..3 { print("from the end:", 2 - i) }
}
```

```output
1
2
3
from the end: 2
from the end: 1
from the end: 0
```

```edges
var list: List<Int> = []
> for i in 1..4 { list.push(i) }
  list
= [1,2,3]
> for i in 0..0 { list.push(i) }
  list
= []
> for i in 3..0 { list.push(i) }
  list
# To count down, use `while` or calculate `2 - i`.
= []
> for i in -2..2 { list.push(i) }
  list
= [-2,-1,0,1]
> for i in 1..=3 { list.push(i) }
  list
x E104  expected a value, found =, a range excludes its end, so write 0..n + 1
> var n = 2
  for _ in 0..n { n += 1 }
  n
# The end is worked out once, so there are two rounds.
= 4
> for i in 0..10 step 2 { list.push(i) }
  list
# Use `while`, or `2 * i` with `0..5`.
x E100  expected {, found step, a loop with other steps is written while i < n { }
> for x in 0.0..1.0 { print(x) }
  1
x E206  type mismatch: expected Int, got Float, toFloat(n) turns the Int into a Float, x.toInt() drops the decimals of the Float
> let range = 0..3
  range
# A range stands only behind `in`.
x E104  expected a value, found .., a range stands only behind in, such as for i in 0..n { }
> let tasks = ["write", "test"]
  for i in 0..tasks.len + 1 { let _ = tasks[i] }
  1
# The last position is `tasks.len - 1`.
! list index 2 outside range, the list has 2 items
```

### while
Repeat lines as long as a condition is true.
Words: loop, repeat until, do while, forever, infinite loop, count down
Form: `while CONDITION { ... }`

The condition is checked before every round. `while true` goes on until a `break` or a `return`.

```duoryn
fn main() {
    var savings = 1000
    var years = 0
    while savings < 1200 {
        savings += savings * 5 / 100
        years += 1
    }
    print(years, "years")
}
```

```output
4 years
```

```edges
var n = 5
> while n > 0 { n -= 2 }
  n
= -1
> while n > 9 { n -= 2 }
  n
# The condition is false at once, so there is no round.
= 5
> while n { n -= 1 }
  n
x E206  type mismatch: expected Bool, got Int, a condition compares, such as n != 0
> while true { n += 1 if n == 8 { break } }
  n
= 8
> do { n -= 1 } while n > 0
  n
# Write `while true { ... if n <= 0 { break } }`.
x E205  unknown variable: do, a loop is written for i in 0..n { } or while condition { }
> var x = 0.0
  while x != 1.0 { x += 0.1 if x > 2.0 { break } }
  x > 2.0
# Ten times 0.1 is not exactly 1.0, so without the `break` this never ends.
= true
> loop { n -= 1 }
  1
# Write `while true { ... }`.
x E205  unknown variable: loop, a loop is written for i in 0..n { } or while condition { }
```

### break
Leave a loop at once.
Words: stop a loop, exit loop, end loop, last
Form: `break`

It ends only the innermost loop. To leave several loops, put them into a function and use `return`.

```duoryn
fn main() {
    let prices = [12, 8, 95, 7]
    for price in prices {
        if price > 50 {
            print("too expensive, stop")
            break
        }
        print(price)
    }
}
```

```output
12
8
too expensive, stop
```

```edges
> var rounds = 0
  for _ in 0..3 { for _ in 0..5 { rounds += 1 break } }
  rounds
# Only the inner loop ends, three times.
= 3
> var last = 0
  for n in [1, 2, 3] { if n == 2 { break } last = n }
  last
# Nothing behind the `break` happens in this round.
= 1
> break
  1
x E205  break stands only in a loop
> if true { break }
  1
x E205  break stands only in a loop
> for _ in 0..3 { break print("never") }
  1
x E204  this code never runs, the break in line 2 leaves before it
> for _ in 0..3 { for _ in 0..3 { break 2 } }
  1
# `break` takes no number. Leave both loops with `return` in a function.
x E204  this code never runs, break takes no number and means the innermost loop
```

### continue
Go on with the next round of a loop.
Words: skip, next, skip an item
Form: `continue`

```duoryn
fn main() {
    let lines = ["tea", "", "milk", ""]
    for line in lines {
        if line == "" { continue }
        print(line)
    }
}
```

```output
tea
milk
```

```edges
> var sum = 0
  for n in [1, 2, 3] { if n == 2 { continue } sum += n }
  sum
= 4
> var sum = 0
  for n in 0..4 { if n < 9 { continue } sum += n }
  sum
# Every round is skipped.
= 0
> var sum = 0
  var n = 0
  while n < 4 { n += 1 if n == 2 { continue } sum += n }
  sum
# In a `while`, change `n` before the `continue`, or the loop never ends.
= 8
> continue
  1
x E205  continue stands only in a loop
> for n in 0..3 { continue print(n) }
  1
x E204  this code never runs, the continue in line 2 leaves before it
```

### _
Stand in for a value that nobody needs.
Words: ignore, unused, discard, underscore, placeholder, unused variable
Form: `_`

A name that nothing uses is an error, because it is often a slip. `_` says that you mean it. `let _ = deleteFile(path)` ignores a failure on purpose.

```duoryn
fn main() {
    var line = ""
    for _ in 0..5 { line += "*" }
    print(line)
}
```

```output
*****
```

```edges
> let _ = parseInt("x")
  1
# The failure is ignored on purpose.
= 1
> var line = ""
  for i in 0..3 { line += "*" }
  line
# A loop does not complain about an unused name, but `_` is clearer.
= "***"
> let _ = 5
  _
x E205  unknown variable: _, _ takes a value that nobody needs, give it a name to use it
> _ = 5
  1
# Write `let _ = 5`.
x E205  unknown variable: _, a new variable is written let _ = ..., or var for one that changes
> let _count = 5
  _count + 1
# `_count` is a usual name, only nobody has to use it.
= 6
> match parseInt("x") { Ok(_) { "a number" } Err(_) { "no number" } }
= "no number"
```
