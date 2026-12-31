---
title: Files and packages
group: Syntax
summary: Split a program into several files, and use libraries and packages of your own.
from: Syntax
guide: Files and names; Local packages and the library; Packages of others
---

## Use another file

### use
Load a module, a file with functions that others have written or that you have put aside.
Words: import, include, require, module, library, package, header, several files, split a program
Form: `use NAME`

It stands at the top of the file. `use time` loads a module of the language, `use prices` your own file `prices.duo` beside this one, and `use orders/api` a file in a folder. After that you call the functions by their names.

```duoryn
use math

fn main() {
    print(pow(2.0, 10.0))
}
```

```output
1024
```

```edges
use math
> pow(2.0, 3.0)
= 8
> math.pow(2.0, 3.0)
# The name of the module may stand in front.
= 8
> pow(2, 3)
x E206  wrong arguments to pow: got (Int, Int), it is declared as fn pow(x: Float, y: Float) -> Float noalloc, toFloat(n) makes a Float
> isoDate(0)
x E205  unknown function: isoDate, add use time
> math.average([1.0])
# The function has another name, see [Mathematics](/docs/libraries/math): `mean`.
x E205  the module math has no average
> math.floor(2.5)
x E205  the module math has no floor, write floor(...) without a module
> use time
  1
# `use` stands at the top of the file.
x E205  unknown variable: use, a module is loaded with use name at the start of the file
> import time
  1
x E205  unknown variable: import, a module is loaded with use name at the start of the file
```

### as
Give a module another name in this file, or a field another name in JSON.
Words: alias, rename, import as, json name, field name, name clash
Form: `use NAME as OTHER`

You need it when two modules have the same file name. Write the new name in front of the function then.

```duoryn
use math as calc

fn main() {
    print(calc.pow(3.0, 2.0))
}
```

```output
9
```

In a record or an enum, `as` gives the name that stands in JSON.

```duoryn
record User { name: Text, mail: Text as "e-mail" }

fn main() {
    print(toJson(User { name: "Ada", mail: "ada@example.org" }))
}
```

```output
{"name":"Ada","e-mail":"ada@example.org"}
```

```edges
use math as calc
record User { name: Text, mail: Text as "e-mail" }
let ada = User { name: "Ada", mail: "ada@example.org" }
> calc.pow(3.0, 2.0)
= 9
> pow(3.0, 2.0)
# This still works, as long as nothing else has the name `pow`.
= 9
> math.pow(3.0, 2.0)
# The old name of the module is gone in this file.
x E205  unknown variable: math, did you mean match?
> ada.mail
# The program uses the name in front of `as`.
= "ada@example.org"
> fromJson<User>("{\"name\":\"Ada\",\"e-mail\":\"a@b.c\"}")
= Ok({"name":"Ada","e-mail":"a@b.c"})
> fromJson<User>("{\"name\":\"Ada\",\"mail\":\"a@b.c\"}")
= Err("missing value at /e-mail")
```

### private
Keep a function, a constant or a type inside of its file.
Words: public, export, visibility, hide, internal, static, pub, access
Form: `private fn NAME() { ... }`

Everything else can be used by every file that loads this one. A test in the same file can still call it.

```duoryn
private fn rounded(cents: Int) -> Int {
    return (cents + 2) / 5 * 5
}

fn cashPrice(cents: Int) -> Int {
    return rounded(cents)
}

fn main() {
    print(cashPrice(1998))
}
```

```output
2000
```

```edges
use math
private fn rounded(cents: Int) -> Int { return (cents + 2) / 5 * 5 }
> rounded(1998)
# In its own file it is a usual function.
= 2000
> math.mathCut(2.5)
# This function helps inside of the module, nobody else can call it.
x E205  mathCut is private in the module math
> mathCut(2.5)
x E205  unknown function: mathCut, it is private in the module math
> private let n = 5
  n
# It stands only in front of a declaration outside of functions.
x E205  unknown variable: private
```
