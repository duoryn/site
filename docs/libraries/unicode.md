---
title: Accents and forms of letters
group: Data and text
summary: Find words that somebody has typed without their accents, and make equal texts really equal.
module: unicode
---

```duoryn
use unicode

fn main() {
    let names = ["Émile", "Zoë", "Ada"]
    let typed = "zoe"
    print(names.filter(name => plainLetters(name).lower() == typed).join(", "))
}
```

```output
Zoë
```

People often type a name without its accents. Compare the plain letters of both sides, and keep the name itself as it is.

## Compare and search

### plainLetters
Take the accents away and keep everything else.
Words: remove accents, diacritics, normalize, NFKD, ascii, slug, transliterate, unaccent

```duoryn
use unicode

fn main() {
    print(plainLetters("Crème brûlée, Ångström"))
}
```

```output
Creme brulee, Angstrom
```

```edges
use unicode
> plainLetters("")
= ""
> plainLetters("tea")
= "tea"
> plainLetters("e\u0301")
# An e with an accent of its own.
= "e"
> plainLetters("ﬁ")
= "ﬁ"
> plainLetters("ß")
= "ß"
> plainLetters("中文")
= "中文"
> plainLetters("😀")
= "😀"
```

## Make equal texts equal

### nfc, nfd, nfkc, nfkd
Bring a text into one of the four standard forms of Unicode.
Words: normalize, normalization, canonical, composed, decomposed, same text, compare, user name

The letter `é` can be one character, or an `e` with an accent behind it. Both look the same, but they are different texts, so a search or a key in a map does not find the other one. Take `nfc` for everything that you compare or use as a key.

```duoryn
use unicode

fn main() {
    let typed = "caf\u00e9"
    let pasted = "cafe\u0301"
    print(typed == pasted)
    print(nfc(typed) == nfc(pasted))
}
```

```output
false
true
```

`nfd` takes the accents apart into characters of their own. `nfkc` and `nfkd` also make usual letters from others with the same meaning, such as `2` from `²`. That is good for searches and for names of users, but not for a text that somebody reads again.

```edges
use unicode
> nfc("")
= ""
> nfc("tea")
= "tea"
> nfc("e\u0301").chars().len
= 1
> nfd("\u00e9").chars().len
= 2
> nfkc("ﬁne")
= "fine"
> nfkc("m²")
= "m2"
> nfc("m²")
= "m²"
> nfkd("Ａ")
= "A"
> nfc("한글") == nfc(nfd("한글"))
= true
```

## Letters as readers count them

### letterStarts
Find where each letter of a text begins, as a reader counts them.
Words: grapheme, grapheme cluster, Intl.Segmenter, emoji length, count characters, cursor, truncate text, combining marks

An accent can be a character of its own, and a picture such as a family consists of several ones. A reader sees one letter in both cases. The result has the first byte of each letter, and the length of the text at its end.

```duoryn
use unicode

fn firstLetters(text: Text, count: Int) -> Text {
    let starts = letterStarts(text)
    return text.slice(0, starts[min(count, starts.len - 1)])
}

fn main() {
    let text = "cafe\u0301 👨‍👩‍👧!"
    print(text.len, "bytes,", text.chars().len, "characters,", letterStarts(text).len - 1, "letters")
    print(firstLetters(text, 4))
}
```

```output
26 bytes, 12 characters, 7 letters
café
```

Use it to cut a text or to move a cursor, so that no letter breaks apart.

```edges
use unicode
> letterStarts("")
= [0]
> letterStarts("tea")
= [0,1,2,3]
> letterStarts("é")
= [0,2]
> letterStarts("e\u0301x")
= [0,3,4]
> letterStarts("a\r\nb")
= [0,1,3,4]
```

### codesOf, isMark
Get the numbers of the characters of a text, and find the marks among them.
Words: code points, codePointAt, ord, charCodeAt, rune, unicode number, combining mark, diacritic

A mark belongs to the letter in front of it, such as an accent or a sign for a vowel.

```duoryn
use unicode

fn main() {
    for code in codesOf("e\u0301€") { print(code, isMark(code)) }
}
```

```output
101 false
769 true
8364 false
```

```edges
use unicode
> codesOf("")
= []
> codesOf("A")
= [65]
> codesOf("😀")
= [128512]
> isMark(65)
= false
```

## Texts from right to left

Arabic and Hebrew run from right to left, and numbers and English words inside of them from left to right. [draw](/docs/libraries/draw) and [ui](/docs/libraries/ui) show such texts correctly without your help. These functions are the rules below them, for a program that shows texts in another way. They take the characters as numbers from `codesOf`.

### lineDirection, directionLevels
Find out in which direction a line and each of its characters run.
Words: bidi, bidirectional, rtl, ltr, UAX 9, embedding level, dir auto, arabic, hebrew

`lineDirection` gives 1 for a line whose first letter runs from right to left, otherwise 0. `directionLevels` takes this number and gives one for each character: even ones run from left to right and odd ones from right to left. To show the line, turn around every row of characters at the highest level, then at the next lower one, down to 1.

```duoryn
use unicode

fn main() {
    let codes = codesOf("שלום 42")
    let base = lineDirection(codes)
    print(base)
    print(toJson(directionLevels(codes, base)))
}
```

```output
1
[1,1,1,1,1,2,2]
```

The number 42 has the level 2, so it stays readable inside of a line from right to left.

```edges
use unicode
> lineDirection(codesOf(""))
= 0
> lineDirection(codesOf("42"))
= 0
> directionLevels(codesOf("ab"), 0)
= [0,0]
> directionLevels(codesOf("ab"), 1)
= [2,2]
```

### directionOf, mirrored
Look up the direction of one character, and the bracket that looks the other way.
Words: bidi class, mirroring, brackets, parentheses, rtl

`directionOf` gives 0 for a letter from left to right, 1 for one from right to left, 2 for an Arabic one and other numbers for digits, signs and blanks. In a line from right to left a `(` has to look like a `)`, which `mirrored` tells.

```duoryn
use unicode

fn main() {
    print(codesOf("aאس").map(code => intText(directionOf(code))).join(" "))
    print(mirrored(codesOf("(")[0]) == codesOf(")")[0])
}
```

```output
0 1 2
true
```

```edges
use unicode
> mirrored(65)
= 65
> mirrored(91)
= 93
```
