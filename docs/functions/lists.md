---
title: Lists
group: Values
summary: Keep many values in order, then add, find, sort, pick and change them.
from: Lists
---

A list holds values of one type in a fixed order, such as `[250, 390, 120]`. The first position is 0, and the last one `list.len - 1`. A list grows and shrinks as you need it.

| You want | Use |
| --- | --- |
| Go through a list | `for item in list { ... }` |
| Read one item | `list[i]`, or `list.tryGet(i)` when it may be missing |
| Change one item | `list[i] = value`, the list stands in a `var` |
| Join two lists | `a + b` |
| Show a list | `print(toJson(list))` |

In `price => price > 100` the name in front of `=>` stands for one item, and the part behind it says what to do with it.

## Make a list

### emptyList
Make a list without items, for values that come later.
Words: new list, create, new vector, vec, empty array, initialize, []

`[]` alone is enough where the type is already known, such as in `var names: List<Text> = []`, in a field or behind `return`.

```duoryn
fn main() {
    var names = emptyList<Text>()
    names.push("Ada")
    names.push("Bo")
    print(names.join(", "))
}
```

```output
Ada, Bo
```

```edges
> emptyList<Int>().len
= 0
> emptyList<Text>()
= []
> let list: List<Int> = []
  list
= []
> let list = []
  list
# The type of the items has to be known.
x E206  an empty list needs its type here, such as emptyList<Int>()
> emptyList()
x E206  an empty list needs its type here, such as emptyList<Int>()
> emptyList<Int>()[0]
! list index 0 outside range, the list has 0 items
> var list = emptyList<Int>()
  list.push("tea")
  list
x E206  type mismatch: expected Int, got Text, parseInt(text) reads a number
> [1, "tea"]
x E206  type mismatch: expected Int, got Text, parseInt(text) reads a number
> emptyList<Int>() == []
= true
```

### filledList
Make a list with the same value many times.
Words: fixed size, zeros, initialize array, repeat value, vec![0; n], fill, grid, matrix, two-dimensional array

A list of lists makes a table. Every row is a value of its own, so changing one leaves the others alone.

```duoryn
fn main() {
    var seats = filledList(3, filledList(4, "."))
    seats[1][2] = "X"
    for row in seats { print(row.join(" ")) }
}
```

```output
. . . .
. . X .
. . . .
```

```edges
> filledList(3, 0)
= [0,0,0]
> filledList(0, "a")
= []
> filledList(-1, 0)
! expected 0 to 134,217,728 items, found -1
> filledList(2, filledList(2, "."))
= [[".","."],[".","."]]
> var rows = filledList(2, [0, 0])
  rows[0][1] = 5
  rows
# Only one row changes.
= [[0,5],[0,0]]
> filledList(3)
x E205  wrong arguments to filledList: got (Int), write filledList(n: Int, value: T) -> List<T>
> filledList(2, None)
x E206  None needs its type here, such as None<Int>()
```

### len
Get the number of items.
Words: length, size, count, how many, empty, is empty, last item

```duoryn
fn main() {
    let tasks = ["write", "test", "sleep"]
    print(tasks.len)
    print("last: " + tasks[tasks.len - 1])
    if tasks.len > 0 { print("there is work") }
}
```

```output
3
last: sleep
there is work
```

```edges
> [1, 2, 3].len
= 3
> emptyList<Int>().len
= 0
> [[1, 2], [3]].len
= 2
> let list = [1, 2, 3]
  list[list.len - 1]
= 3
> let list = [1, 2, 3]
  list[list.len]
# The last position is `list.len - 1`.
! list index 3 outside range, the list has 3 items
> let list = emptyList<Int>()
  list[list.len - 1]
! list index -1 outside range, the list has 0 items
> [1, 2].size
x E210  unknown field size of List<Int>, use len
```

## Add and remove

These functions change a list in a `var` when they stand on a line of their own. As a value, such as in `let longer = list.push(5)`, they give a changed copy and leave the list alone.

### push
Add an item at the end.
Words: append, add, push_back, insert at end, extend, emplace_back

