---
title: Maps
group: Values
summary: Find a value by its key, such as a price by its name, and count or group things.
from: Maps
---

A map holds pairs of a key and a value. A key is a Text or an Int and stands there only once. The pairs keep the order in which the keys were first put.

| You want | Use |
| --- | --- |
| Set a value | `m[key] = value` |
| Read a value that is there for sure | `m[key]` |
| Read a value that can be missing | `m.getOr(key, other)`, or `m.get(key)` |
| Count something | `m.getOr(key, 0) += 1` |
| Collect in groups | `m.getOr(key, []).push(item)` |
| Go through a map | `for key in m.keys() { ... }` |

## Make and fill

### emptyMap
Make a map without keys.
Words: new map, create, dictionary, hash map, hashmap, unordered_map, set, initialize, {}

You name the types of the key and the value. There is no form with pairs in it, so fill the map line by line. A set, where only the keys matter, is a `Map<Text, Bool>`.

```duoryn
fn main() {
    var stock = emptyMap<Text, Int>()
    stock["tea"] = 12
    stock["cup"] = 4
    print(toJson(stock))
}
```

```output
{"tea":12,"cup":4}
```

```edges
> emptyMap<Text, Int>()
= {}
> emptyMap<Text, Int>().len
= 0
> var stock: Map<Text, Int> = emptyMap()
  stock["tea"] = 1
  stock
= {"tea":1}
> let stock = emptyMap()
  stock
x E206  an empty map needs its types here, such as emptyMap<Text, Int>()
> var byNumber = emptyMap<Int, Text>()
  byNumber[7] = "Ada"
  byNumber
# In JSON every key is a text.
= {"7":"Ada"}
> emptyMap<Bool, Int>()
x E206  the keys of a Map are Text, Int or Bytes, got Bool
> emptyMap<Float, Int>()
x E206  the keys of a Map are Text, Int or Bytes, got Float
> var stock = emptyMap<Text, Int>()
  stock[""] = 1
  stock
# The empty text is a key like any other.
= {"":1}
> { "tea": 1 }
# There is no form with pairs in it.
x E104  expected a value, found {, a record is written Name { field: value } and a map starts with emptyMap<Text, Int>()
```

### put
Set the value of a key, or add the key.
Words: insert, set, add, update, assign, insert_or_assign, store

On a line of its own it does the same as `m[key] = value`. As a value it gives a changed copy, which is useful for a map that stands in a `let`.

```duoryn
fn main() {
    let prices = emptyMap<Text, Int>().put("tea", 250).put("cake", 390)
    let sale = prices.put("cake", 300)
    print(prices["cake"])
    print(sale["cake"])
}
```

```output
390
300
```

```edges
let prices = emptyMap<Text, Int>().put("tea", 250)
> prices.put("cake", 390)
= {"tea":250,"cake":390}
> prices.put("tea", 300)
= {"tea":300}
> let _next = prices.put("cake", 390)
  prices
# As a value it gives a copy, and the map stays.
= {"tea":250}
> prices.put("cake", 390)
  prices
x E208  prices cannot change, declare it with var in line 2
> var stock = prices
  stock.put("cake", 390)
  [stock.len, prices.len]
= [2,1]
> var stock = prices.put("cake", 390)
  stock.put("tea", 1)
  stock
# A key that gets a new value keeps its place.
= {"tea":1,"cake":390}
> prices.put("cake", "390")
x E206  type mismatch: expected Int, got Text, parseInt(text) reads a number
> prices.put(5, 390)
x E206  type mismatch: expected Text, got Int, intText(n) makes a Text
```

### remove
Take out a key and its value.
Words: delete, erase, unset, del, drop a key

A key that is not there changes nothing. The map stands in a `var`.

```duoryn
fn main() {
    var stock = emptyMap<Text, Int>()
    stock["tea"] = 12
    stock["cup"] = 4
    stock.remove("tea")
    stock.remove("milk")
    print(toJson(stock))
}
```

```output
{"cup":4}
```

```edges
var stock = emptyMap<Text, Int>().put("tea", 1).put("cup", 2)
> stock.remove("tea")
  stock
= {"cup":2}
> stock.remove("milk")
  stock
# A missing key is no error.
= {"tea":1,"cup":2}
> stock.remove("tea")
  stock.remove("tea")
  stock.len
= 1
> stock.remove("tea")
  stock.put("tea", 3)
  stock
# A key that comes back stands at the end.
= {"cup":2,"tea":3}
> let less = stock.remove("tea")
  [stock.len, less.len]
# As a value it gives a copy.
= [2,1]
> let fixed = emptyMap<Text, Int>()
  fixed.remove("tea")
  fixed
x E208  fixed cannot change, declare it with var in line 2
> for name in stock.keys() { stock.remove(name) }
  stock
= {}
```

