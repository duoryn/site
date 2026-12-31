---
title: Text patterns
group: Data and text
summary: Search, check, replace and split texts by a pattern, also called a regular expression.
module: pattern
guide: Text patterns
---

A pattern describes a kind of text, such as "four digits, a dash, two digits". Use it when `contains`, `split` and `replace` of [Text](/docs/functions/text) are not enough. The time of a search grows only with the length of the text, whatever the pattern is, so a pattern from a stranger cannot stop a server.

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

```edges
> matches(pattern("\\d"), "room 7")
= true
> matches(pattern("\d"), "room 7")
# Every backslash is written twice.
x E101  a text has no escape \d, use \n, \t, \", \\ or \u0041
> matches(pattern("[abc"), "abc")
# For a pattern from outside use `tryPattern`, which gives an error.
! wrong pattern at position 4: a set without an end
> matches(pattern(""), "abc")
# The empty pattern fits everywhere.
= true
> matches(pattern("a.c"), "a\nc")
= false
> matches(pattern("(?s)a.c"), "a\nc")
# With `(?s)` the point also stands for a line end.
= true
> matches(pattern("^.$"), "ä")
# The point is one character, not one byte.
= true
> matches(pattern("\\w"), "ä")
# Only A to Z, digits and `_` are characters of a word.
= false
> matches("a+", "aaa")
# Write `matches(pattern("a+"), "aaa")`.
x E206  wrong arguments to matches: got (Text, Text), it is declared as fn matches(p: Pattern, text: Text) -> Bool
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

```edges
fn finds(search: Text, text: Text) -> Result<Bool> { return Ok(matches(tryPattern(search)?, text)) }
> finds("te+a", "teea")
= Ok(true)
> finds("", "tea")
= Ok(true)
> finds("[abc", "tea")
= Err("wrong pattern at position 4: a set without an end")
> finds("(a", "tea")
= Err("wrong pattern at position 2: a group without an end")
> finds("a)", "tea")
= Err("wrong pattern at position 1: a closing parenthesis without an opening one")
> finds("*a", "tea")
= Err("wrong pattern at position 0: nothing to repeat")
> finds("a**", "tea")
= Err("wrong pattern at position 2: nothing to repeat")
> finds("[z-a]", "tea")
= Err("wrong pattern at position 4: a range from a larger to a smaller character")
> finds("a{1001}", "tea")
= Err("wrong pattern at position 1: a repetition has at most 1000 rounds")
> finds("a{,3}", "tea")
= Err("wrong pattern at position 1: a repetition needs its first number, write {0,3}")
> finds("a\\", "tea")
= Err("wrong pattern at position 2: a backslash at the end")
> finds("\\q", "tea")
= Err("wrong pattern at position 1: an unknown escape")
> finds("(a)\\1", "aa")
= Err("wrong pattern at position 4: a group cannot be named by its number inside a pattern")
> finds("a(?=b)", "ab")
= Err("wrong pattern at position 2: a look ahead or behind is not supported")
> finds("(?<x>a)(?<x>b)", "ab")
= Err("wrong pattern at position 10: a group name that is used twice")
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

```edges
> patternQuote("tea")
= "tea"
> patternQuote("3.5")
# The result is shown as JSON here, so the one backslash appears twice.
= "3\\.5"
> patternQuote("")
= ""
> patternQuote("a b")
= "a b"
> patternQuote("é+")
= "é\\+"
> patternQuote("a_1-b").len
= 6
> matches(tryPattern(patternQuote("1+1"))?, "1+1=2")
= true
> matches(tryPattern("1+1")?, "1+1=2")
# Without the function, the `+` means "at least once".
= false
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

```edges
> matches(pattern("b"), "abc")
= true
> matches(pattern("^b$"), "abc")
= false
> matches(pattern("a"), "")
= false
> matches(pattern("a*"), "")
# No `a` at all is fine for `*`.
= true
> matches(pattern("tea"), "Tea")
= false
> matches(pattern("(?i)tea"), "Tea")
= true
> matches(pattern("(?i)ä"), "Ä")
= false
> matches(pattern("^\\d+$"), "12\n")
# A line end at the end counts as well.
= false
> matches(pattern("^b"), "a\nb")
= false
> matches(pattern("(?m)^b"), "a\nb")
# With `(?m)` the signs `^` and `$` stand for every line.
= true
> matches(pattern("^cat|dog$"), "catalog")
# This means `^cat` or `dog$`, write `^(cat|dog)$` for the whole text.
= true
> matches(pattern("(a+)+$"), "a".repeat(50000) + "b")
# This is quick, although it takes ages in many other languages.
= false
> matches("abc", pattern("b"))
# The pattern stands in front.
x E206  wrong arguments to matches: got (Text, Pattern), it is declared as fn matches(p: Pattern, text: Text) -> Bool, toJson(value) makes a Text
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
            print("at position", found.start)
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

