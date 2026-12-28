---
title: Text
group: Values
summary: Cut, search, replace, join and format texts, and turn them into bytes and back.
from: Text
---

A `Text` stands between double quotes and never changes: every function here gives a new text. Lengths and positions count bytes, not letters. For the letters a to z both are the same, but `é` has two bytes and an emoji four. The first position is 0.

| You want | Use |
| --- | --- |
| Join texts | `"Hello " + name`, or `list.join(", ")` |
| Put a number into a text | `intText(n)`, `x.fixed(2)` |
| Read a number from a text | `parseInt(text)?`, `parseFloat(text)?` |
| Compare | `a == b`, `a < b` |
| Search by a pattern, such as all dates | The module `pattern` |

## Length and parts

### len
Get the length of a text in bytes.
Words: length, size, strlen, number of characters, count, empty, is empty

An empty text is `text == ""`. For the number of characters use `text.chars().len`.

```duoryn
fn main() {
    let word = "café"
    print(word.len)
    print(word.chars().len)
}
```

```output
5
4
```

```edges
> "".len
= 0
> "abc".len
= 3
> "ä".len
# Bytes are counted, not letters.
= 2
> "ä".chars().len
= 1
> "😀".len
= 4
> "😀".chars().len
= 1
> "a\nb".len
# The `\n` in a text is one character.
= 3
> " ".len
# A blank counts as well, so `trim()` an input before you ask whether it is empty.
= 1
> "abc".length
x E210  unknown field length of Text, use len
> "abc".len()
= 3
```

### slice
Cut out a part of a text by its positions.
Words: substring, substr, cut, left, right, first characters, prefix, [0..3]

The second position is the first byte that is left out. Without it, the rest of the text follows. A position beyond the end or in the middle of a character stops the program, so use `trySlice` for a text from outside.

```duoryn
fn main() {
    let date = "2026-12-24"
    print(date.slice(0, 4))
    print(date.slice(5, 7))
    print(date.slice(date.len - 2))
}
```

```output
2026
12
24
```

```duoryn stops
fn main() {
    let name = "Bo"
    print(name.slice(0, 5))
}
```

```output
main.duo:3: slice from 0 to 5 outside range, the text has 2 bytes
```

```edges
let word = "hello"
> word.slice(1, 3)
= "el"
> word.slice(0, 0)
= ""
> word.slice(5)
# A cut that starts right at the end gives an empty text.
= ""
> word.slice(6)
! slice from 6 to 5 outside range, the text has 5 bytes
> word.slice(0, 6)
# Limit the end: `word.slice(0, min(6, word.len))`.
! slice from 0 to 6 outside range, the text has 5 bytes
> word.slice(3, 1)
! slice from 3 to 1 ends before it starts
> word.slice(-1)
# The last letter of an ASCII text is `word.slice(word.len - 1)`.
! slice from -1 to 5 outside range, the text has 5 bytes
> "Zoë".slice(0, 3)
# The `ë` has two bytes, and this cut would go through its middle.
! slice from 0 to 3 cuts through a character
> "Zoë".slice(0, 4)
= "Zoë"
> word[0]
# For a letter write `word.chars()[0]`.
x E206  a Text has no items, text.slice(from, to) is a part, text.chars()[i] a character and text.asBytes()[i] a byte
> word[1..3]
# Write `word.slice(1, 3)`.
x E206  a Text has no items, text.slice(from, to) is a part, text.chars()[i] a character and text.asBytes()[i] a byte
> word.substring(1, 3)
x E205  unknown function: substring, Duoryn has slice
```

### trySlice
Cut out a part of a text, with an error for a wrong position.
Words: safe substring, substring, checked, out of range, user input, truncate

Without the second position, everything up to the end follows, as with `slice`.

```duoryn
fn main() {
    let code = "DE"
    match code.trySlice(0, 5) {
        Ok(part) { print(part) }
        Err(reason) { print(reason) }
    }
    print(code.trySlice(0, 1)?)
}
```

```output
slice from 0 to 5 outside range, the text has 2 bytes
D
```