To add all items of another list use `list += other`.

```duoryn
fn main() {
    var cart = ["tea"]
    cart.push("milk")
    cart += ["bread", "jam"]
    print(cart.join(", "))
}
```

```output
tea, milk, bread, jam
```

```edges
var list = [1, 2]
> list.push(3)
  list
= [1,2,3]
> var none: List<Int> = []
  none.push(1)
  none
= [1]
> list.push(3).push(4)
  list
x E213  push returns a changed copy and nothing uses it, assign the result or update a var in place
> let longer = list.push(3)
  [list, longer]
# As a value it gives a longer copy, and the list stays.
= [[1,2],[1,2,3]]
> let fixed = [1, 2]
  fixed.push(3)
  fixed
x E208  fixed cannot change, declare it with var in line 2
> list.push("3")
  list
x E206  type mismatch: expected Int, got Text, parseInt(text) reads a number
> list.push([3, 4])
  list
# To add all items of another list write `list += [3, 4]`.
x E206  type mismatch: expected Int, got List<Int>, items += part adds a whole List
> list += [3, 4]
  list
= [1,2,3,4]
> var copy = list
  copy.push(3)
  [list, copy]
# A copy is independent.
= [[1,2],[1,2,3]]
> for n in list { list.push(n) }
  list
# The loop goes through the list as it was at its start.
= [1,2,1,2]
```

### insert
Add an item at any position.
Words: add in the middle, prepend, push_front, unshift, insert at start

The items from this position on move up by one. Position 0 is the start.

```duoryn
fn main() {
    var line = ["Bo", "Cy"]
    line.insert(0, "Ada")
    line.insert(2, "Zoe")
    print(line.join(", "))
}
```

```output
Ada, Bo, Zoe, Cy
```

```edges
var list = ["a", "b"]
> list.insert(0, "x")
  list
= ["x","a","b"]
> list.insert(2, "x")
  list
# One position behind the last item is allowed.
= ["a","b","x"]
> list.insert(3, "x")
  list
! list index 3 outside range, the list has 2 items
> list.insert(-1, "x")
  list
! list index -1 outside range, the list has 2 items
> var none: List<Int> = []
  none.insert(0, 1)
  none
= [1]
> let longer = list.insert(1, "x")
  [list, longer]
= [["a","b"],["a","x","b"]]
> list.insert("x", 0)
  list
x E206  type mismatch: expected Int, got Text, parseInt(text) reads a number
```

### remove
Take out the item at a position.
Words: delete, erase, remove at, pop_front, splice, drop, shift

It takes a position, not a value. To take out every item with a certain value use `filter`.

```duoryn
fn main() {
    var tasks = ["write", "test", "sleep"]
    tasks.remove(1)
    print(tasks.join(", "))
    print(tasks.filter(task => task != "sleep").join(", "))
}
```

```output
write, sleep
write
```

```edges
var list = ["a", "b", "c"]
> list.remove(0)
  list
= ["b","c"]
> list.remove(2)
  list
= ["a","b"]
> list.remove(3)
  list
! list index 3 outside range, the list has 3 items
> list.remove(-1)
  list
! list index -1 outside range, the list has 3 items
> list.remove("b")
  list
# To take out a value use `filter`.
x E206  type mismatch: expected Int, got Text, parseInt(text) reads a number
> var one = [7]
  one.remove(0)
  one
= []
> let shorter = list.remove(0)
  [list, shorter]
= [["a","b","c"],["b","c"]]
> list.remove(list.indexOf("x"))
  list
# A value that is not there has the position 3 here, so ask with `contains` first.
! list index 3 outside range, the list has 3 items
```

### dropLast
Take out the last item.
Words: pop, pop_back, remove last, stack, undo

It does not give you the item. Read it first with `list[list.len - 1]`. An empty list stops the program.

```duoryn
fn main() {
    var pages = ["start", "shop", "cart"]
    let left = pages[pages.len - 1]
    pages.dropLast()
    print("left " + left + ", now on " + pages[pages.len - 1])
}
```

