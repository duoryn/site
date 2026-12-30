---
title: Names and values
group: Syntax
summary: Give values a name, change them, and write numbers and texts.
from: Syntax
guide: Texts over several lines; Constants
---

## Names and values

### let
Give a value a name that never changes.
Words: variable, constant, declare, assign, immutable, auto, const local, name a value
Form: `let NAME = VALUE`

The type comes from the value. You can write it down with `let count: Int = 3`. A name consists of letters a to z, digits and `_`, and it can stand for one value only: a second `let price` in the same function is an error while the first one is still in use. So is a name that no later line uses.

```duoryn
fn main() {
    let price = 250
    let count = 3
    let total = price * count
    print(total)
}
```

```output
750
```

```edges
> let price = 250
  price = 300
  price
x E208  price cannot change, declare it with var in line 2
> let price = 250
  let price = 300
  price
x E205  price is the name of another variable of this function, choose a new one
> if true { let inside = 5 print(inside) }
  inside
# A name ends with the braces around it.
x E205  unknown variable: inside
> let price = 250
  1
x E501  nothing uses price, delete this line, or call it _price when only the work matters
> let _price = 250
  1
# A name with `_` in front may stay unused.
= 1
> let price: Float = 2
  price
x E206  type mismatch: expected Float, got Int, toFloat(n) makes a Float
> let price: Int
  price
# Every name needs its first value.
x E100  expected =, found let in line 3, a variable needs its first value, such as var x = 0
> let names = []
  names.len
# Write `let names: List<Text> = []`.
x E206  an empty list needs its type here, such as emptyList<Int>()
> let price = 250
  Price
# Capital and small letters are different.
x E205  unknown variable: Price, did you mean price?
> let größe = 5
  größe
x E107  öß can stand only in a text or a comment, names use the letters a to z, digits and _
> let 2nd = 5
  2nd
x E104  expected a name, found the number 2
> let for = 5
  1
x E104  for is a word of the language, choose another name
```

### var
Give a value a name and change it later.
Words: variable, mutable, change, assign, counter, let mut, reassign
Form: `var NAME = VALUE`

Write `var` only once. After that, `NAME = VALUE` puts another value of the same type in its place. Parameters, loop variables and names made with `let` cannot change.