```edges
let word = "hello"
> word.trySlice(1, 3)
= Ok("el")
> word.trySlice(0, 6)
= Err("slice from 0 to 6 outside range, the text has 5 bytes")
> word.trySlice(-1, 2)
= Err("slice from -1 to 2 outside range, the text has 5 bytes")
> word.trySlice(3, 1)
= Err("slice from 3 to 1 ends before it starts")
> word.trySlice(5, 5)
= Ok("")
> "Zoë".trySlice(0, 3)
# A cut through the middle of a character is an error, too.
= Err("slice from 0 to 3 cuts through a character")
> word.trySlice(0, 9).getOr(word)
= "hello"
> word.trySlice(1)
= Ok("ello")
> word.trySlice(6)
= Err("slice from 6 to 5 outside range, the text has 5 bytes")
```

### chars
Get every character of a text as a list.
Words: characters, letters, iterate over a string, char array, index, first letter, reverse a string, unicode

`text[0]` does not exist. `text.chars()[0]` is the first character of a text that is not empty.

```duoryn
fn main() {
    let word = "Zoë"
    for letter in word.chars() { print(letter) }
    print(word.chars().reversed().join(""))
}
```

```output
Z
o
ë
ëoZ
```

```edges
> "Zoë".chars()
= ["Z","o","ë"]
> "".chars()
= []
> "a b".chars()
= ["a"," ","b"]
> "a\nb".chars()
= ["a","\n","b"]
> "😀!".chars()
= ["😀","!"]
> "e\u0301".chars()
# An accent that is written as a character of its own stays one here.
= ["e","́"]
> "abc".chars()[0]
= "a"
> "".chars()[0]
! list index 0 outside range, the list has 0 items
> "".chars().tryGet(0)
= Err("list index 0 outside range, the list has 0 items")
> "Zoë".chars()[2] == "ë"
= true
```

## Search

### contains
Find out whether a text has some other text in it.
Words: includes, has substring, strstr, find, search, is in, grep

Capital and small letters are different. Use `lower()` on both when that should not matter.

```duoryn
fn main() {
    let title = "Green tea, 100 g"
    print(title.contains("tea"))
    print(title.contains("green"))
    print(title.lower().contains("green"))
}
```

```output
true
false
true
```

```edges
> "tea".contains("ea")
= true
> "tea".contains("Tea")
= false
> "tea".contains("")
# The empty text is part of every text.
= true
> "".contains("tea")
= false
> "".contains("")
= true
> "tea time".contains(" ")
= true
> "tea".contains("tea time")
= false
> "a.b".contains(".")
# There are no special signs, a point is a point.
= true
> "room 7".contains(7)
x E205  wrong arguments to contains: got (Text, Int), write text.contains(part: Text) -> Bool or items.contains(value: T) -> Bool, intText(n) makes a Text
> "tea".includes("ea")
x E205  unknown function: includes, Duoryn has contains, a list has contains(value)
```

### startsWith, endsWith
Check how a text begins or ends.
Words: prefix, suffix, starts_with, ends_with, file extension, begins with

```duoryn
fn main() {
    let file = "invoice-17.pdf"
    print(file.endsWith(".pdf"))
    if file.startsWith("invoice-") { print("an invoice") }
}
```

```output
true
an invoice
```

```edges
> "photo.PNG".endsWith(".png")
= false
> "photo.PNG".lower().endsWith(".png")
= true
> "photo".startsWith("photo")
= true
> "photo".startsWith("photo.png")
= false
> "photo".startsWith("")
= true
> "".endsWith("a")
= false
> " photo".startsWith("photo")
# A blank in front counts, `trim()` removes it.
= false
> "über".startsWith("ü")
= true
```

### indexOf
Find the position where a part begins.
Words: find, position, search, strstr, strchr, index of substring, not found, -1, npos

Without a match the result is the length of the text, not -1. So `text.slice(0, at)` is the whole text then, but `text.slice(at + 1)` stops the program. Check with `contains` first when the part can be missing.

```duoryn
fn main() {
    let address = "ada@example.org"
    let at = address.indexOf("@")
    print(address.slice(0, at))
    print(address.slice(at + 1))
    if address.indexOf("#") == address.len { print("no # in it") }
}
```