```output
left cart, now on shop
```

```edges
var list = [1, 2]
> list.dropLast()
  list
= [1]
> var one = [7]
  one.dropLast()
  one
= []
> var none: List<Int> = []
  none.dropLast()
  none
! dropLast needs a list with an item, this one is empty
> let shorter = list.dropLast()
  [list, shorter]
# The result is the shorter list, not the last item.
= [[1,2],[1]]
> let last: Int = list.dropLast()
  last
x E206  type mismatch: expected Int, got List<Int>, items += part adds a whole List
> list.pop()
  list
x E205  unknown function: pop, Duoryn has dropLast, read the item and call remove(i) or dropLast()
```

### withItem
Get a copy of the list with one item changed.
Words: replace item, set, update, immutable update, copy with change

For a list in a `var`, `list[i] = value` is shorter.

```duoryn
fn main() {
    let menu = ["tea", "cake"]
    let sunday = menu.withItem(1, "waffles")
    print(menu.join(", "))
    print(sunday.join(", "))
}
```

```output
tea, cake
tea, waffles
```

```edges
let list = [1, 2]
> list.withItem(0, 9)
= [9,2]
> let _changed = list.withItem(0, 9)
  list
# The original stays as it is.
= [1,2]
> list.withItem(2, 9)
! list index 2 outside range, the list has 2 items
> list.withItem(-1, 9)
! list index -1 outside range, the list has 2 items
> list.withItem(0, "9")
x E206  type mismatch: expected Int, got Text, parseInt(text) reads a number
> var own = [1, 2]
  own[0] = 9
  own
= [9,2]
> list[0] = 9
  list
x E208  list cannot change, declare it with var in line 2
```

## Read and find

### tryGet
Get the item at a position, with an error when there is none.
Words: index, at, get, bounds check, out of range, safe access, first item

`list[i]` stops the program for a wrong position. Use `tryGet` when the position comes from outside.

```duoryn
fn main() {
    let menu = ["tea", "cake"]
    print(menu.tryGet(0)?)
    print(menu.tryGet(5).getOr("not on the menu"))
}
```

```output
tea
not on the menu
```

```edges
let list = ["a", "b"]
> list.tryGet(1)
= Ok("b")
> list.tryGet(2)
= Err("list index 2 outside range, the list has 2 items")
> list.tryGet(-1)
= Err("list index -1 outside range, the list has 2 items")
> list.tryGet(2).getOr("-")
= "-"
> emptyList<Int>().tryGet(0)
= Err("list index 0 outside range, the list has 0 items")
> list[2]
# Without `tryGet` the program stops.
! list index 2 outside range, the list has 2 items
> list[-1]
# For the last item write `list[list.len - 1]`.
! list index -1 outside range, the list has 2 items
> list.tryGet(2)?
! list index 2 outside range, the list has 2 items
```

### slice
Get a part of a list by its positions.
Words: sublist, sub-array, first items, last items, take, skip, page, range, [1..3]

The item at the second position is left out. Without a second position the rest follows. Positions outside stop the program, so limit them with `min`.

```duoryn
fn main() {
    let names = ["Ada", "Bo", "Cy", "Di"]
    print(names.slice(1, 3).join(", "))
    print(names.slice(names.len - 1).join(", "))
    print(names.slice(0, min(10, names.len)).join(", "))
}
```

```output
Bo, Cy
Di
Ada, Bo, Cy, Di
```

```edges
let list = [1, 2, 3]
> list.slice(0, 2)
= [1,2]
> list.slice(1)
= [2,3]
> list.slice(3)
= []
> list.slice(4)
! slice from 4 to 3 outside range, the list has 3 items
> list.slice(0, 4)
! slice from 0 to 4 outside range, the list has 3 items
> list.slice(0, min(4, list.len))
= [1,2,3]
> list.slice(2, 1)
! slice from 2 to 1 ends before it starts
> list.slice(-1)
# The last item alone is `list.slice(list.len - 1)`.
! slice from -1 to 3 outside range, the list has 3 items
> list.slice(1, 1)
= []
> list[0..2]
x E100  expected ], found .., a part is written items.slice(from, to)
> var part = list.slice(0, 2)
  part[0] = 9
  [list, part]
# A part is a copy.
= [[1,2,3],[9,2]]
```

