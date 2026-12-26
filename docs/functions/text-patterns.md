---
title: Text patterns
group: Values
summary: Search, check, replace and split texts by a pattern, also called a regular expression.
module: pattern
---

A pattern describes a kind of text, such as "four digits, a dash, two digits". Use it when `contains`, `split` and `replace` of the page Text are not enough. The time of a search grows only with the length of the text, whatever the pattern is, so a pattern from a stranger cannot stop a server.

| Sign | Meaning |
| --- | --- |
| `.` | Any character except for a line end |
| `\\d`, `\\w`, `\\s` | A digit, a character of a word (letter A to Z, digit or `_`), white space |
| `[abc]`, `[a-z]`, `[^0-9]` | One character of this set, of this range, or any other than these |
| `x*`, `x+`, `x?` | Any number of times, at least once, at most once |
| `x{3}`, `x{2,5}` | 3 times, 2 to 5 times |
| `x*?` | As few times as possible |
| `a\|b` | `a` or `b` |
| `(x)`, `(?<name>x)` | A group whose text you can take out, and one with a name |
| `^`, `$`, `\\b` | The start of the text, the end, the edge of a word |
| `(?i)` at the start | Capital and small letters A to Z are the same |

In a program every backslash is written twice, because one alone starts an escape such as `\n`. So a digit is `"\\d"`, and a real point is `"\\."`.

## Make a pattern

### pattern
Prepare a pattern that stands in your program.
Words: regex, regexp, regular expression, compile, regcomp, std::regex

A mistake in the pattern stops the program. The preparation happens only once, also inside of a loop. A pattern that you use in several places belongs into a constant.

```duoryn
use pattern

const POSTCODE: Pattern = pattern("^\\d{5}$")

fn main() {
    print(matches(POSTCODE, "10115"))
    print(matches(POSTCODE, "1011"))
}
```

```output
true
false
```

### tryPattern
Prepare a pattern that comes from outside, such as a search field.
Words: regex from user, validate a regex, invalid pattern, error, safe

The error names the place of the mistake.

```duoryn
use pattern

fn main() {
    for search in ["te+a", "[abc"] {
        match tryPattern(search) {
            Ok(ready) { print(matches(ready, "green teea")) }
            Err(reason) { print(reason) }
        }
    }
}
```

```output
true
wrong pattern at position 4: a set without an end
```

### patternQuote
Put a text from outside into a pattern, so that it stands only for itself.
Words: escape regex, quote, special characters, literal, user input, point, plus

Without it, the point in `3.5` would match any character.

```duoryn
use pattern

fn main() {
    let word = "3.5"
    let whole = tryPattern("\\b" + patternQuote(word) + "\\b")?
    print(patternQuote(word))
    print(matches(whole, "version 3.5"))
    print(matches(whole, "version 345"))
}
```

```output
3\.5
true
false
```

## Check and search

### matches
Find out whether a pattern fits.
Words: test, is match, validate, check input, email, regex_match, regex_search, contains

It looks for the pattern anywhere in the text. Put `^` in front and `$` at the end when the whole text has to fit. Forgetting them is the most common mistake in a check of an input.

```duoryn
use pattern

fn main() {
    print(matches(pattern("\\d+"), "room 12"))
    print(matches(pattern("^\\d+$"), "room 12"))
    print(matches(pattern("(?i)^yes$"), "YES"))
}
```

```output
true
false
true
```

### firstMatch
Find the first place where a pattern fits, and take parts out of it.
Words: search, find, exec, capture group, groups, extract, regex_search, position

`groups[0]` is the whole match, `groups[1]` the text in the first pair of parentheses. `start` and `end` are positions for `slice`.

```duoryn
use pattern

fn main() {
    let line = "paid on 2026-12-24 in cash"
    match firstMatch(pattern("(\\d{4})-(\\d\\d)-(\\d\\d)"), line) {
        Some(found) {
            print(found.groups[0])
            print("year " + found.groups[1])
            print("at position " + intText(found.start))
        }
        None { print("no date") }
    }
}
```

```output
2026-12-24
year 2026
at position 8
```

### matchFrom
Find the first match from a position on.
Words: search from, next match, offset, continue searching, start position

The position counts bytes from 0. It is good for reading a text step by step. For all matches at once use `allMatches`.

```duoryn
use pattern

fn main() {
    let text = "a1 b22 c333"
    let digits = pattern("\\d+")
    match matchFrom(digits, text, 3) {
        Some(found) { print(found.groups[0] + " ends at " + intText(found.end)) }
        None { print("no more numbers") }
    }
}
```

```output
22 ends at 6
```

### allMatches
Get every match in a text as a list.
Words: find all, findall, global search, extract all, matchAll, sregex_iterator, list of matches

Matches never overlap. Without any match the list is empty.

```duoryn
use pattern

fn main() {
    let post = "Meet us in #rome or #oslo"
    let tags = allMatches(pattern("#(\\w+)"), post).map(found => found.groups[1])
    print(tags.join(", "))
}
```

```output
rome, oslo
```

### namedGroup
Take a part out of a match by its name.
Words: named capture group, group name, (?<name>), (?P<name>), extract field

Names are easier to read than numbers, and they stay right when you add a group.

```duoryn
use pattern

const ENTRY: Pattern = pattern("^(?<level>\\w+): (?<text>.*)$")

fn main() {
    match firstMatch(ENTRY, "error: disk full") {
        Some(found) {
            print(namedGroup(ENTRY, found, "level"))
            print(namedGroup(ENTRY, found, "text"))
        }
        None { print("another kind of line") }
    }
}
```

```output
error
disk full
```

## Replace and split

### replaceMatches
Put another text in the place of every match.
Words: substitute, sub, gsub, regex_replace, replace all, rearrange, mask, clean

In the new text `$1` or `$<name>` stands for a group, `$&` for the whole match, and `$$` for a dollar sign.

```duoryn
use pattern

fn main() {
    let date = pattern("(\\d{4})-(\\d\\d)-(\\d\\d)")
    print(replaceMatches(date, "due 2026-12-24", "$3.$2.$1"))
    print(replaceMatches(pattern("\\s+"), "too   many    blanks", " "))
}
```

```output
due 24.12.2026
too many blanks
```

### splitMatches
Cut a text at every match of a pattern.
Words: split by regex, tokenize, several separators, split on whitespace

Use it when there is more than one kind of separator. For one fixed separator `split` is enough.

```duoryn
use pattern

fn main() {
    let input = "tea, milk;bread  butter"
    print(toJson(splitMatches(pattern("[,;\\s]+"), input)))
}
```

```output
["tea","milk","bread","butter"]
```