```output
ada
example.org
no # in it
```

The second argument says where to start, so you can find the next match.

```duoryn
fn main() {
    let path = "home/ada/notes"
    let first = path.indexOf("/")
    print(path.indexOf("/", first + 1))
}
```

```output
8
```

```edges
let word = "banana"
> word.indexOf("b")
= 0
> word.indexOf("an")
= 1
> word.indexOf("an", 2)
= 3
> word.indexOf("x")
# Not found gives the length of the text, not -1.
= 6
> word.indexOf("x") == word.len
= true
> word.indexOf("")
= 0
> "".indexOf("a")
= 0
> "äb".indexOf("b")
# The position counts bytes, as `slice` does.
= 2
> word.indexOf("a", 6)
= 6
> word.indexOf("a", 7)
! search from 7 outside range, the text has 6 bytes
> word.indexOf("a", -1)
! search from -1 outside range, the text has 6 bytes
> word.slice(word.indexOf("x") + 1)
# Ask with `contains` first when the part can be missing.
! slice from 7 to 6 outside range, the text has 6 bytes
```

## Split and clean

### split
Cut a text into parts at every separator.
Words: strtok, tokenize, explode, separate, words of a sentence, csv, comma separated

Two separators next to each other give an empty part between them. For real CSV files with quotes use the module `csv`.

```duoryn
fn main() {
    let parts = "tea,milk,,bread".split(",")
    print(parts.len)
    print(parts[1])
    let words = "to  be".split(" ").filter(word => word != "")
    print(toJson(words))
}
```

```output
4
milk
["to","be"]
```

```edges
> "a,b".split(",")
= ["a","b"]
> "a,,b".split(",")
= ["a","","b"]
> ",a,".split(",")
= ["","a",""]
> "abc".split(",")
= ["abc"]
> "".split(",")
# An empty text gives one empty part.
= [""]
> "abc".split("")
# For the single characters use `chars()`.
! split needs a separator
> "a, b".split(",")
# The blank stays, remove it with `.map(part => part.trim())`.
= ["a"," b"]
> "a, b".split(",").map(part => part.trim())
= ["a","b"]
> "a--b---c".split("--")
= ["a","b","-c"]
> "a,b;c".split(",;")
# The whole separator has to fit, for one of several use `splitMatches` of the module `pattern`.
= ["a,b;c"]
> "key=a=b".split("=")
= ["key","a","b"]
> "aäb".split("ä")
= ["a","b"]
```

### lines
Cut a text into its lines.
Words: split lines, newline, line by line, read lines, \n, \r\n

It understands line ends of every system. An end of line at the very end gives no empty line.

```duoryn
fn main() {
    let file = "tea\nmilk\r\nbread\n"
    for line in file.lines() { print("- " + line) }
}
```

```output
- tea
- milk
- bread
```

```edges
> "a\nb".lines()
= ["a","b"]
> "a\nb\n".lines()
= ["a","b"]
> "a\r\nb".lines()
= ["a","b"]
> "a\rb".lines()
= ["a\rb"]
> "a\n\nb".lines()
= ["a","","b"]
> "".lines()
= []
> "\n".lines()
= [""]
> "abc".lines()
= ["abc"]
> " a \nb".lines()
# Blanks stay.
= [" a ","b"]
```

### trim
Remove the blanks at both ends of a text.
Words: strip, whitespace, remove spaces, trimmed, blanks, chomp, user input

Tabs and line ends go too. Blanks between words stay.

```duoryn
fn main() {
    let input = "  Ada Lovelace \n"
    print("[" + input.trim() + "]")
}
```

```output
[Ada Lovelace]
```

```edges
> "  tea ".trim()
= "tea"
> "\t tea\r\n".trim()
= "tea"
> "   ".trim()
= ""
> "".trim()
= ""
> "green  tea".trim()
= "green  tea"
> "\u00a0tea".trim()
# The first character is the non-breaking space of web pages, which stays.
= " tea"
> "--tea--".trim()
= "--tea--"
> "--tea--".trim("-")
x E205  wrong arguments to trim: got (Text, Text), write text.trim() -> Text
> let input = " tea "
  let _clean = input.trim()
  input
# The text itself never changes, use the result.
= " tea "
```