## Look up

### m[key]
Read or change the value of a key that is there for sure.
Words: index, brackets, lookup, at, access, operator[], missing key, no key
Form: `m[key]`

A missing key stops the program. Only `m[key] = value` can add one.

```duoryn
fn main() {
    var points = emptyMap<Text, Int>()
    points["Ada"] = 10
    points["Ada"] += 5
    print(points["Ada"])
}
```

```output
15
```

```duoryn stops
fn main() {
    var points = emptyMap<Text, Int>()
    points["Ada"] = 10
    print(points["Bo"])
}
```

```output
main.duo:4: the map has no key "Bo"
```

```edges
var stock = emptyMap<Text, Int>().put("tea", 1)
> stock["tea"]
= 1
> stock["milk"]
# Use `get` or `getOr` when the key can be missing.
! the map has no key "milk"
> stock["Tea"]
! the map has no key "Tea"
> stock["milk"] = 5
  stock
= {"tea":1,"milk":5}
> stock["milk"] += 5
  stock
# Only `=` adds a key, for counting write `stock.getOr("milk", 0) += 5`.
! the map has no key "milk"
> stock["tea"] += 5
  stock
= {"tea":6}
> stock[0]
# The number is taken as a key, not as a position.
x E206  type mismatch: expected Text, got Int, intText(n) makes a Text
> let fixed = emptyMap<Text, Int>()
  fixed["tea"] = 1
  fixed
x E208  fixed cannot change, declare it with var in line 2
> let numbers = emptyMap<Int, Text>()
  numbers[7]
! the map has no key 7
> stock.tea
x E210  unknown field tea of Map<Text, Int>, the value of a key is map[key], or map.getOr(key, other) when it can be missing
```

### get
Look up a key that can be missing.
Words: find, lookup, search, try_get, at, optional, value of key

The result is `Some(value)` or `None`, so you decide what happens without the key.

```duoryn
fn main() {
    var phones = emptyMap<Text, Text>()
    phones["Ada"] = "555-0101"
    for name in ["Ada", "Bo"] {
        match phones.get(name) {
            Some(phone) { print(name + ": " + phone) }
            None { print(name + " has no phone") }
        }
    }
}
```

```output
Ada: 555-0101
Bo has no phone
```

```edges
let stock = emptyMap<Text, Int>().put("tea", 0)
> stock.get("tea")
= Some(0)
> stock.get("milk")
= None
> emptyMap<Text, Int>().get("tea")
= None
> stock.get("tea") + 1
# Open the Option first, or use `getOr`.
x E206  type mismatch: expected Int, got Option<Int>, take the Option apart with match or getOr(value)
> stock.get("milk") == None
= true
> stock.get("milk").getOr(7)
= 7
> stock.get(1)
x E206  type mismatch: expected Text, got Int, intText(n) makes a Text
> stock.get("tea")?
x E209  ? behind an Option needs a function that returns an Option, write getOr(value) for a missing one or take it apart with match
```

### getOr
Get the value of a key, or another value when the key is missing.
Words: default, get or default, fallback, count words, frequency, group by, entry or_insert, setdefault, value_or

```duoryn
fn main() {
    var stock = emptyMap<Text, Int>()
    stock["tea"] = 12
    print(stock.getOr("tea", 0))
    print(stock.getOr("milk", 0))
}
```

```output
12
0
```

On the left side of a change it adds the missing key first. So one line counts, and one line puts things into groups.

```duoryn
fn main() {
    var count = emptyMap<Text, Int>()
    var byLetter = emptyMap<Text, List<Text>>()
    for name in ["Ada", "Bo", "Alan", "Ada"] {
        count.getOr(name, 0) += 1
        byLetter.getOr(name.slice(0, 1), []).push(name)
    }
    print(toJson(count))
    print(toJson(byLetter))
}
```

```output
{"Ada":2,"Bo":1,"Alan":1}
{"A":["Ada","Alan","Ada"],"B":["Bo"]}
```