```edges
> firstMatch(pattern("\\d+"), "a12b345")
= Some({"start":1,"end":3,"groups":["12"],"places":[1,3]})
> firstMatch(pattern("\\d"), "tea")
= None
> firstMatch(pattern("x*"), "tea")
# An empty match is a match, use `+` for at least one.
= Some({"start":0,"end":0,"groups":[""],"places":[0,0]})
> firstMatch(pattern("(a)|(b)"), "b")
# A group that took no part is an empty text.
= Some({"start":0,"end":1,"groups":["b","","b"],"places":[0,1,-1,-1,0,1]})
> firstMatch(pattern("e"), "äe")
# The positions count bytes.
= Some({"start":2,"end":3,"groups":["e"],"places":[2,3]})
> firstMatch(pattern("<.*>"), "<b>x</b>")
= Some({"start":0,"end":8,"groups":["<b>x</b>"],"places":[0,8]})
> firstMatch(pattern("<.*?>"), "<b>x</b>")
# With `?` it takes as few characters as possible.
= Some({"start":0,"end":3,"groups":["<b>"],"places":[0,3]})
> firstMatch(pattern("(\\w)+"), "abc")
# A repeated group keeps its last text.
= Some({"start":0,"end":3,"groups":["abc","c"],"places":[0,3,2,3]})
> firstMatch(pattern("a|ab"), "ab")
# The first way that fits wins, not the longest.
= Some({"start":0,"end":1,"groups":["a"],"places":[0,1]})
> firstMatch(pattern("a"), "a") == None
= false
```

### matchFrom
Find the first match from a position on.
Words: search from, next match, offset, continue searching, start position

The position counts bytes from 0. One outside of the text or in the middle of a character stops the program. It is good for reading a text step by step. For all matches at once use `allMatches`.

```duoryn
use pattern

fn main() {
    let text = "a1 b22 c333"
    let digits = pattern("\\d+")
    match matchFrom(digits, text, 3) {
        Some(found) { print(found.groups[0], "ends at", found.end) }
        None { print("no more numbers") }
    }
}
```

```output
22 ends at 6
```

```edges
let digits = pattern("\\d+")
> matchFrom(digits, "a1 b22", 0)
= Some({"start":1,"end":2,"groups":["1"],"places":[1,2]})
> matchFrom(digits, "a1 b22", 2)
= Some({"start":4,"end":6,"groups":["22"],"places":[4,6]})
> matchFrom(digits, "a1 b22", 5)
# It starts in the middle of the number.
= Some({"start":5,"end":6,"groups":["2"],"places":[5,6]})
> matchFrom(digits, "a1 b22", 6)
= None
> matchFrom(digits, "a1 b22", 7)
! matchFrom needs a place where a character starts
> matchFrom(digits, "a1 b22", -1)
! matchFrom needs a place where a character starts
> matchFrom(digits, "ä1", 1)
# The position 1 is in the middle of the `ä`.
! matchFrom needs a place where a character starts
> matchFrom(digits, "ä1", 2)
# The `ä` has two bytes, so the next character starts at 2.
= Some({"start":2,"end":3,"groups":["1"],"places":[2,3]})
> matchFrom(pattern("^b"), "ab", 1)
# The sign `^` stays the start of the whole text.
= None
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

```edges
> allMatches(pattern("\\d+"), "1, 22").map(found => found.groups[0])
= ["1","22"]
> allMatches(pattern("\\d+"), "tea").len
= 0
> allMatches(pattern("\\d+"), "").len
= 0
> allMatches(pattern("aa"), "aaaa").len
# Matches do not overlap.
= 2
> allMatches(pattern("a*"), "baa").map(found => found.groups[0])
# The pattern also fits where no `a` stands.
= ["","aa",""]
> allMatches(pattern(""), "ab").map(found => found.start)
= [0,1,2]
> allMatches(pattern("."), "ä😀").map(found => found.groups[0])
= ["ä","😀"]
> allMatches(pattern("(\\w)=(\\d)?"), "a=1 b=").map(found => found.groups)
= [["a=1","a","1"],["b=","b",""]]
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

