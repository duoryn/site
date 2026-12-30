---
title: Lists and maps
group: Syntax
summary: Keep many values together, by their place or by a key, and change them.
from: Syntax
guide: Lists, text and maps; Changing values; Built-in operations
programs: shop
---

## Lists and maps

### [ ]
Keep several values of the same type in one list.
Words: array, vector, vec, list, square brackets, index, element, collection, empty list
Form: `[VALUE, VALUE]`

The first position is 0. An empty list needs its type: `var names: List<Text> = []`. The page [Lists](/docs/functions/lists) shows everything that a list can do.

```duoryn
fn main() {
    var tasks = ["write", "test"]
    tasks.push("sleep")
    print(tasks[0])
    print(tasks.len)
    tasks[1] = "check"
    print(tasks.join(", "))
}
```

```output
write
3
write, check, sleep
```

A position that does not exist stops the program.

```duoryn stops
fn main() {
    let tasks = ["write", "test"]
    print(tasks[2])
}
```

```output
main.duo:3: list index 2 outside range, the list has 2 items
```

```edges
let tasks = ["write", "test"]
> tasks[tasks.len - 1]
= "test"
> tasks[-1]
# A position does not count from the end.
! list index -1 outside range, the list has 2 items
> var copy = tasks
  copy[2] = "sleep"
  copy
# `push` adds an item.
! list index 2 outside range, the list has 2 items
> var copy = tasks
  copy.push("sleep")
  copy.len - tasks.len
# The copy has one item more, `tasks` is as before.
= 1
> tasks.push("sleep")
  tasks
x E208  tasks cannot change, declare it with var in line 2
> tasks["test"]
x E206  type mismatch: expected Int, got Text, parseInt(text) reads a number
> [1, "tea"]
# For values of different types make a `record`.
x E206  type mismatch: expected Int, got Text, parseInt(text) reads a number
> [1, 2.5]
# Write `[1.0, 2.5]`.
x E206  type mismatch: expected Int, got Float, toFloat(n) turns the Int into a Float, x.toInt() drops the decimals of the Float
> var names = []
  names.push("Ada")
  names
# Write `var names: List<Text> = []`.
x E206  an empty list needs its type here, such as emptyList<Int>()
> tasks.length
x E210  unknown field length of List<Text>, use len
> [0] * 5
# Write `filledList(5, 0)`.
x E206  type mismatch: expected List<Int>, got Int
> [[1, 2], [3]][1][0]
= 3
```

### Map
Keep values that you find again by a key, such as a price by its name.
Words: dictionary, hash map, hashmap, unordered_map, associative array, key value, lookup, object, set
Form: `emptyMap<KEY, VALUE>()`

A key is a Text or an Int. Start with an empty map and fill it.

```duoryn
fn main() {
    var prices = emptyMap<Text, Int>()
    prices["tea"] = 250
    prices["cake"] = 390
    print(prices["cake"])
    print(prices.has("milk"))
}
```

```output
390
false
```

```edges
fn stock() -> Map<Text, Int> {
    var out = emptyMap<Text, Int>()
    out["tea"] = 3
    out["cake"] = 0
    return out
}
> stock()["milk"]
! the map has no key "milk"
> stock().get("milk")
= None
> stock().get("cake")
# The key is there, and its value is 0.
= Some(0)
> stock().getOr("milk", 0)
= 0
> stock().has("Tea")
# Capital and small letters are different.
= false
> var now = stock()
  now["tea"] = 5
  now["ale"] = 1
  now
# A known key gets the new value and keeps its place.
= {"tea":5,"cake":0,"ale":1}
> var now = stock()
  now["milk"] += 1
  now
! the map has no key "milk"
> var now = stock()
  now.getOr("milk", 0) += 1
  now
= {"tea":3,"cake":0,"milk":1}
> var sizes = emptyMap<Bytes, Int>()
  sizes["tea".asBytes()] = 3
  sizes["tea".asBytes()]
= 3
> let empty = emptyMap()
  empty.len
x E206  an empty map needs its types here, such as emptyMap<Text, Int>()
> emptyMap<Float, Int>().len
x E206  the keys of a Map are Text, Int or Bytes, got Float
> let prices = {"tea": 3}
  prices
x E104  expected a value, found {, a record is written Name { field: value } and a map starts with emptyMap<Text, Int>()
```
