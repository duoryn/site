---
title: JSON
group: Data formats
summary: Turn your values into JSON text, and read JSON text back into checked values.
from: JSON
---

JSON is a text form for data that most programs and web services understand, such as `{"name":"tea","price":3}`. In Duoryn you describe the data with a `record`. Reading then checks every field for you.

| You want | Use |
| --- | --- |
| Send or save your own values | `toJson(value)` |
| Read JSON whose fields you know | `fromJson<Item>(text)?` |
| One value out of a large or unknown JSON text | `jsonGet(text, "/user/name")?` |

## Write

### toJson
Turn a value into a JSON text.
Words: stringify, serialize, encode, to json, print a record, print a list, dump, debug

Records, lists, maps, enums and Options all work, also inside of each other.

```duoryn
record Item { name: Text, price: Int, tags: List<Text> }

fn main() {
    let item = Item { name: "tea", price: 3, tags: ["hot", "green"] }
    print(toJson(item))
}
```

```output
{"name":"tea","price":3,"tags":["hot","green"]}
```

`print` takes only a Text, an Int, a Float or a Bool. So `toJson` is also the quick way to look at a list or a map.

```duoryn
fn main() {
    var stock = emptyMap<Text, Int>()
    stock["tea"] = 12
    stock["cake"] = 5
    print(toJson(stock))
    print(toJson([4, 7, 9]))
}
```

```output
{"tea":12,"cake":5}
[4,7,9]
```

A field can have another name in JSON. Write it behind `as`.

```duoryn
record User { id: Int, firstName: Text as "first_name" }

fn main() {
    print(toJson(User { id: 7, firstName: "Ada" }))
}
```

```output
{"id":7,"first_name":"Ada"}
```

### jsonQuote
Turn one text into a JSON string, with quotes around it.
Words: escape, quote, string literal, json string, backslash

You need this only when you put JSON together by hand. `toJson` does it by itself.

```duoryn
fn main() {
    let note = "She said \"yes\"\nand left"
    print("{\"note\":" + jsonQuote(note) + "}")
}
```

```output
{"note":"She said \"yes\"\nand left"}
```

## Read

### fromJson
Read a JSON text into a value of your own type, and check every field.
Words: parse, deserialize, decode, json to record, json to struct, read json, from string

Write the type between `<` and `>`. The `?` passes the error on when the text does not fit.

```duoryn
record Item { name: Text, price: Int }

fn main() {
    let item = fromJson<Item>("{\"name\":\"tea\",\"price\":3}")?
    print(item.name + " costs " + intText(item.price))
}
```

```output
tea costs 3
```

A list works the same way. Between three quotes, the quotes of the JSON need no backslash.

```duoryn
record Task { title: Text, done: Bool = false }

fn main() {
    let text = """[{"title": "Buy milk", "done": true}, {"title": "Call Bo"}]"""
    let tasks = fromJson<List<Task>>(text)?
    print(tasks.filter(task => !task.done).map(task => task.title).join(", "))
}
```

```output
Call Bo
```

What happens to a field that is missing depends on the record:

| In the record | The field is missing in the JSON |
| --- | --- |
| `price: Int` | An error |
| `price: Int = 5` | The value is 5 |
| `price: Option<Int>` | The value is `None`, also when the JSON says `null` |

Fields that the record does not have are ignored. A value of the wrong type is an error that names the place. Use `match` when the program has to go on after that.

```duoryn
record Item { name: Text, price: Int }

fn main() {
    match fromJson<List<Item>>("[{\"name\":\"tea\",\"price\":\"3\"}]") {
        Ok(items) { print(items.len) }
        Err(reason) { print("not accepted: " + reason) }
    }
}
```

```output
not accepted: expected Int at /0/price, found a text
```

## Take one value out

These two need no record. The second argument is a JSON Pointer: the way to the value, with a `/` in front of every name. The items of a list count from 0. A `/` that belongs to a name is written `~1`.

### jsonGet
Get one value out of a JSON text by its place.
Words: json path, json pointer, find field, extract, lookup, unknown json, dynamic json

The result is always a Text. Turn it into a number with `parseInt`. A place that does not exist is an error.

```duoryn
fn main() {
    let text = """{"user": {"name": "Ada", "age": 36}, "tags": ["admin", "staff"]}"""
    print(jsonGet(text, "/user/name")?)
    print(jsonGet(text, "/tags/0")?)
    print(parseInt(jsonGet(text, "/user/age")?)? + 1)
    print(jsonGet(text, "/user/email").getOr("no email"))
}
```

```output
Ada
admin
37
no email
```

A list or an object comes back as JSON, so you can hand it on to `fromJson`.

```duoryn
fn main() {
    let text = """{"status": "ok", "data": {"prices": [3, 5, 8]}}"""
    let prices = fromJson<List<Int>>(jsonGet(text, "/data/prices")?)?
    print(prices.sum())
}
```

```output
16
```

### jsonRaw
Get one value out of a JSON text exactly as JSON, a string with its quotes.
Words: raw json, json pointer, type of value, copy part of json

With `jsonGet`, the number `5` and the string `"5"` look the same. With `jsonRaw` you can tell them apart.

```duoryn
fn main() {
    let text = """{"id": "5", "count": 5}"""
    print(jsonGet(text, "/id")? + " and " + jsonGet(text, "/count")?)
    print(jsonRaw(text, "/id")? + " and " + jsonRaw(text, "/count")?)
}
```

```output
5 and 5
"5" and 5
```