```edges
const PRICE: Pattern = pattern("(?<amount>\\d+)(?<cents>,\\d\\d)? (?<unit>\\w+)")
let found = firstMatch(PRICE, "12 euro").getOr(PatternMatch { start: 0, end: 0, groups: [] })
> namedGroup(PRICE, found, "amount")
x E210  missing field places of PatternMatch
> namedGroup(PRICE, found, "cents")
# This group took no part.
x E210  missing field places of PatternMatch
> namedGroup(PRICE, found, "Amount")
# A name that does not exist is a mistake in the program, so it stops.
x E210  missing field places of PatternMatch
> namedGroup(PRICE, found, "amount") == found.groups[1]
x E210  missing field places of PatternMatch
> allMatches(PRICE, "3 cups, 4 pots").map(one => namedGroup(PRICE, one, "unit"))
= ["cups","pots"]
> namedGroup(PRICE, firstMatch(PRICE, "12 euro"), "amount")
# A search can find nothing, so take the match out with `match` first.
x E206  wrong arguments to namedGroup: got (Pattern, Option<PatternMatch>, Text), it is declared as fn namedGroup(p: Pattern, found: PatternMatch, name: Text) -> Text, take the Option apart with match or getOr(value)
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

```edges
> replaceMatches(pattern("\\d"), "a1b2", "#")
= "a#b#"
> replaceMatches(pattern("\\d"), "tea", "#")
= "tea"
> replaceMatches(pattern("\\d"), "a1", "")
= "a"
> replaceMatches(pattern("\\d+"), "costs 5", "$$$&")
= "costs $5"
> replaceMatches(pattern("(\\w+) (\\w+)"), "Ada Bo", "$2 $1")
= "Bo Ada"
> replaceMatches(pattern("a"), "a", "$1")
# There is no group 1, so the text stays as it is.
= "$1"
> replaceMatches(pattern("(?<x>a)"), "a", "[$<x>|$<y>]")
# An unknown name gives nothing.
= "[a|]"
> replaceMatches(pattern("(a)"), "a", "$10")
# There is only one group, so this is group 1 and a `0`.
= "a0"
> replaceMatches(pattern("x*"), "ab", "-")
# An empty match counts at every place.
= "-a-b-"
> replaceMatches(pattern("^"), "tea", "> ")
= "> tea"
> replaceMatches(pattern("a"), "banana", "$")
= "b$n$n$"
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

```edges
> splitMatches(pattern(","), "a,b")
= ["a","b"]
> splitMatches(pattern(","), "a,,b,")
= ["a","","b",""]
> splitMatches(pattern(",+"), "a,,b")
= ["a","b"]
> splitMatches(pattern(","), "")
# As with `split`, an empty text gives one empty part.
= [""]
> splitMatches(pattern(","), "tea")
= ["tea"]
> splitMatches(pattern("\\s+"), " a b ")
# Use `trim()` first to avoid the empty parts.
= ["","a","b",""]
> splitMatches(pattern(""), "abc")
= ["a","b","c"]
> splitMatches(pattern("(,)"), "a,b")
# The separators are left out, also with a group.
= ["a","b"]
```
