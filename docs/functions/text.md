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

### trySlice
Cut out a part of a text, with an error for a wrong position.
Words: safe substring, substring, checked, out of range, user input, truncate

It always takes two positions.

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

### lower, upper
Turn all letters into small or capital ones.
Words: lowercase, uppercase, tolower, toupper, capital letters, case insensitive, compare ignoring case, capitalize

Only the letters A to Z change. `É` and `ä` stay as they are.

```duoryn
fn main() {
    let answer = "Yes"
    print(answer.lower() == "yes")
    print("Résumé".upper())
}
```

```output
true
RéSUMé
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