### isAscii
Find out whether a text has only plain characters, each of one byte.
Words: ascii, plain text, unicode, non-ascii, letters, encoding

In such a text the length in bytes is the number of characters.

```duoryn
fn main() {
    for name in ["tea", "thé"] { print(name, name.isAscii()) }
}
```

```output
tea true
thé false
```

```edges
> "".isAscii()
= true
> "a\n~".isAscii()
# Line breaks and signs count too.
= true
> "ä".isAscii()
= false
> "tea".asBytes().isAscii()
= true
> 5.isAscii()
x E205  wrong arguments to isAscii: got (Int), write text.isAscii() -> Bool or data.isAscii() -> Bool, intText(n) makes a Text
```

## Change

### replace
Put another text in the place of every match.
Words: substitute, replace all, swap, remove characters, delete a word, gsub

Replace with `""` to remove something.

```duoryn
fn main() {
    let phone = "030 / 12 34 56"
    print(phone.replace(" ", "").replace("/", "-"))
}
```

```output
030-123456
```

```edges
> "a-b-c".replace("-", "+")
# Every match is replaced, not only the first.
= "a+b+c"
> "abc".replace("x", "y")
= "abc"
> "abc".replace("b", "")
= "ac"
> "aaa".replace("aa", "b")
# Matches do not overlap.
= "ba"
> "abc".replace("", "-")
! replace needs a text to look for
> "".replace("a", "b")
= ""
> "Tea tea".replace("tea", "milk")
= "Tea milk"
> "a.b".replace(".", "\n")
= "a\nb"
> "ab".replace("a", "aa")
= "aab"
> var name = "Ada"
  name = name.replace("A", "I")
  name
= "Ida"
> "a1".replace("1", 2)
x E205  wrong arguments to replace: got (Text, Text, Int), write text.replace(old: Text, new: Text) -> Text, intText(n) makes a Text
```

### lower, upper
Turn all letters into small or capital ones.
Words: lowercase, uppercase, tolower, toupper, capital letters, case insensitive, compare ignoring case, capitalize

This works for the letters of all scripts and gives the same as JavaScript. The length can change: `ß` becomes `SS`.

```duoryn
fn main() {
    let answer = "Yes"
    print(answer.lower() == "yes")
    print("Résumé".upper())
}
```

```output
true
RÉSUMÉ
```

```edges
> "Tea 42!".lower()
= "tea 42!"
> "Tea 42!".upper()
= "TEA 42!"
> "".upper()
= ""
> "Äpfel".lower()
= "äpfel"
> "straße".upper()
= "STRASSE"
> "привет".upper()
= "ПРИВЕТ"
> "ΟΔΟΣ".lower()
# At the end of a word the Greek sigma has a form of its own.
= "οδος"
> "日本".upper()
# Many scripts have no capital letters.
= "日本"
> "TEA" == "tea"
= false
> "TEA".lower() == "tea".lower()
= true
> "tea".toUpperCase()
x E205  unknown function: toUpperCase, Duoryn has upper
```

### asciiLower, asciiUpper
Change only the letters A to Z, for names in protocols and for logins.
Words: ascii lowercase, header names, case insensitive login, safe compare, protocol

`lower()` turns the Kelvin sign `K` into an ordinary `k`, so somebody could take a name that looks like yours. `asciiLower()` leaves everything but A to Z alone.

```duoryn
fn main() {
    print("Content-Type".asciiLower())
    print("Zoë".asciiUpper())
}
```

```output
content-type
ZOë
```

```edges
> "ABC é".asciiLower()
= "abc é"
> "É".asciiLower()
= "É"
> "\u212a".lower()
= "k"
> "\u212a".asciiLower() == "k"
= false
> "".asciiUpper()
= ""
```

### repeat
Write a text several times in a row.
Words: multiply a string, line of dashes, separator, times, * 3

```duoryn
fn main() {
    print("Invoice")
    print("-".repeat(20))
}
```

```output
Invoice
--------------------
```

