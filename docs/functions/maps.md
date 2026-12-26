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
    for name in prices.keys().sorted() { print(name + ": " + intText(prices[name])) }
    print("all together: " + intText(prices.values().sum()))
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