A `var` outside of functions keeps its value from one call to the next, see [exchange](/docs/functions/memory#exchange).

```duoryn
fn main() {
    var status = "waiting"
    print(status)
    status = "done"
    print(status)
}
```

```output
waiting
done
```

```edges
> var n = 5
  n = 6
  n
= 6
> var n = 5
  let copy = n
  n = 6
  copy
# `copy` has a value of its own.
= 5
> var n = 5
  n = "six"
  n
x E206  type mismatch: expected Int, got Text, parseInt(text) reads a number
> var n = 5
  var n = 6
  n
# Leave out the second `var` to change the value.
x E205  n is the name of another variable of this function, choose a new one
> total = 5
  total
# The first time it needs `var` or `let` in front.
x E205  unknown variable: total, a new variable is written let total = ..., or var for one that changes
> var n: Int
  n = 5
  n
# Every name needs its first value, such as `var n = 0`.
x E100  expected =, found n in line 3, a variable needs its first value, such as var x = 0
> var n = 5
  n = 6
  1
x E501  nothing reads n, other lines only change it, delete it there and here, or call it _n when only the work matters
> for i in 0..3 { i = 5 }
  1
x E208  i cannot change here, copy it first: var other = i
> var a = 1
  var b = 2
  let old = a
  a = b
  b = old
  [a, b]
# Two values change places with the help of a third name.
= [2,1]
> var a = 1
  var b = 2
  a = b = 3
  a
# One line gives a value to one name.
x E104  expected a value, found =
```

### +=, -=, *=, /=, %=
Change a number by adding, subtracting, multiplying or dividing.
Words: increment, decrement, i++, i--, add to a variable, count up, plus equals
Form: `NAME += VALUE`

`count += 1` means `count = count + 1`. There is no `count++`. `+=` also joins something to a text or a list.

```duoryn
fn main() {
    var points = 10
    points += 5
    points -= 3
    points *= 2
    print(points)
    var line = "tea"
    line += ", milk"
    print(line)
}
```

```output
24
tea, milk
```

```edges
var n = 7
> n += -10
  n
= -3
> n /= 2
  n
# An Int stays an Int, the decimals are cut off.
= 3
> n %= 4
  n
= 3
> n++
  n
x E104  expected a value, found +, write i += 1
> n += 0.5
  n
x E206  type mismatch: expected Int, got Float, toFloat(n) turns the Int into a Float, x.toInt() drops the decimals of the Float
> n /= 0
  n
! division by zero
> n *= 9223372036854775807
  n
! integer overflow, the result needs more than 64 bits
> let price = 5
  price += 1
  price
x E208  price cannot change, declare it with var in line 2
> var line = "tea"
  line += 5
  line
x E206  type mismatch: expected Text, got Int, intText(n) makes a Text
> var list = [1, 2]
  list += [3]
  list
= [1,2,3]
> var list = [1, 2]
  list += 3
  list
# One item is added with `list.push(3)`.
x E206  type mismatch: expected List<Int>, got Int
> var x = 0.1
  x += 0.2
  x
# A Float has a small error, money is counted in cents.
= 0.30000000000000004
```

### const
Name a value that the whole program can use.
Words: constant, global, define, static, constexpr, fixed value, limit
Form: `const NAME = VALUE`

A constant stands outside of functions. There are no global variables that change: give such values to functions instead. Write the type for a list, a map or the result of a function.

```duoryn
const MAX_TRIES = 3
const COLORS: List<Text> = ["red", "green", "blue"]

fn main() {
    print("You have", MAX_TRIES, "tries.")
    print(COLORS[0])
}
```

```output
You have 3 tries.
red
```

```edges
const LIMIT = 3
const COLORS: List<Text> = ["red", "green"]
const DAY = 24 * 60 * 60
> DAY
= 86400
> LIMIT = 4
  LIMIT
x E208  LIMIT is a constant and cannot change, copy it into a var first
> COLORS.push("blue")
  COLORS
x E208  COLORS is a constant and cannot change, copy it into a var first
> var mine = COLORS
  mine.push("blue")
  mine.len - COLORS.len
# The copy has one item more, the constant is as before.
= 1
> COLORS[2]
! list index 2 outside range, the list has 2 items
> limit
# Capital and small letters are different.
x E205  unknown variable: limit
> let LIMIT = 5
  LIMIT
# In a function, its own name comes first.
= 5
> const SIZE = 5
  SIZE
x E205  unknown variable: const, a name inside a function is declared with let
```

### Int, Float, Bool, Text
The four simple types of values: whole numbers, decimal numbers, yes or no, and text.
Words: type, integer, double, string, boolean, int64, long, str, char, decimal number, data types
Form: `let NAME: TYPE = VALUE`

A type says what kind of value a name holds. Nothing changes its type by itself, so convert it: `intText(5)` gives the text `5`, `toFloat(5)` the Float `5.0`, `parseInt("5")?` the Int. In the program a Float always has a point, such as `2.0`, but `print(2.0)` shows `2`.

```duoryn
fn main() {
    let name: Text = "Ada"
    let age: Int = 36
    let height: Float = 1.65
    let member: Bool = true
    print(name, "is", age, "years old and", height, "m tall")
    print(member)
}
```

```output
Ada is 36 years old and 1.65 m tall
true
```

```edges
> let n: Int = "5"
  n
x E206  type mismatch: expected Int, got Text, parseInt(text) reads a number
> let x: Float = 5
  x
x E206  type mismatch: expected Float, got Int, toFloat(n) makes a Float
> let x: Float = 5.0
  x
# It is a Float, shown without the point.
= 5
> "5" + 1
x E206  type mismatch: expected Text, got Int, intText(n) makes a Text
> "5" == 5
x E206  type mismatch: expected Text, got Int, intText(n) makes a Text
> parseInt("5")? + 1
= 6
> let n: int = 5
  n
x E210  unknown type: int, the type is Int
> let name: String = "tea"
  name
x E210  unknown type: String, the type is Text
> let sign: char = "t"
  sign
x E210  unknown type: char, the type is Text
> 9223372036854775807
# The largest Int.
= 9223372036854775807
> 9223372036854775808
x E108  9223372036854775808 is outside of Int, which ends at 9223372036854775807
> 1_000_000
# `_` may separate the thousands.
= 1000000
> 1e3 + 0.5
# A number with `e` is a Float.
= 1000.5
> .5
x E104  expected a value, found ., a decimal starts with a digit, such as 0.5
```

### true, false
The two values of a Bool, for yes and no.
Words: boolean, bool, yes no, flag, on off, 1 0
Form: `true`

Numbers and texts are not true or false by themselves. Write a comparison such as `count != 0`.

```duoryn
fn main() {
    let open = true
    let full = 12 >= 20
    print(open)
    print(full)
    if open && !full { print("Come in") }
}
```

```output
true
false
Come in
```

```edges
let count = 3
> count != 0
= true
> if count { print("some") }
  1
x E206  type mismatch: expected Bool, got Int, a condition compares, such as n != 0
> !count
x E206  type mismatch: expected Bool, got Int, a condition compares, such as n != 0
> true == 1
x E206  type mismatch: expected Bool, got Int, a condition compares, such as n != 0
> let open: Bool = 0
  open
x E206  type mismatch: expected Bool, got Int, a condition compares, such as n != 0
> True
x E205  unknown variable: True, Duoryn has true
> true + true
x E206  Bool has only the operators ==, !=, &&, || and !
> "open: " + true
x E206  type mismatch: expected Text, got Bool, toJson(value) makes a Text
> "open: " + toJson(true)
= "open: true"
```

### +, -, *, /, %
Calculate with numbers.
Words: add, subtract, plus, minus, multiply, times, divide, modulo, remainder, rest, arithmetic, operators
Form: `A + B`

`*`, `/` and `%` come before `+` and `-`, and parentheses change the order. Both sides have the same type: `2 * 1.5` is an error, `2.0 * 1.5` is right. `/` between two Int values drops the decimals, and `%` gives what is left over.

```duoryn
fn main() {
    print(2 + 3 * 4)
    print((2 + 3) * 4)
    print(17 / 5)
    print(17 % 5)
    print(17.0 / 5.0)
}
```

```output
14
20
3
2
3.4
```

A division of an Int by zero stops the program.

```duoryn stops
fn main() {
    let people: List<Text> = []
    print(100 / people.len)
}
```

```output
main.duo:3: division by zero
```

```edges
> 7 / 2
= 3
> -7 / 2
# The decimals are cut off, nothing is rounded.
= -3
> toFloat(7) / 2.0
= 3.5
> 1 / 2 * 10
# `1 / 2` is 0 already. `10 * 1 / 2` gives 5.
= 0
> 7 / 0
! division by zero
> 7.0 / 0.0
# A Float does not stop the program.
= inf
> -7 % 3
# The rest has the sign of the first number.
= -1
> 6 % 3
= 0
> 7 % 0
! division by zero
> 7.5 % 2.0
= 1.5
> -7.5 % 2.0
= -1.5
> 0.3 % 0.1
# 0.1 is not exact as a Float. Take a Decimal for money.
= 0.09999999999999998
> 7.5 % 0.0
= NaN
> 2 * 1.5
# Write `2.0 * 1.5`.
x E206  type mismatch: expected Int, got Float, toFloat(n) turns the Int into a Float, x.toInt() drops the decimals of the Float
> 0.1 + 0.2
= 0.30000000000000004
> 9223372036854775807 + 1
! integer overflow, the result needs more than 64 bits
> let n = 2 ** 3
  n
# Write `2 * 2 * 2`, or `pow(2.0, 3.0)` from the module `math`.
x E104  expected a value, found *, pow(x, y) of the module math raises a Float to a power
> let n = 2 ^ 3
  n
x E104  expected a value, found ^, bits are combined with bitAnd, bitOr, bitXor, shiftLeft and shiftRight
```

### "text"
Write a text between double quotes, with signs such as a line break inside.
Words: string, string literal, quote, escape, newline, tab, backslash, single quotes, \n, \t, unicode
Form: `"..."`

`\n` starts a new line, `\t` is a tab, `\"` a quote and `\\` a backslash. Single quotes do not work, also not for one character.

```duoryn
fn main() {
    print("Dear Ada,\nthank you for your order.")
    print("She said \"yes\".")
    print("C:\\data\\orders.txt")
}
```

```output
Dear Ada,
thank you for your order.
She said "yes".
C:\data\orders.txt
```

```edges
> "".len
= 0
> "ä".len
# `len` counts bytes, and letters outside of a to z have two or more.
= 2
> "😀".len
= 4
> "a\nb".len
# `\n` is one sign.
= 3
> "\u00e4"
# The number of a character in Unicode, with four digits.
= "ä"
> "C:\data"
# Write `"C:\\data"`.
x E101  a text has no escape \d, use \n, \t, \", \\ or \u0041
> "it's"
= "it's"
> 'tea'
x E104  expected a value, found ', a text needs double quotes
> "tea
  milk"
x E101  this text has no end in its line, close it with a double quote, write \n for a line break or three quotes around several lines
> "tea"[0]
x E206  a Text has no items, text.slice(from, to) is a part, text.chars()[i] a character and text.asBytes()[i] a byte
> "tea".slice(0, 1)
= "t"
```

### "a" + "b"
Put texts and values together into one text.
Words: concatenate, join strings, string interpolation, format, template, f-string, sprintf, value in text, append, ${}, braces
Form: `"..." + NAME + "..."`

A number has to become a text first, with `intText(n)` or `floatText(x)`. A text has no places for values: `"Hello {name}"` prints the braces as they are.

```duoryn
fn main() {
    let name = "Ada"
    let count = 3
    let line = "Hello " + name + ", you have " + intText(count) + " new messages."
    print(line)
}
```

```output
Hello Ada, you have 3 new messages.
```

```edges
let name = "Ada"
> "Hello" + name
# `+` puts no blank between the parts.
= "HelloAda"
> "Hello {name}"
x E501  nothing uses name, because {name} in a text stays as it is, join the parts with +, such as "n = " + name for a Text or "n = " + intText(name) for an Int
> "count: " + 5
x E206  type mismatch: expected Text, got Int, intText(n) makes a Text
> "sum: " + 2 + 3
# Put the calculation in parentheses: `intText(2 + 3)`.
x E206  type mismatch: expected Text, got Int, intText(n) makes a Text
> 5 + " cups"
x E206  type mismatch: expected Int, got Text, parseInt(text) reads a number
> "price: " + 2.5
x E206  type mismatch: expected Text, got Float, floatText(x) makes a Text
> "open: " + true
# Write `toJson(true)`.
x E206  type mismatch: expected Text, got Bool, toJson(value) makes a Text
> "tasks: " + ["tea", "milk"]
# Write `["tea", "milk"].join(", ")`.
x E206  type mismatch: expected Text, got List<Text>, toJson(value) makes a Text
> "Hello " + ["Ada"].find(n => n == "Ada")
x E206  type mismatch: expected Text, got Option<Text>, take the Option apart with match or getOr(value)
> "ab" * 3
# Write `"ab".repeat(3)`.
x E206  a Text has no *, text.repeat(n) repeats it
> "ab".repeat(3)
= "ababab"
> let line = "Hello " name
  line
# The `+` is missing.
x E213  nothing uses the Text from this line, assign it, or write let _ = in front when only the work matters
```

### """
Write a text over several lines, with quotes inside.
Words: multiline string, heredoc, raw string, text block, html, json literal, several lines
Form: `"""..."""`

The text starts in the line behind the first three quotes. The last three have a line of their own, and the blanks in front of them are left out of every line.

```duoryn
fn main() {
    let mail = """
        Dear customer,
          your parcel "books" is on its way.
        Thank you
        """
    print(mail)
    print("""{"open": true}""")
}
```

```output
Dear customer,
  your parcel "books" is on its way.
Thank you
{"open": true}
```

```edges
> let mail = """
      tea
        milk
      """
  mail
# There is no line break at the end.
= "tea\n  milk"
> """say "tea" now"""
= "say \"tea\" now"
> """a\nb"""
# Signs such as `\n` work here too.
= "a\nb"
> """C:\data"""
x E101  a text has no escape \d, use \n, \t, \", \\ or \u0041
> """""".len
= 0
> let mail = """tea
      milk
      """
  mail
x E101  a text of several lines starts in the line behind the three quotes
> let mail = """
      tea
   milk
      """
  mail
x E101  this line starts in front of the last three quotes of its text
> let mail = """
      tea
      milk"""
  mail
x E101  the last three quotes of a text of several lines need a line of their own
```
