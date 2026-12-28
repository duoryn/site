---
title: JSON
group: Data
summary: Turn your values into JSON text, and read JSON text back into checked values.
from: JSON
guide: JSON
programs: report
---

JSON is a text form for data that most programs and web services understand, such as `{"name":"tea","price":3}`. In Duoryn you describe the data with a `record`. Reading then checks every field for you.

| You want | Use |
| --- | --- |
| Send or save your own values | `toJson(value)` |
| Read JSON whose fields you know | `fromJson<Item>(text)?` |
| One value out of a large or unknown JSON text | `jsonGet(text, "/user/name")?` |
| JSON whose fields nobody knows before | The type `Json` in the library [JSON of unknown form](/docs/libraries/json) |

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

`print` shows texts, numbers and Bool values only. So `toJson` is also the quick way to look at a list or a map.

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

A price is best a [Decimal](/docs/libraries/decimal). In JSON it is a number with all its digits, and `fromJson` reads it back exactly, also from a text such as `"19.99"`.

```duoryn
use decimal

record Order { name: Text, price: Decimal }

fn main() {
    let order = fromJson<Order>("""{"name":"tea","price":19.99}""")?
    print(order.price * 3)
    print(toJson(Order { name: "cup", price: order.price + 0.01 }))
}
```

```output
59.97
{"name":"cup","price":20}
```

```edges
record Item { name: Text, price: Option<Int> }
enum Color { Red, Green }
enum Shape { Circle(radius: Int), Box(width: Int, height: Int), Empty }
> toJson("tea")
# Here the result is shown as JSON itself, so its quotes have a backslash.
= "\"tea\""
> toJson("tea").len
= 5
> toJson("a\nb").len
# The line end becomes a backslash and an `n`.
= 6
> toJson("ä").len
# Letters outside of ASCII stay as they are, this one has two bytes.
= 4
> toJson(emptyList<Int>())
= "[]"
> toJson(Item { name: "tea", price: None })
= "{\"name\":\"tea\",\"price\":null}"
> toJson(Item { name: "tea", price: Some(3) })
= "{\"name\":\"tea\",\"price\":3}"
> toJson([Some(1), None])
= "[1,null]"
> toJson(Color.Red)
= "\"Red\""
> toJson([Shape.Circle(2), Shape.Box(3, 4), Shape.Empty])
= "[{\"type\":\"Circle\",\"radius\":2},{\"type\":\"Box\",\"width\":3,\"height\":4},{\"type\":\"Empty\"}]"
> toJson(1.0)
# A whole Float has no point.
= "1"
> toJson(0.1 + 0.2)
= "0.30000000000000004"
> toJson(1.0 / 0.0)
# JSON has no form for `inf` and `NaN`, so they become `null`.
= "null"
> toJson(0.0 / 0.0)
= "null"
> toJson(9223372036854775807)
# JavaScript is exact only up to 9007199254740991, so send large ids as a Text.
= "9223372036854775807"
> toJson(bytes(2))
x E206  Bytes has no JSON form, use a Text, for example base64(data) from crypto
> toJson(emptyMap<Int, Bool>().put(7, true))
= "{\"7\":true}"
> toJson(Ok(1))
x E206  Result<Int> has no JSON form
> toJson()
x E205  wrong arguments to toJson: got (), write toJson(value: T) -> Text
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

```edges
> jsonQuote("tea").len
= 5
> jsonQuote("").len
= 2
> jsonQuote("\"").len
= 4
> jsonQuote("\u0001").len
# A control character becomes six signs such as `\u0001`.
= 8
> jsonQuote("ä") == "\"ä\""
= true
> jsonQuote("</script>")
= "\"</script>\""
> jsonQuote("a\\b") == toJson("a\\b")
= true
> jsonQuote(5)
# A number needs no quotes, write `intText(5)`.
x E205  wrong arguments to jsonQuote: got (Int), write jsonQuote(text: Text) -> Text, intText(n) makes a Text
> fromJson<Text>(jsonQuote("a\tb"))
= Ok("a\tb")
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
    print(item.name, "costs", item.price)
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