### trySlice
Get a part of a list, with an error for positions outside.
Words: safe slice, checked, out of range, page, bounds check

```duoryn
fn main() {
    let names = ["Ada", "Bo", "Cy"]
    match names.trySlice(2, 6) {
        Ok(part) { print(part.join(", ")) }
        Err(reason) { print(reason) }
    }
}
```

```output
slice from 2 to 6 outside range, the list has 3 items
```

```edges
let list = [1, 2, 3]
> list.trySlice(0, 2)
= Ok([1,2])
> list.trySlice(0, 4)
= Err("slice from 0 to 4 outside range, the list has 3 items")
> list.trySlice(1)
= Ok([2,3])
> list.trySlice(4)
= Err("slice from 4 to 3 outside range, the list has 3 items")
> list.trySlice(-1, 2)
= Err("slice from -1 to 2 outside range, the list has 3 items")
> list.trySlice(2, 1)
= Err("slice from 2 to 1 ends before it starts")
> list.trySlice(3, 3)
= Ok([])
> list.trySlice(0, 9).getOr([])
= []
```

### contains
Find out whether a value is in the list.
Words: includes, in, has, exists, is in list, member, search

```duoryn
fn main() {
    let guests = ["Ada", "Bo"]
    print(guests.contains("Bo"))
    print(guests.contains("Zoe"))
}
```

```output
true
false
```

```edges
> [1, 2].contains(2)
= true
> emptyList<Int>().contains(1)
= false
> ["Tea"].contains("tea")
= false
> ["green tea"].contains("tea")
# The whole item has to be the same.
= false
> [1, 2].contains("2")
x E206  contains needs a value of type Int, got Text
> [0.1 + 0.2].contains(0.3)
# The sum has a small error, so it is not exactly 0.3.
= false
> [[1], [2]].contains([2])
= true
> [0.0 / 0.0].contains(0.0 / 0.0)
# NaN equals nothing, not even itself.
= false
```

### indexOf
Find the position of a value.
Words: find index, position, search, where, not found, -1

Without a match the result is the length of the list, not -1.

```duoryn
fn main() {
    let line = ["Ada", "Bo", "Cy"]
    print(line.indexOf("Cy"))
    if line.indexOf("Zoe") == line.len { print("Zoe is not in the line") }
}
```

```output
2
Zoe is not in the line
```

```edges
let list = ["a", "b", "a"]
> list.indexOf("a")
# The first one counts.
= 0
> list.indexOf("x")
= 3
> list.indexOf("x") == list.len
= true
> emptyList<Text>().indexOf("a")
= 0
> list[list.indexOf("x")]
# Ask with `contains` first when the value can be missing.
! list index 3 outside range, the list has 3 items
> list.indexOf("A")
= 3
> list.indexOf("a", 1)
x E205  wrong arguments to indexOf: got (List<Text>, Text, Int), write text.indexOf(part: Text) -> Int or text.indexOf(part: Text, from: Int) -> Int or data.indexOf(byte: Int) -> Int or data.indexOf(byte: Int, from: Int) -> Int or data.indexOf(part: Bytes) -> Int or data.indexOf(part: Bytes, from: Int) -> Int or items.indexOf(value: T) -> Int, toJson(value) makes a Text
```

### find
Get the first item that fits a condition.
Words: search, first match, find_if, lookup, by id, single

There may be no such item, so the result is an `Option`: `Some(item)` or `None`.

```duoryn
record Product { id: Int, name: Text }

fn main() {
    let products = [Product { id: 7, name: "tea" }, Product { id: 9, name: "cup" }]
    match products.find(product => product.id == 9) {
        Some(product) { print(product.name) }
        None { print("no such product") }
    }
}
```

```output
cup
```