```edges
> "ab".repeat(3)
= "ababab"
> "ab".repeat(1)
= "ab"
> "ab".repeat(0)
= ""
> "".repeat(5)
= ""
> "ab".repeat(-1)
! expected a number of times from 0, found -1
> "ab".repeat(9000000000)
! a text or buffer has at most 1 GiB
> "ab" * 3
# Write `"ab".repeat(3)`.
x E206  a Text has no *, text.repeat(n) repeats it
> 3.repeat("ab")
x E205  wrong arguments to repeat: got (Int, Text), write text.repeat(n: Int) -> Text, intText(n) makes a Text
```

### padStart, padEnd
Fill a text up to a length, to make columns or leading zeros.
Words: pad, align, leading zeros, right align, left align, format, table, columns, setw, printf %5d, zero fill

It fills with blanks, or with the text that you give. A text that is already long enough stays as it is. This counts characters, not bytes.

```duoryn
fn main() {
    print("tea".padEnd(8, ".") + "2.50".padStart(6))
    print("butter".padEnd(8, ".") + "12.90".padStart(6))
    print("invoice " + intText(42).padStart(5, "0"))
}
```

```output
tea.....  2.50
butter.. 12.90
invoice 00042
```

```edges
> "7".padStart(3, "0")
= "007"
> "7".padStart(3)
= "  7"
> "7".padEnd(3, ".")
= "7.."
> "1234".padStart(3, "0")
# A longer text is not cut.
= "1234"
> "7".padStart(6, "ab")
= "ababa7"
> "7".padStart(3, "")
= "7"
> "é".padStart(3, ".")
# Characters are counted here, not bytes.
= "..é"
> "-7".padStart(4, "0")
# The zeros stand in front of the sign.
= "00-7"
> "7".padStart(-1, "0")
= "7"
> "7".padStart(0, "0")
= "7"
> 7.padStart(3, "0")
x E205  wrong arguments to padStart: got (Int, Int, Text), write text.padStart(n: Int) -> Text or text.padStart(n: Int, fill: Text) -> Text, intText(n) makes a Text
```

## Show and convert

### quoted
Put a text between quotes, so that a message shows exactly what was there.
Words: escape, quote, error message, debug, print control characters, repr, inspect

Line breaks appear as `\n`, and a long text is cut. For JSON use `toJson(text)`, which never cuts.

```duoryn
fn main() {
    let color = "gren\n"
    print("unknown color " + quoted(color))
}
```

```output
unknown color "gren\n"
```

```edges
> quoted("tea")
# The result is shown as JSON here, so each of its quotes has a backslash.
= "\"tea\""
> quoted("").len
= 2
> quoted("a\nb").len
# Two quotes, two letters, a backslash and an `n`.
= 6
> quoted("say \"hi\"")
= "\"say \\\"hi\\\"\""
> quoted("é") == "\"é\""
= true
> quoted("x".repeat(1000)).len
# A long text is cut.
= 285
> quoted("tab\there")
= "\"tab\\there\""
> quoted(5)
x E205  wrong arguments to quoted: got (Int), write quoted(text: Text) -> Text, intText(n) makes a Text
```

### asBytes
See a text as its bytes, the numbers from 0 to 255 behind it.
Words: bytes, char code, ascii code, ord, c_str, encode, utf-8, byte array

You rarely need it, because a Text can stand wherever Bytes are wanted. It gives you the number of a character, such as 65 for `A`. The way back is `asText()` or `tryText(data)`.

```duoryn
fn main() {
    let word = "Ada"
    print(word.asBytes()[0])
    let digit = "7".asBytes()[0] - 48
    print(digit + 1)
}
```

```output
65
8
```

```edges
> "A".asBytes()[0]
= 65
> "é".asBytes().len
= 2
> "".asBytes().len
= 0
> "".asBytes()[0]
! byte index 0 outside range, the buffer has 0 bytes
> "abc".asBytes().asText()
= "abc"
> "0".asBytes()[0]
= 48
> "a".asBytes()[0] - "A".asBytes()[0]
= 32
> "é".asBytes()[0]
# A letter outside of ASCII has several bytes, this is the first one.
= 195
```
