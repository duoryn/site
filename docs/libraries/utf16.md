---
title: UTF-16 positions
group: Data and text
summary: Lengths, positions and order of texts as JavaScript, Java and editors count them.
module: utf16
---

```duoryn
use utf16

fn main() {
    let text = "Zoë 😀 hello"
    print(text.len, utf16Length(text))
    // An editor says that the word begins at position 7.
    print(utf16Slice(text, 7, 12))
}
```

```output
15 12
hello
```

Duoryn counts the bytes of a text. JavaScript, Java, C#, Windows and most editors count units of 16 bits: `é` is one, and an emoji is two. Take this module when a position comes from such a program or goes to one. For everything else use the functions of [Text](/docs/functions/text), which are faster.

Each function reads the text from its start. For a loop over many positions call `utf16Units` once.

## Count and cut

### utf16Length
Get the length that `text.length` has in JavaScript.
Words: javascript length, string length, characters, utf-16, code units, maxlength

```duoryn
use utf16

fn main() {
    let name = "Zoé 😀"
    print(utf16Length(name), name.len, name.chars().len)
}
```

```output
6 9 5
```

```edges
use utf16
> utf16Length("")
= 0
> utf16Length("abc")
= 3
> utf16Length("é")
= 1
> utf16Length("中")
= 1
> utf16Length("😀")
= 2
> utf16Length("e\u0301")
# An e and an accent of its own are two characters.
= 2
```

### utf16Slice
Get the part between two positions, like `text.slice(from, to)` in JavaScript for positions from 0 on.
Words: substring, slice, cut, part, range of an editor

```duoryn
use utf16

fn main() {
    let text = "a😀b"
    print(utf16Slice(text, 1, 3))
    print(utf16Slice(text, 3, 4))
}
```

```output
😀
b
```

```edges
use utf16
> utf16Slice("hello", 1, 3)
= "el"
> utf16Slice("hello", -5, 99)
# Positions outside of the text count as its ends.
= "hello"
> utf16Slice("hello", 3, 1)
= ""
> utf16Slice("😀", 0, 1)
# Half of a character is no text, so the sign for an unreadable one stands there.
= "�"
> utf16Slice("a😀b", 2, 4)
= "�b"
```

### tryUtf16Slice
Get the part between two positions, or an error when one of them is in the middle of a character.
Words: substring, slice, safe, checked, strict, editor position, surrogate

```duoryn
use utf16

fn main() {
    print(tryUtf16Slice("a😀b", 1, 3)?)
    match tryUtf16Slice("a😀b", 2, 4) {
        Ok(part) { print(part) }
        Err(reason) { print(reason) }
    }
}
```

```output
😀
the position 2 is in the middle of a character
```

```edges
use utf16
> tryUtf16Slice("hello", 1, 3)
= Ok("el")
> tryUtf16Slice("hello", 0, 9)
# Positions outside of the text count as its ends.
= Ok("hello")
> tryUtf16Slice("hello", 3, 1)
= Ok("")
> tryUtf16Slice("", 0, 0)
= Ok("")
> tryUtf16Slice("😀", 0, 1)
= Err("the position 1 is in the middle of a character")
```

### utf16At
Get the number of the unit at a position, like `text.charCodeAt(at)`.
Words: charCodeAt, code unit, character code, surrogate

```duoryn
use utf16

fn main() {
    print(utf16At("tea", 0).getOr(0))
    print(utf16At("tea", 9).getOr(0))
}
```

```output
116
0
```

```edges
use utf16
> utf16At("é", 0)
= Some(233)
> utf16At("😀", 0)
= Some(55357)
> utf16At("😀", 1)
= Some(56832)
> utf16At("", 0)
= None
> utf16At("a", -1)
= None
```

### utf16Position
Turn a place in bytes, for example from `indexOf`, into a position in units.
Words: convert offset, byte offset, indexOf javascript, column, editor position

```duoryn
use utf16

fn main() {
    let text = "Zoé: tea"
    let place = text.indexOf("tea")
    print(place, utf16Position(text, place))
}
```

```output
6 5
```

```edges
use utf16
> utf16Position("abc", 2)
= 2
> utf16Position("éa", 2)
= 1
> utf16Position("éa", 0)
= 0
> utf16Position("a", 5)
# A place behind the end counts as the end.
= 1
```

## All units

### utf16Units, utf16Text
Turn a text into the list of its units and back.
Words: code units, fromCharCode, String.fromCharCode, char codes, array of characters

```duoryn
use utf16

fn main() {
    let units = utf16Units("a😀")
    print(units.len, units[0])
    print(utf16Text(units) == "a😀")
}
```

```output
3 97
true
```

```edges
use utf16
> utf16Units("é")
= [233]
> utf16Units("")
= []
> utf16Text([72, 105])
= "Hi"
> utf16Text([55357, 56832])
= "😀"
> utf16Text([55357])
# The first half without the second one.
= "�"
> utf16Text([65536])
! expected units from 0 to 65535, found 65536
```

## Order

### utf16Compare
Order two texts as `<` and `sort()` do in JavaScript: -1, 0 or 1.
Words: compare strings, sort like javascript, localeCompare, order

The order differs from `a < b` in Duoryn only when emojis and other rare characters meet some special ones.

```duoryn
use utf16

fn main() {
    print(utf16Compare("a", "b"), utf16Compare("b", "a"), utf16Compare("a", "a"))
}
```

```output
-1 1 0
```

```edges
use utf16
> utf16Compare("a", "ab")
= -1
> utf16Compare("Z", "a")
# Capital letters come first.
= -1
> utf16Compare("😀", "\uffff")
= -1
> "😀" < "\uffff"
# Here Duoryn orders the other way round, by the number of the character.
= false
> utf16Compare("", "")
= 0
```

### utf16Key
Sort texts in the order that `sort()` has in JavaScript.
Words: sort like javascript, sort strings, sort key, same order as the browser

The result is only for sorting and comparing. For nearly all texts it is the text itself.

```duoryn
use utf16

fn main() {
    let names = ["tea", "Zoé", "milk"]
    print(names.sortedBy(name => utf16Key(name)).join(", "))
}
```

```output
Zoé, milk, tea
```

```edges
use utf16
> utf16Key("tea") == "tea"
= true
> utf16Key("😀") < utf16Key("\uffff")
= true
> "😀" < "\uffff"
= false
> utf16Key("") == ""
= true
```