```edges
let list = [5, 8, 9]
> list.find(n => n > 6)
= Some(8)
> list.find(n => n > 10)
= None
> emptyList<Int>().find(n => n > 0)
= None
> list.find(n => n > 10).getOr(0)
= 0
> list.find(n => n > 6) == Some(8)
= true
> list.find(8)
# It takes a condition, for a value use `contains` or `indexOf`.
x E206  find needs an expression such as find(item => item == ...) or the name of a function
> list.find(n => n + 1)
x E206  type mismatch: expected Bool, got Int, a condition compares, such as n != 0
> list.find(n => n > 6) + 1
# An Option has to be opened first, with `match` or `getOr`.
x E206  type mismatch: expected Int, got Option<Int>, take the Option apart with match or getOr(value)
```

### any, all
Ask whether a condition is true for at least one item, or for every item.
Words: some, every, exists, any_of, all_of, forall, check all

For an empty list `any` is false and `all` is true.

```duoryn
fn main() {
    let ages = [34, 17, 52]
    print(ages.any(age => age < 18))
    print(ages.all(age => age < 18))
}
```

```output
true
false
```

```edges
let none: List<Int> = []
> [1, 2].any(n => n > 1)
= true
> [1, 2].all(n => n > 1)
= false
> none.any(n => n > 1)
= false
> none.all(n => n > 1)
# In an empty list nothing breaks the rule.
= true
> [1, 2].any(2)
x E206  any needs an expression such as any(item => item == ...) or the name of a function
> [1, 0].any(n => n == 1 || 5 / n > 0)
# It stops at the first item that fits, so nothing is divided by 0.
= true
> [1, 2].any(n => n)
x E206  type mismatch: expected Bool, got Int, a condition compares, such as n != 0
```

### count
Count the items that fit a condition.
Words: count_if, how many, number of, tally

The number of all items is `list.len`.

```duoryn
fn main() {
    let grades = [1, 3, 2, 5, 1]
    print(grades.count(grade => grade <= 2))
}
```

```output
3
```

```edges
> [1, 2, 3].count(n => n > 1)
= 2
> [1, 2, 3].count(n => n > 5)
= 0
> emptyList<Int>().count(n => n > 0)
= 0
> ["a", "b", "a"].count(x => x == "a")
= 2
> ["a", "b"].count("a")
x E206  count needs an expression such as count(item => item == ...) or the name of a function
> [1, 2].count()
x E206  count needs an expression such as count(item => item == ...) or the name of a function
```

## Make a new list from a list

### map
Turn every item into something else.
Words: transform, convert, for each, select, apply, collect, list comprehension

You can name a function instead: `prices.map(intText)`.

```duoryn
fn main() {
    let names = ["ada", "bo"]
    print(names.map(name => name.upper()).join(", "))
    print([250, 390].map(intText).join(" + "))
}
```

```output
ADA, BO
250 + 390
```

A `?` behind `=>` ends the whole function with the first error.

```duoryn
fn numbers(text: Text) -> Result<List<Int>> {
    return Ok(text.split(",").map(part => parseInt(part.trim())?))
}

fn main() {
    print(toJson(numbers("3, 4, 5")?))
    match numbers("3, x, 5") {
        Ok(list) { print(list.len) }
        Err(reason) { print(reason) }
    }
}
```

```output
[3,4,5]
expected an Int, found "x"
```

```edges
> [1, 2].map(n => n * 2)
= [2,4]
> emptyList<Int>().map(n => n * 2)
= []
> [1, 2].map(intText)
= ["1","2"]
> [1, 2].map(n => [n, n])
= [[1,1],[2,2]]
> ["1", "x"].map(part => parseInt(part).getOr(0))
= [1,0]
> ["1", "2"].map(part => parseInt(part)?)
= [1,2]
> ["1", "x"].map(part => parseInt(part)?)
# The `?` ends the function around it, here `main`.
! expected an Int, found "x"
> let list = [1, 2]
  let _doubled = list.map(n => n * 2)
  list
# The original stays.
= [1,2]
> [1, 2].map(n => print(n))
# To only do something with every item use a `for` loop.
x E206  print gives no value
> [1, 2].map(n -> n * 2)
x E206  map needs an expression such as map(item => item) or the name of a function
```

