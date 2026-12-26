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

## Sort and add up

### sorted
Put numbers or texts into order.
Words: sort, order, ascending, alphabetical, qsort, std::sort, smallest, largest, minimum of a list, maximum of a list

It gives a new list, so use the result. Capital letters come before small ones. For the order from large to small add `.reversed()`.

```duoryn
fn main() {
    let points = [12, 40, 7]
    let ordered = points.sorted()
    print(toJson(ordered))
    print(toJson(ordered.reversed()))
    print("best: " + intText(ordered[ordered.len - 1]))
}
```

```output
[7,12,40]
[40,12,7]
best: 40
```

### sortedBy
Sort records or other items by one of their values.
Words: sort by field, order by, comparator, compare function, key, sort records, descending, sort objects

A minus sign turns numbers around: `-player.points` puts the highest first. Items with the same value keep their order, so sort by the less important value first when you need two.

```duoryn
record Player { name: Text, points: Int }

fn main() {
    let players = [Player { name: "Cy", points: 7 }, Player { name: "Ada", points: 9 }, Player { name: "Bo", points: 7 }]
    let ranking = players.sortedBy(player => player.name).sortedBy(player => -player.points)
    for player in ranking { print(player.name + " " + intText(player.points)) }
}
```

```output
Ada 9
Bo 7
Cy 7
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