```edges
var stock = emptyMap<Text, Int>().put("tea", 0)
> stock.getOr("tea", 9)
# The key is there, so its 0 counts.
= 0
> stock.getOr("milk", 9)
= 9
> let _amount = stock.getOr("milk", 9)
  stock
# Reading adds nothing.
= {"tea":0}
> stock.getOr("milk", 9) += 1
  stock
# A change adds the missing key.
= {"tea":0,"milk":10}
> stock.getOr("milk", 9) = 1
  stock
x E205  write map[key] = value
> stock.getOr("milk", "none")
x E206  type mismatch: expected Int, got Text, parseInt(text) reads a number
> stock.getOr("milk")
x E205  getOr of a map needs a key and the value for a missing one
> var groups = emptyMap<Text, List<Int>>()
  groups.getOr("a", []).push(1)
  groups.getOr("a", []).push(2)
  groups
= {"a":[1,2]}
> let groups = emptyMap<Text, List<Int>>()
  groups.getOr("a", []).push(1)
  groups
x E208  groups cannot change, declare it with var in line 2
```

### has
Find out whether a key is in the map.
Words: contains key, exists, in, contains, find, is set, member of a set

```duoryn
fn main() {
    var members = emptyMap<Int, Text>()
    members[17] = "Ada"
    print(members.has(17))
    print(members.has(18))
}
```

```output
true
false
```

```edges
let stock = emptyMap<Text, Int>().put("tea", 0)
> stock.has("tea")
# A value of 0 is a value as well.
= true
> stock.has("Tea")
= false
> stock.has("")
= false
> emptyMap<Int, Text>().has(0)
= false
> stock.has(0)
x E206  type mismatch: expected Text, got Int, intText(n) makes a Text
> stock.contains("tea")
x E205  contains(Map<Text, Int>, Text) does not fit a map, it has get(key), getOr(key, value), has(key), keys(), values(), len, put(key, value) and remove(key)
```

## Go through a map

### keys, values
Get all keys or all values as a list.
Words: iterate, loop over a map, for each, entries, all keys, sort a map, items

A `for` loop goes through a list, so take the keys and look up each value. Sort the keys when you want another order than that of the first `put`.

```duoryn
fn main() {
    var prices = emptyMap<Text, Int>()
    prices["tea"] = 250
    prices["cake"] = 390
    prices["jam"] = 320
    for name in prices.keys().sorted() { print(name + ":", prices[name]) }
    print("all together:", prices.values().sum())
}
```

```output
cake: 390
jam: 320
tea: 250
all together: 960
```

This sorts by the value, the highest first.

```duoryn
fn main() {
    var points = emptyMap<Text, Int>()
    points["Ada"] = 7
    points["Bo"] = 12
    points["Cy"] = 9
    print(points.keys().sortedBy(name => -points[name]).join(", "))
}
```

```output
Bo, Cy, Ada
```

```edges
let stock = emptyMap<Text, Int>().put("tea", 12).put("cup", 4).put("jam", 12)
> stock.keys()
# The order is that of the first `put`.
= ["tea","cup","jam"]
> stock.values()
= [12,4,12]
> stock.keys().sorted()
= ["cup","jam","tea"]
> emptyMap<Text, Int>().keys()
= []
> emptyMap<Text, Int>().values().sum()
= 0
> stock.put("tea", 1).keys()
= ["tea","cup","jam"]
> var copy = stock.keys()
  copy.push("milk")
  [copy.len, stock.len]
# The list is a copy.
= [4,3]
> stock.keys().filter(name => stock[name] == 12)
= ["tea","jam"]
> var total = 0
  for name in stock { total += stock[name] }
  total
x E206  for needs a List, Bytes or a range, map.keys() and map.values() make lists
```

### len
Get the number of keys.
Words: length, size, count, number of entries, how many, empty

```duoryn
fn main() {
    var visitors = emptyMap<Text, Bool>()
    for name in ["Ada", "Bo", "Ada"] { visitors[name] = true }
    print(visitors.len)
}
```

```output
2
```

```edges
> emptyMap<Text, Int>().len
= 0
> emptyMap<Text, Int>().put("a", 1).put("b", 1).len
= 2
> emptyMap<Text, Int>().put("a", 1).put("a", 2).len
# A key stands there only once.
= 1
> emptyMap<Text, Int>().put("a", 1).put("A", 1).len
= 2
> emptyMap<Text, Int>().put("a", 1).remove("a").len
= 0
> emptyMap<Text, Int>().size()
x E205  size(Map<Text, Int>) does not fit a map, it has get(key), getOr(key, value), has(key), keys(), values(), len, put(key, value) and remove(key)
```