### filter
Keep only the items that fit a condition.
Words: where, select, remove if, delete items, copy_if, retain, query

```duoryn
fn main() {
    let prices = [250, 1200, 90]
    print(toJson(prices.filter(price => price < 1000)))
}
```

```output
[250,90]
```

```edges
> [1, 2, 3].filter(n => n > 1)
= [2,3]
> [1, 2, 3].filter(n => n > 5)
= []
> [1, 2, 3].filter(n => true)
= [1,2,3]
> emptyList<Int>().filter(n => n > 1)
= []
> ["a", "", "b"].filter(part => part != "")
= ["a","b"]
> let list = [1, 2, 3]
  let _large = list.filter(n => n > 1)
  list
# The original stays, use the result.
= [1,2,3]
> [1, 2].filter(n => n)
x E206  type mismatch: expected Bool, got Int, a condition compares, such as n != 0
> [1, 2, 1].filter(n => n != 1)
= [2]
```

### reversed
Get the items from the last to the first.
Words: reverse, backwards, descending, turn around, newest first

```duoryn
fn main() {
    let visits = ["Monday", "Tuesday", "Friday"]
    print(visits.reversed().join(", "))
}
```

```output
Friday, Tuesday, Monday
```

```edges
> [1, 2, 3].reversed()
= [3,2,1]
> emptyList<Int>().reversed()
= []
> [7].reversed()
= [7]
> let list = [1, 2]
  let _back = list.reversed()
  list
# The original stays.
= [1,2]
> [[1, 2], [3]].reversed()
= [[3],[1,2]]
> "abc".reversed()
# For a text write `"abc".chars().reversed().join("")`.
x E205  wrong arguments to reversed: got (Text), write items.reversed() -> List<T>, write text.chars().reversed().join("")
```

### join
Put a list of texts together into one text.
Words: implode, concatenate, comma separated, list to string, separator, print a list

The list has to hold texts. Turn numbers into texts with `map(intText)` first.

```duoryn
fn main() {
    print(["tea", "milk", "bread"].join(", "))
    print([3, 4, 5].map(intText).join("-"))
}
```

```output
tea, milk, bread
3-4-5
```

```edges
> ["a", "b"].join(", ")
= "a, b"
> ["a"].join(", ")
= "a"
> emptyList<Text>().join(", ")
= ""
> ["a", "b"].join("")
= "ab"
> ["a", "", "b"].join("-")
= "a--b"
> [1, 2].join(", ")
# Write `[1, 2].map(intText).join(", ")`.
x E205  wrong arguments to join: got (List<Int>, Text), write texts.join(separator: Text) -> Text, write items.map(intText).join(separator)
> ["a", "b"].join()
x E205  wrong arguments to join: got (List<Text>), write texts.join(separator: Text) -> Text
> ", ".join(["a", "b"])
x E205  wrong arguments to join: got (Text, List<Text>), write texts.join(separator: Text) -> Text, toJson(value) makes a Text
```

## Sort and add up

### sorted
Put numbers or texts into order.
Words: sort, order, ascending, alphabetical, qsort, std::sort, smallest, largest, minimum of a list, maximum of a list

It gives a new list, so use the result. Decimals work too. Capital letters come before small ones. For the order from large to small add `.reversed()`.

```duoryn
fn main() {
    let points = [12, 40, 7]
    let ordered = points.sorted()
    print(toJson(ordered))
    print(toJson(ordered.reversed()))
    print("best:", ordered[ordered.len - 1])
}
```

```output
[7,12,40]
[40,12,7]
best: 40
```