```edges
record Item { name: Text, price: Int, note: Option<Text>, count: Int = 1 }
enum Color { Red, Green }
> fromJson<Item>("""{"name":"tea","price":3}""")
= Ok({"name":"tea","price":3,"note":null,"count":1})
> fromJson<Item>("""{"name":"tea"}""")
= Err("missing value at /price")
> fromJson<Item>("""{"name":"tea","price":null}""")
= Err("expected Int at /price, found null")
> fromJson<Item>("""{"name":"tea","price":3,"note":null,"count":null}""")
# A default value stands in for a missing field, not for `null`.
= Err("expected Int at /count, found null")
> fromJson<Item>("""{"name":"tea","price":"3"}""")
= Err("expected Int at /price, found a text")
> fromJson<Item>("""{"name":"tea","price":3.5}""")
= Err("expected Int at /price, found another number")
> fromJson<Item>("""{"name":"tea","price":3,"color":"red"}""")
# A field that the record does not have is ignored.
= Ok({"name":"tea","price":3,"note":null,"count":1})
> fromJson<Item>("""{"Name":"tea","price":3}""")
= Err("missing value at /name")
> fromJson<Item>("""{"name":"tea","price":3,"price":4}""")
= Err("name occurs twice at /price")
> fromJson<Item>("[]")
= Err("expected an object at the top level, found a list")
> fromJson<Item>("")
= Err("invalid JSON at byte 0: the text ends too early")
> fromJson<List<Int>>("[1,2,]")
= Err("invalid JSON at byte 5: a comma stands in front of the end")
> fromJson<List<Int>>("[1,2] x")
= Err("invalid JSON at byte 6: expected nothing more behind the value")
> fromJson<List<Int>>(" [1, 2]\n")
= Ok([1,2])
> fromJson<List<Int>>("[]")
= Ok([])
> fromJson<Int>("3.0")
= Err("expected Int at the top level, found another number")
> fromJson<Int>("9223372036854775808")
= Err("Int outside 64 bits at the top level")
> fromJson<Float>("3")
= Ok(3)
> fromJson<Bool>("True")
= Err("invalid JSON at byte 0: expected a value")
> fromJson<Text>("tea")
# A JSON text stands in quotes.
= Err("invalid JSON at byte 0: expected a value")
> fromJson<Text>("'tea'")
= Err("invalid JSON at byte 0: a text needs double quotes")
> fromJson<Text>("\"\\u00e4\"")
= Ok("ä")
> fromJson<Color>("\"Green\"")
= Ok("Green")
> fromJson<Color>("\"Blue\"")
= Err("expected Red or Green at the top level, found another text")
> fromJson<Map<Text, Int>>("""{"tea":3}""")
= Ok({"tea":3})
> fromJson<Map<Int, Text>>("""{"x":"tea"}""")
= Err("expected an Int as name at /x")
> fromJson("[1]")
x E205  wrong arguments to fromJson: got (Text), write fromJson<T>(text: Text) -> Result<T>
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

```edges
let text = """{"user":{"name":"Ada","age":36},"tags":["a","b"],"none":null,"a/b":1,"":2}"""
> jsonGet(text, "/user/name")
= Ok("Ada")
> jsonGet(text, "/user/age")
= Ok("36")
> jsonGet(text, "/user")
= Ok("{\"name\":\"Ada\",\"age\":36}")
> jsonGet(text, "/none")
# A `null` comes back as this word.
= Ok("null")
> jsonGet(text, "/user/email")
= Err("no value at /user/email")
> jsonGet(text, "/User")
= Err("no value at /User")
> jsonGet(text, "/tags/1")
= Ok("b")
> jsonGet(text, "/tags/2")
= Err("no value at /tags/2")
> jsonGet(text, "/tags/-1")
= Err("expected a number for a list in the JSON pointer /tags/-1")
> jsonGet(text, "/tags/x")
= Err("expected a number for a list in the JSON pointer /tags/x")
> jsonGet(text, "/user/name/first")
= Err("no value at /user/name/first")
> jsonGet(text, "user")
= Err("expected a JSON pointer such as /users/0/name, found user")
> jsonGet(text, "/a~1b")
= Ok("1")
> jsonGet(text, "/")
# This is the field whose name is empty.
= Ok("2")
> jsonGet(text, "") == Ok(text)
# The empty place is the whole text.
= true
> jsonGet("[1, 2", "/0")
# The whole text has to be right, also behind the place.
= Err("invalid JSON at byte 5: the text ends too early")
> jsonGet("", "/a")
= Err("invalid JSON at byte 0: the text ends too early")
> jsonGet("""{"a":1,"a":2}""", "/a")
= Err("a name occurs twice on the way to /a")
> jsonGet(text, "/user/name")? + "!"
= "Ada!"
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

```edges
let text = """{"id":"5","count":5,"list":[1, 2],"none":null}"""
> jsonRaw(text, "/count")
= Ok("5")
> jsonRaw(text, "/id")
# The quotes belong to the result.
= Ok("\"5\"")
> jsonRaw(text, "/none")
= Ok("null")
> jsonRaw(text, "/list")
= Ok("[1, 2]")
> jsonRaw(text, "/price")
= Err("no value at /price")
> jsonRaw("\"a\\u0041\"", "")?.len
# Escapes stay as they are.
= 9
> jsonRaw(text, "/id")?.startsWith("\"")
# This tells a text from a number.
= true
> jsonRaw("{", "/a")
= Err("invalid JSON at byte 1: the text ends too early")
```
