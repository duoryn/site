---
title: Letters without accents
group: Data and text
summary: Find words that somebody has typed without their accents.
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