```edges
> [3, 1, 2].sorted()
= [1,2,3]
> emptyList<Int>().sorted()
= []
> [2, 1, 2].sorted()
= [1,2,2]
> [3, 1, 2].sorted().reversed()
= [3,2,1]
> ["b", "a", "C"].sorted()
# Capital letters come first.
= ["C","a","b"]
> ["b", "a", "C"].sortedBy(word => word.lower())
= ["a","b","C"]
> ["10", "9"].sorted()
# Texts are compared letter by letter, so numbers have to be numbers.
= ["10","9"]
> ["z", "ä"].sorted()
= ["z","ä"]
> [0.5, -1.0].sorted()
= [-1,0.5]
> [2.0, 0.0 / 0.0, 1.0].sorted().map(floatText)
# NaN stands at the end.
= ["1","2","NaN"]
> [true, false].sorted()
x E206  sorted() needs a list of Int, Float, Text or Bytes, write sortedBy(item => item) for the order of a list of Bool
> let list = [2, 1]
  let _ordered = list.sorted()
  list
# The original stays, use the result.
= [2,1]
```

### sortedBy
Sort records or other items by one of their values.
Words: sort by field, order by, comparator, compare function, key, sort records, descending, sort objects

The value is an Int, Float, Text, Decimal or Bool. A minus sign turns numbers around: `-player.points` puts the highest first. Items with the same value keep their order, so sort by the less important value first when you need two.

```duoryn
record Player { name: Text, points: Int }

fn main() {
    let players = [Player { name: "Cy", points: 7 }, Player { name: "Ada", points: 9 }, Player { name: "Bo", points: 7 }]
    let ranking = players.sortedBy(player => player.name).sortedBy(player => -player.points)
    for player in ranking { print(player.name, player.points) }
}
```

```output
Ada 9
Bo 7
Cy 7
```

```edges
> ["ccc", "a", "bb"].sortedBy(word => word.len)
= ["a","bb","ccc"]
> ["ccc", "a", "bb"].sortedBy(word => -word.len)
= ["ccc","bb","a"]
> ["b2", "a1", "a2", "b1"].sortedBy(word => word.slice(1))
# Items with the same key keep their order.
= ["a1","b1","b2","a2"]
> [true, false].sortedBy(b => b)
= [false,true]
> [1, 2, 3, 4].sortedBy(n => n % 2 == 0)
# `false` comes before `true`.
= [1,3,2,4]
> ["b", "a"].sortedBy(word => -word)
# For texts from Z to A use `.reversed()`.
x E206  a Text has no sign, parseInt(text) reads a number, and .reversed() behind sortedBy turns an order around
> [[2], [1]].sortedBy(list => list)
x E206  sortedBy needs Int, Float, Text or Bytes values, got List<Int>
> emptyList<Int>().sortedBy(n => n)
= []
> [3, 1].sortedBy((a, b) => a - b)
# It wants the value to sort by, not a comparison of two items.
x E206  one name without parentheses stands in front of =>, such as sortedBy(item => item)
```

### sum
Add up the numbers of a list, or one number of every item.
Words: total, add all, accumulate, reduce, fold, average, invoice total

An empty list gives 0. The average is `toFloat(list.sum()) / toFloat(list.len)`, or `mean` from the module `math` for Float values.

```duoryn
record Line { name: Text, price: Int, count: Int }

fn main() {
    print([250, 390, 120].sum())
    let cart = [Line { name: "tea", price: 250, count: 2 }, Line { name: "cake", price: 390, count: 1 }]
    print(cart.sum(line => line.price * line.count))
}
```

```output
760
890
```

```edges
> [1, 2, 3].sum()
= 6
> emptyList<Int>().sum()
= 0
> emptyList<Float>().sum()
= 0
> [0.1, 0.2].sum()
# A Float has small errors, take an Int of cents for money.
= 0.30000000000000004
> [9223372036854775807, 1].sum()
! integer overflow, the result needs more than 64 bits
> [-1, 1].sum()
= 0
> ["a", "b"].sum()
# For texts use `join`.
x E206  sum adds Int or Float values, got Text, texts.join("") puts texts together
> ["a", "bb"].sum(word => word.len)
= 3
> [1, 2].sum() / 2
# Two Int values give an Int, so 1.5 becomes 1.
= 1
```
