---
title: JSON of unknown form
group: Data and text
summary: Read, search, build and write JSON when nobody knows its fields before.
module: json
---

```duoryn
use json

fn main() {
    let data = fromJson<Json>("""{"user": {"name": "Ada", "tags": ["admin", 7]}}""")?
    print(data.jsonAt("/user/name")?.jsonText()?)
    match data.jsonAt("/user/tags")? {
        List(items) { for item in items { print(toJson(item)) } }
        else { print("no list") }
    }
}
```

```output
Ada
"admin"
7
```

When you know the fields, use a record with `fromJson` from the page [JSON](/docs/functions/json): it checks everything, names mistakes and is faster. This page is for the rest: settings that users invent, answers of services that change, and data that you only pass on.

`use json` gives the type `Json`. It is an enum with one variant for each kind of value: `Null`, `Bool(value)`, `Int(value)`, `Float(value)`, `Text(value)`, `List(items)` and `Map(fields)`.

| You want | Use |
| --- | --- |
| Read any JSON | `fromJson<Json>(text)?` |
| Take one value out | `value.jsonAt("/users/0/name")?.jsonText()?` |
| Go through all fields | `match value { Map(fields) { ... } else { ... } }` |
| Build JSON | `toJson(Json.List([Json.Int(5), Json.Null]))` |
| Keep one unknown field in a record | `record Event { kind: Text, data: Json }` |

## The type

### Json
Hold any value of JSON, and find out which kind it is.
Words: dynamic json, any, unknown, untyped, json object, json value, parse any json, dict, arbitrary data
Form: `fromJson<Json>(text)?`

A whole number that fits is an `Int`, every other number a `Float`. The fields of a `Map` keep their order.

A value with all 128 levels that JSON may have does not fit into another one. `toJson` then ends the request, so refuse such input when you write it into something else.

```duoryn
use json

record Event { kind: Text, data: Json }

fn shown(value: Json) -> Text {
    return match value {
        Null { "nothing" }
        Int(n) { "the number " + intText(n) }
        Text(text) { "the text " + text }
        Map(fields) { "an object with " + fields.keys().join(" and ") }
        else { "something else" }
    }
}

fn main() {
    let event = fromJson<Event>("""{"kind": "order", "data": {"id": 7, "note": "fast"}}""")?
    print(shown(event.data))
    print(shown(event.data.jsonAt("/id")?))
    var fields = emptyMap<Text, Json>()
    fields["ok"] = Json.Bool(true)
    fields["event"] = event.data
    print(toJson(Json.Map(fields)))
}
```

```output
an object with id and note
the number 7
{"ok":true,"event":{"id":7,"note":"fast"}}
```

```edges
use json
> toJson(fromJson<Json>(" [1, 2.5, null] ")?)
= "[1,2.5,null]"
> fromJson<Json>("5") == Ok(Json.Int(5))
= true
> fromJson<Json>("5.0") == Ok(Json.Float(5.0))
= true
> toJson(Json.Float(5.0))
# JSON has only one kind of number, so this comes back as an Int.
= "5"
> toJson(fromJson<Json>("12345678901234567890")?)
# A whole number beyond 64 bits becomes a Float, which has about 16 exact digits.
= "1.2345678901234567e19"
> fromJson<Json>("""{"a":1,"a":2}""").isOk()
# A name that stands twice is refused, since programs disagree about it.
= false
> fromJson<Json>("[1,]").isOk()
= false
> fromJson<Json>("").isOk()
= false
> fromJson<Json>("[".repeat(200)).isOk()
# At most 128 levels, so nobody can exhaust the memory with brackets.
= false
> Json.Null == Json.Null
= true
> Json.Int(1) == Json.Float(1.0)
= false
> Json.Text("a").name
= "Text"
```

## Take values out

### jsonAt
Get the part of a value at a place such as `/users/0/name`.
Words: json pointer, path, nested field, get key, index, lookup, dig

A place starts with `/`. Positions in a list count from 0. In a name `~1` stands for `/` and `~0` for `~`.

```duoryn
use json

fn main() {
    let data = fromJson<Json>("""{"users": [{"name": "Ada", "age": 36}]}""")?
    print(data.jsonAt("/users/0/name")?.jsonText()?)
    match data.jsonAt("/users/0/mail") {
        Ok(mail) { print(toJson(mail)) }
        Err(reason) { print(reason) }
    }
}
```

```output
Ada
there is nothing at "/users/0/mail"
```

```edges
use json
let data = fromJson<Json>("""{"list":[10,20],"a/b":true,"":0}""")?
> toJson(data.jsonAt("/list/1")?)
= "20"
> data.jsonAt("/list/2").isOk()
= false
> data.jsonAt("/list/01").isOk()
# Positions have no zeros in front.
= false
> toJson(data.jsonAt("/a~1b")?)
= "true"
> toJson(data.jsonAt("/")?)
# This is the field whose name is empty.
= "0"
> data.jsonAt("")? == data
= true
> match data.jsonAt("/list/x/y") { Ok(_) { "found" } Err(reason) { reason } }
= "there is nothing at \"/list/x\""
> match data.jsonAt("list") { Ok(_) { "found" } Err(reason) { reason } }
= "a place in JSON starts with /, found \"list\""
```

### jsonText, jsonInt, jsonFloat, jsonBool
Take the plain value out, or get an error that says what stands there.
Words: json to string, json to int, as string, as number, cast, convert

`jsonFloat` takes whole numbers too. Behind a missing or wrong value, `getOr` gives another one: `value.jsonInt().getOr(0)`.

```duoryn
use json

fn main() {
    let data = fromJson<Json>("""{"name": "tea", "price": 3, "sold": true}""")?
    print(data.jsonAt("/name")?.jsonText()?)
    print(data.jsonAt("/price")?.jsonFloat()? * 1.5)
    print(data.jsonAt("/sold")?.jsonBool()?)
    match data.jsonAt("/name")?.jsonInt() {
        Ok(n) { print(n) }
        Err(reason) { print(reason) }
    }
}
```

```output
tea
4.5
true
expected Int, found Text
```

```edges
use json
> Json.Text("a").jsonText()
= Ok("a")
> Json.Int(5).jsonText()
= Err("expected Text, found Int")
> Json.Int(5).jsonInt()
= Ok(5)
> Json.Float(5.5).jsonInt()
= Err("expected Int, found Float")
> Json.Int(5).jsonFloat()
= Ok(5)
> Json.Null.jsonBool()
= Err("expected Bool, found Null")
> Json.Null.jsonInt().getOr(0)
= 0
```
