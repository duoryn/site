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
