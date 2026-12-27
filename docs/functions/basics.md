---
title: Basics
group: Start
summary: Every word and sign of the language, from the first program to tests, with one example each.
from: Syntax
---

Write a program into a file such as `hello.duo` and start it with `duoryn run hello.duo`. This page goes through the language step by step, and each step has a small program that you can change and run.

| You want | Look at |
| --- | --- |
| Show something | `print` |
| Keep a value | `let`, and `var` when it changes later |
| Decide | `if`, `match` |
| Repeat | `for`, `while` |
| Put values together | `[ ]` for a list, `record` for named fields |
| Handle a failure | `?`, `Result` |

## Your first program

### main
The place where every program starts.
Words: start, entry point, hello world, first program, int main, begin
Form: `fn main() { ... }`

The lines between the braces `{ }` run from top to bottom. A line needs no semicolon at its end.

```duoryn
fn main() {
    print("Hello!")
    print("This is the second line.")
}
```

```output
Hello!
This is the second line.
```

```edges
> let a = 1 let b = 2
  a + b
# Two statements may share a line, a new line for each one reads better.
= 3
> let a = 1; let b = 2;
  a + b
# A semicolon does no harm.
= 3
> return
  1
# Nothing behind `return` can run.
x E204  this code never runs, the return in line 2 leaves before it
> return 5
  1
x E206  main gives no result, exitProgram(code) ends the program with a number
> main()
  1
x E216  main calls itself each time and never ends, a repetition is written while true { }
```

### print
Show one or more values on a line of the screen.
Words: output, write, console, println, printf, cout, echo, log, show, print several values, print multiple values, comma, same line
Form: `print(VALUE, VALUE, ...)`

Give it a Text, an Int, a Float, a Bool or a Decimal, or several of them with commas. For a list, a record or a map use `print(toJson(value))`.

```duoryn
fn main() {
    print("Shopping list")
    print(3)
    print(2.5)
    print(toJson(["tea", "milk"]))
}
```

```output
Shopping list
3
2.5
["tea","milk"]
```

Several values go on one line with a comma between them, and `print` puts a blank between them:

```duoryn
fn main() {
    let name = "tea"
    let count = 3
    let price = 2.5
    print(name, count, price)
}
```

```output
tea 3 2.5
```

```edges
> print("total: " + 5)
  1
x E206  type mismatch: expected Text, got Int, intText(n) makes a Text, or give print several values, such as print("total", n)
> print(["tea", "milk"])
  1
x E206  print requires Int, Bool, Float, Decimal or Text, got List<Text>, write print(toJson(["tea", "milk"]))
> print(["tea"].find(name => name == "milk"))
  1
x E206  print cannot show an Option<Text>, write print(value.getOr("")), or take the Option apart with match
> print 5
  1
x E205  print is a function, a call is written print(...)
> println("tea")
  1
x E205  unknown function: println, Duoryn has print
> print('tea')
  1
x E104  expected a value, found ', a text needs double quotes
> let shown = print("tea")
  1
x E206  print gives no value
```

### readLine
Ask the user for a line of text.
Words: input, scanf, cin, stdin, read from keyboard, prompt, ask, getline
Form: `readLine()?.getOr("")`

`readLine` can fail, and it can find the end of the input. `?` passes the failure on, and `getOr("")` gives an empty text at the end. The function needs `uses input` for reading, and then `console` for printing as well.

```input
Ada
```

```duoryn
fn main() uses input, console {
    print("What is your name?")
    let name = readLine()?.getOr("")
    print("Hello " + name)
}
```

```output
What is your name?
Hello Ada
```

```edges
uses input
> readLine()
# These programs have no input, so there is no line to read.
= Ok(None)
> readLine()?.getOr("")
= ""
> parseInt(readLine()?.getOr(""))
# At the end of the input the text is empty, and that is no number.
= Err("expected an Int, found \"\"")
> readLine()?.trim()
# `?` takes away the Result, the Option is still there.
x E205  wrong arguments to trim: got (Option<Text>), write text.trim() -> Text, take the Option apart with match or getOr(value)
> readLine().getOr("")
# The `?` is missing in front of `.getOr`.
x E206  this Result has an Option inside, write ?.getOr(value) behind the call, the ? passes its failure on and getOr replaces a missing value
> readLine("Name?")
# Show the question with `print` first.
x E205  wrong arguments to readLine: got (Text), write readLine() -> Result<Option<Text>> uses input
> let name = input("Name?")
  name
x E205  unknown function: input, Duoryn has readLine
```

### //, ///
Write a comment, a note for people that the program ignores.
Words: comment, note, remark, documentation, /*, block comment, #
Form: `// NOTE`

A comment ends with its line. For a longer one, start every line with `//`. Three signs `///` in front of a function, a record or an enum explain it, and `duoryn doc` collects these texts.

```duoryn
/// The price with 19 percent tax, in cents.
fn withTax(net: Int) -> Int {
    return net * 119 / 100 // the cents are cut off here
}

fn main() {
    // 10000 cents are 100 euros
    print(withTax(10000))
}
```

```output
11900
```

```edges
> let n = 5 // n = 6
  n
= 5
> let site = "http://example.org"
  site
# Inside of a text `//` starts no comment.
= "http://example.org"
> let n = 7 // 2
  n
# This is a comment too and no division.
= 7
> /* a note */
  1
x E104  expected a value, found / in line 2, a comment starts with //
> # a note
  1
x E104  expected a value, found # in line 2, a comment starts with //
```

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

## Decisions

### if
Run lines only when a condition is true.
Words: condition, then, elif, else if, branch, when
Form: `if CONDITION { ... }`

The condition needs no parentheses, but the braces are always needed.

```duoryn
fn main() {
    let temperature = 31
    if temperature > 30 {
        print("It is hot.")
    }
    print("Have a nice day.")
}
```

```output
It is hot.
Have a nice day.
```

```edges
let count = 3
> var word = "few"
  if count > 5 { word = "many" }
  word
# Nothing happens when the condition is false.
= "few"
> var word = "few"
  if (count > 2) { word = "many" }
  word
# Parentheses are allowed, but nobody needs them.
= "many"
> if count = 3 { print("three") }
  1
x E206  a comparison is written ==, a single = changes a variable
> if count { print("some") }
  1
x E206  type mismatch: expected Bool, got Int, a condition compares, such as n != 0
> if count > 2 print("many")
  1
x E100  expected {, found print, a body stands in braces { }
> if count > 2: print("many")
  1
x E100  expected {, found :, a body stands in braces { }
> if 1 < count < 5 { print("some") }
  1
# Write `1 < count && count < 5`.
x E206  type mismatch: expected Bool, got Int, compare one after the other, such as 0 < n && n < 5
> if count > 2 { let word = "many" print(word) }
  word
# Make `var word = ""` in front of the `if` when you need it afterwards.
x E205  unknown variable: word
> if [1].find(n => n == 1) { print("found") }
  1
# Ask with `isSome()`.
x E206  type mismatch: expected Bool, got Option<Int>, take the Option apart with match or getOr(value), a condition compares, such as n != 0
```

### else
Say what happens when the condition of an `if` is false.
Words: otherwise, elif, else if, ternary, conditional operator, ? :, one line if
Form: `if CONDITION { ... } else { ... }`

`else if` adds another condition. The first one that is true decides.

```duoryn
fn main() {
    let age = 15
    if age < 6 {
        print("free")
    } else if age < 18 {
        print("half price")
    } else {
        print("full price")
    }
}
```

```output
half price
```

An `if` with an `else` can also give a value. Use it where other languages have `condition ? a : b`.

```duoryn
fn main() {
    let count = 1
    let word = if count == 1 { "file" } else { "files" }
    print(count, word)
}
```

```output
1 file
```

```edges
let count = 1
> if count == 1 { "file" } else { "files" }
= "file"
> let word = if count == 1 { "file" }
  word
x E206  an if that gives a value needs an else
> let word = if count == 1 { "file" } else { 5 }
  word
# Both parts give the same type.
x E206  type mismatch: expected Text, got Int, intText(n) makes a Text
> let word = if count == 1 { } else { "files" }
  word
x E206  this part needs a value, so its last line has to be an expression, or return, break or continue
> var word = ""
  if count > 1 { word = "files" } elif count == 1 { word = "file" }
  word
x E205  unknown variable: elif, write else if
> count == 1 ? "file" : "files"
# Write `if count == 1 { "file" } else { "files" }`.
x E209  ? stands behind a Result or an Option, got Int, a choice between two values is written if n == 1 { a } else { b }
> var word = ""
  if count > 1 { word = "files" }
  else { word = "file" }
  word
# `else` may stand in a line of its own.
= "file"
> "1 " + if count == 1 { "file" } else { "files" }
= "1 file"
> (if count == 1 { "file" } else { "files" }).upper()
= "FILE"
```

### ==, !=, <, >, <=, >=
Compare two values.
Words: equal, not equal, equals, less than, greater than, compare, comparison, strcmp, at least, at most
Form: `A == B`

`=` gives a value to a name, `==` asks whether two values are equal. `==` and `!=` work for every type and compare the contents, also of lists and records. Texts are ordered by their characters, so all capital letters come before the small ones.

```duoryn
fn main() {
    let stock = 5
    print(stock == 5)
    print(stock != 5)
    print(stock >= 10)
    print("apple" < "banana")
    print([1, 2] == [1, 2])
}
```

```output
true
false
false
true
true
```

```edges
> "tea" == "Tea"
= false
> "Zoe" < "ada"
# Capital letters come first. Compare `a.lower() < b.lower()`.
= true
> "10" < "9"
# Texts are compared sign by sign and not as numbers.
= true
> "ä" < "z"
# Letters outside of a to z come last.
= false
> "tea" < "teapot"
= true
> 0.1 + 0.2 == 0.3
# Compare the distance: `abs(a - b) < 0.001`.
= false
> 5 == 5.0
x E206  type mismatch: expected Int, got Float, toFloat(n) turns the Int into a Float, x.toInt() drops the decimals of the Float
> 5 == "5"
x E206  type mismatch: expected Int, got Text, parseInt(text) reads a number
> [1, 2] == [2, 1]
# The order counts.
= false
> [1, 2] < [1, 3]
x E206  List<Int> has only the operators ==, != and +
> Some(5) == 5
x E206  type mismatch: expected Option<Int>, got Int, wrap the value in Some(...)
> 1 < 2 < 3
# Write `1 < 2 && 2 < 3`.
x E206  type mismatch: expected Bool, got Int, compare one after the other, such as 0 < n && n < 5
> let same = 5 === 5
  same
x E104  expected a value, found =, compare with == and !=
> let other = 5 <> 6
  other
# Write `5 != 6`.
x E104  expected a value, found >, values that differ are compared with !=
```

### &&, ||, !
Join conditions: and, or, not.
Words: and, or, not, logical operators, both, either, negate, between
Form: `A && B`

`&&` is true when both sides are true, `||` when at least one is, and `!` turns a value around. The right side is not looked at when the left side decides. `&&` comes before `||`, so use parentheses when you mix them. A range is two comparisons: `n >= 1 && n <= 10`.

```duoryn
fn main() {
    let age = 25
    let member = false
    let banned = false
    if age >= 18 && !banned { print("may enter") }
    if member || age < 6 { print("pays nothing") }
    if age >= 20 && age < 30 { print("is in the twenties") }
}
```

```output
may enter
is in the twenties
```

```edges
let list = [0]
let n = 3
> list.len > 5 && list[5] == 0
# The left side is false, so nobody asks for `list[5]`.
= false
> list[5] == 0 && list.len > 5
! list index 5 outside range, the list has 1 item
> true || list[5] == 0
= true
> true || false && false
# `&&` comes first: `true || (false && false)`.
= true
> (true || false) && false
= false
> n == 1 || 2
# Write `n == 1 || n == 2`.
x E206  type mismatch: expected Bool, got Int, both sides compare, such as n == 1 || n == 2
> !n == 3
# `!` belongs to `n` alone. Write `!(n == 3)` or `n != 3`.
x E206  type mismatch: expected Bool, got Int, write != or put the comparison in parentheses
> n && true
x E206  type mismatch: expected Bool, got Int, both sides compare, such as n == 1 || n == 2
> let both = true and false
  both
x E205  unknown variable: and, conditions use &&, || and !
> let both = true & false
  both
x E104  expected a value, found &, bits are combined with bitAnd, bitOr, bitXor, shiftLeft and shiftRight
> not true
x E205  unknown variable: not, conditions use &&, || and !
```

### match
Choose between several cases of one value.
Words: switch, case, default, pattern matching, select, when
Form: `match VALUE { CASE { ... } else { ... } }`

Several values can share a case with a comma. Nothing falls through into the next case, so there is no `break`. A number or a text needs an `else` for everything that no case names.

```duoryn
fn main() {
    let day = 6
    match day {
        1, 2, 3, 4, 5 { print("open from 8 to 18") }
        6 { print("open from 9 to 12") }
        else { print("closed") }
    }
}
```

```output
open from 9 to 12
```

A `match` can give a value as well. The last line of each case is that value.

```duoryn
fn main() {
    let country = "FR"
    let greeting = match country {
        "FR" { "Bonjour" }
        "ES" { "Hola" }
        else { "Hello" }
    }
    print(greeting)
}
```

```output
Bonjour
```

```edges
let day = 6
> match day { 6 { "Saturday" } }
x E214  match of Int needs an else arm for all other values
> match day { 5, 6 { "weekend" } 6 { "Saturday" } else { "work" } }
x E214  second arm for 6
> match day { 1..5 { "work" } else { "weekend" } }
# There are no ranges here. Write `1, 2, 3, 4`, or use `if`.
x E100  expected {, found .., match compares with single values, use if for a range
> match day { "6" { "Saturday" } else { "work" } }
x E214  an arm for an Int starts with a constant such as 200, or with else
> match day { 6 { "Saturday" } else { 0 } }
# All parts give the same type.
x E206  type mismatch: expected Text, got Int, intText(n) makes a Text
> match day { case 6 { "Saturday" } else { "work" } }
# Leave out `case`.
x E214  an arm for an Int starts with a constant such as 200, or with else
> match day { 6 { "Saturday" } _ { "work" } }
x E214  else { } takes all other values
> match "FR" { "fr" { "Bonjour" } else { "Hello" } }
# Capital and small letters are different.
= "Hello"
> match day > 5 { true { "weekend" } false { "work" } }
x E206  match requires a Result, an Option, an enum, an Int or a Text, compare other values with if
> match parseInt("x") { Ok(n) { n } }
x E214  a match of a Result has the arms Ok(value) { } and Err(reason) { }, found }
> match parseInt("x") { Ok(n) { n } Err(_) { 0 } }
= 0
> var rounds = 0
  while true { rounds += 1 match rounds { 3 { break } else { } } }
  rounds
# `break` in a `match` ends the loop around it.
= 3
```

## Loops

### for, in
Run lines once for each item of a list, or for each number of a range.
Words: loop, foreach, iterate, repeat, for each, range loop, iterator
Form: `for NAME in LIST { ... }`

```duoryn
fn main() {
    let tasks = ["write", "test", "sleep"]
    for task in tasks { print("- " + task) }
}
```

```output
- write
- test
- sleep
```

When you need the position as well, count through the positions. For a map, go through `map.keys()`.

```duoryn
fn main() {
    let tasks = ["write", "test", "sleep"]
    for i in 0..tasks.len { print(intText(i + 1) + ". " + tasks[i]) }
}
```

```output
1. write
2. test
3. sleep
```

```edges
> var rounds = 0
  for _ in emptyList<Int>() { rounds += 1 }
  rounds
# An empty list gives no round.
= 0
> var list = [1, 2, 3]
  for n in list { list.push(n) }
  list
# The loop goes through the list as it was at the start.
= [1,2,3,1,2,3]
> var list = [1, 2, 3]
  for n in list { n *= 2 }
  list
x E208  n cannot change here, copy it first: var other = n
> var list = [1, 2, 3]
  for i in 0..list.len { list[i] *= 2 }
  list
# This changes the items in the list.
= [2,4,6]
> for n in [1, 2] { print(n) }
  n
# The name ends with the loop.
x E205  unknown variable: n
> for letter in "tea" { print(letter) }
  1
x E206  for needs a List, Bytes or a range, text.asBytes() makes Bytes
> for i, name in ["tea"] { print(name) }
  1
x E100  expected in behind the name i, found a comma, a loop has one name, write for i in 0..items.len { } and read items[i]
> for n in 5 { print(n) }
  1
# Write `0..5`.
x E206  for needs a List, Bytes or a range, got Int, such as for i in 0..n { }
> for name of ["tea"] { print(name) }
  1
x E100  expected in behind the name name, found of, a loop is written for item in items { } or for i in 0..n { }
> let prices = emptyMap<Text, Int>()
  for name in prices { print(name) }
  1
x E206  for needs a List, Bytes or a range, map.keys() and map.values() make lists
> for (int i = 0; i < 3; i++) { print(i) }
  1
# Write `for i in 0..3 { print(i) }`.
x E104  expected a name, found (, a loop is written for i in 0..n { }
```

### 0..n
Count from one number up to another one, without the last.
Words: range, for i, count, loop n times, from to, ..=, step, count down, enumerate
Form: `for NAME in FROM..TO { ... }`

`1..4` gives 1, 2 and 3. Write `1..n + 1` to include `n`. A range stands only behind `in`, and it always goes up by one: `3..0` runs no round at all. For other steps use `while`.

```duoryn
fn main() {
    for i in 1..4 { print(i) }
    for i in 0..3 { print("from the end:", 2 - i) }
}
```

```output
1
2
3
from the end: 2
from the end: 1
from the end: 0
```

```edges
var list: List<Int> = []
> for i in 1..4 { list.push(i) }
  list
= [1,2,3]
> for i in 0..0 { list.push(i) }
  list
= []
> for i in 3..0 { list.push(i) }
  list
# To count down, use `while` or calculate `2 - i`.
= []
> for i in -2..2 { list.push(i) }
  list
= [-2,-1,0,1]
> for i in 1..=3 { list.push(i) }
  list
x E104  expected a value, found =, a range excludes its end, so write 0..n + 1
> var n = 2
  for _ in 0..n { n += 1 }
  n
# The end is worked out once, so there are two rounds.
= 4
> for i in 0..10 step 2 { list.push(i) }
  list
# Use `while`, or `2 * i` with `0..5`.
x E100  expected {, found step, a loop with other steps is written while i < n { }
> for x in 0.0..1.0 { print(x) }
  1
x E206  type mismatch: expected Int, got Float, toFloat(n) turns the Int into a Float, x.toInt() drops the decimals of the Float
> let range = 0..3
  range
# A range stands only behind `in`.
x E104  expected a value, found .., a range stands only behind in, such as for i in 0..n { }
> let tasks = ["write", "test"]
  for i in 0..tasks.len + 1 { let _ = tasks[i] }
  1
# The last position is `tasks.len - 1`.
! list index 2 outside range, the list has 2 items
```

### while
Repeat lines as long as a condition is true.
Words: loop, repeat until, do while, forever, infinite loop, count down
Form: `while CONDITION { ... }`

The condition is checked before every round. `while true` goes on until a `break` or a `return`.

```duoryn
fn main() {
    var savings = 1000
    var years = 0
    while savings < 1200 {
        savings += savings * 5 / 100
        years += 1
    }
    print(years, "years")
}
```

```output
4 years
```

```edges
var n = 5
> while n > 0 { n -= 2 }
  n
= -1
> while n > 9 { n -= 2 }
  n
# The condition is false at once, so there is no round.
= 5
> while n { n -= 1 }
  n
x E206  type mismatch: expected Bool, got Int, a condition compares, such as n != 0
> while true { n += 1 if n == 8 { break } }
  n
= 8
> do { n -= 1 } while n > 0
  n
# Write `while true { ... if n <= 0 { break } }`.
x E205  unknown variable: do, a loop is written for i in 0..n { } or while condition { }
> var x = 0.0
  while x != 1.0 { x += 0.1 if x > 2.0 { break } }
  x > 2.0
# Ten times 0.1 is not exactly 1.0, so without the `break` this never ends.
= true
> loop { n -= 1 }
  1
# Write `while true { ... }`.
x E205  unknown variable: loop, a loop is written for i in 0..n { } or while condition { }
```

### break
Leave a loop at once.
Words: stop a loop, exit loop, end loop, last
Form: `break`

It ends only the innermost loop. To leave several loops, put them into a function and use `return`.

```duoryn
fn main() {
    let prices = [12, 8, 95, 7]
    for price in prices {
        if price > 50 {
            print("too expensive, stop")
            break
        }
        print(price)
    }
}
```

```output
12
8
too expensive, stop
```

```edges
> var rounds = 0
  for _ in 0..3 { for _ in 0..5 { rounds += 1 break } }
  rounds
# Only the inner loop ends, three times.
= 3
> var last = 0
  for n in [1, 2, 3] { if n == 2 { break } last = n }
  last
# Nothing behind the `break` happens in this round.
= 1
> break
  1
x E205  break stands only in a loop
> if true { break }
  1
x E205  break stands only in a loop
> for _ in 0..3 { break print("never") }
  1
x E204  this code never runs, the break in line 2 leaves before it
> for _ in 0..3 { for _ in 0..3 { break 2 } }
  1
# `break` takes no number. Leave both loops with `return` in a function.
x E204  this code never runs, break takes no number and means the innermost loop
```

### continue
Go on with the next round of a loop.
Words: skip, next, skip an item
Form: `continue`

```duoryn
fn main() {
    let lines = ["tea", "", "milk", ""]
    for line in lines {
        if line == "" { continue }
        print(line)
    }
}
```

```output
tea
milk
```

```edges
> var sum = 0
  for n in [1, 2, 3] { if n == 2 { continue } sum += n }
  sum
= 4
> var sum = 0
  for n in 0..4 { if n < 9 { continue } sum += n }
  sum
# Every round is skipped.
= 0
> var sum = 0
  var n = 0
  while n < 4 { n += 1 if n == 2 { continue } sum += n }
  sum
# In a `while`, change `n` before the `continue`, or the loop never ends.
= 8
> continue
  1
x E205  continue stands only in a loop
> for n in 0..3 { continue print(n) }
  1
x E204  this code never runs, the continue in line 2 leaves before it
```

### _
Stand in for a value that nobody needs.
Words: ignore, unused, discard, underscore, placeholder, unused variable
Form: `_`

A name that nothing uses is an error, because it is often a slip. `_` says that you mean it. `let _ = deleteFile(path)` ignores a failure on purpose.

```duoryn
fn main() {
    var line = ""
    for _ in 0..5 { line += "*" }
    print(line)
}
```

```output
*****
```

```edges
> let _ = parseInt("x")
  1
# The failure is ignored on purpose.
= 1
> var line = ""
  for i in 0..3 { line += "*" }
  line
# A loop does not complain about an unused name, but `_` is clearer.
= "***"
> let _ = 5
  _
x E205  unknown variable: _, _ takes a value that nobody needs, give it a name to use it
> _ = 5
  1
# Write `let _ = 5`.
x E205  unknown variable: _, a new variable is written let _ = ..., or var for one that changes
> let _count = 5
  _count + 1
# `_count` is a usual name, only nobody has to use it.
= 6
> match parseInt("x") { Ok(_) { "a number" } Err(_) { "no number" } }
= "no number"
```

## Functions

### fn
Give some lines a name, so that you can use them many times.
Words: function, method, def, func, procedure, subroutine, parameter, argument, void
Form: `fn NAME(PARAMETER: TYPE) -> TYPE { ... }`

Every parameter has a type. The type behind `->` is that of the result. Leave out the arrow when the function gives no value. The order of the functions in the file does not matter.

```duoryn
fn area(width: Int, height: Int) -> Int {
    return width * height
}

fn greet(name: Text) {
    print("Hello " + name)
}

fn main() {
    greet("Ada")
    print(area(4, 5))
}
```

```output
Hello Ada
20
```

You can also write the first value in front of the function: `4.area(5)` is the same as `area(4, 5)`. That reads well in a chain such as `name.trim().upper()`.

```edges
fn area(width: Int, height: Int) -> Int { return width * height }
fn added(list: List<Int>, n: Int) -> List<Int> {
    var out = list
    out.push(n)
    return out
}
fn factorial(n: Int) -> Int { return if n == 0 { 1 } else { n * factorial(n - 1) } }
> area(4)
x E206  wrong arguments to area: got (Int), it is declared as fn area(width: Int, height: Int) -> Int
> area("4", 5)
x E206  wrong arguments to area: got (Text, Int), it is declared as fn area(width: Int, height: Int) -> Int, parseInt(text) reads a number
> area(width: 4, height: 5)
# Arguments stand without names, in the order of the parameters.
x E205  unknown variable: width, arguments have no names, write only the value
> let list = [1]
  added(list, 2).len - list.len
# The function changes its own copy, `list` stays as it is.
= 1
> area(4, 5)
  1
# The function only works out a value, so the line does nothing.
x E213  nothing uses the Int from this line, assign it, or write let _ = in front when only the work matters
> factorial(20)
= 2432902008176640000
> factorial(21)
! integer overflow, the result needs more than 64 bits
> Area(4, 5)
x E205  unknown function: Area, did you mean area?
> let f = area
  f(4, 5)
x E205  area is a function, a call is written area(...)
> fn double(n: Int) -> Int { return n * 2 }
  double(5)
x E104  fn is a word of the language and gives no value, a function stands outside of all others, and a small one in an argument is written item => item.name
```

### return
End a function and give back its result.
Words: result, give back, return value, exit function, leave
Form: `return VALUE`

Every way through a function with a result has to end with a `return`. In a function without a result, `return` alone leaves it early.

```duoryn
fn shipping(total: Int) -> Int {
    if total >= 5000 { return 0 }
    return 490
}

fn main() {
    print(shipping(2000))
    print(shipping(7500))
}
```

```output
490
0
```

```edges
fn position(names: List<Text>, name: Text) -> Int {
    for i in 0..names.len { if names[i] == name { return i } }
    return -1
}
fn warn(count: Int) {
    if count == 0 { return }
    eprint("careful")
}
> position(["tea", "milk", "milk"], "milk")
# The first `return` ends the loop and the function.
= 1
> position([], "tea")
= -1
> let result = warn(0)
  result
x E206  warn gives no value
> return 5
  1
x E206  main gives no result, exitProgram(code) ends the program with a number
> [1, 2].map(n => { return n * 2 })
x E206  return leaves the whole function and not only what stands behind =>, where the last line gives the value without return
```

### =>
Say in a few words what happens with each item of a list.
Words: lambda, closure, arrow function, anonymous function, callback, inline function, ->
Form: `NAME => EXPRESSION`

The name in front stands for one item. It works only in operations of a list such as `map`, `filter`, `find`, `any`, `all`, `count`, `sum` and `sortedBy`. A function cannot be kept in a variable.

```duoryn
fn main() {
    let prices = [250, 1200, 90]
    let cheap = prices.filter(price => price < 1000)
    print(cheap.map(price => intText(price) + " cents").join(", "))
}
```

```output
250 cents, 90 cents
```

Several steps stand in braces. The last line is the value, without `return`.

```duoryn
fn main() {
    let names = [" ada ", "BO"]
    let clean = names.map(name => {
        let short = name.trim().lower()
        short + "@example.org"
    })
    print(clean.join(" "))
}
```

```output
ada@example.org bo@example.org
```

```edges
let prices = [250, 1200, 90]
> prices.filter(price => price > 5000)
= []
> let limit = 1000
  prices.count(price => price > limit)
# The expression can use the other names of the function.
= 1
> prices.map(intText)
# The name of a function may stand there as well.
= ["250","1200","90"]
> prices.filter(price => price * 2)
x E206  type mismatch: expected Bool, got Int, a condition compares, such as n != 0
> prices.map((price, i) => price * i)
x E206  one name without parentheses stands in front of =>, such as map(item => item)
> prices.map(price -> price * 2)
x E206  map needs an expression such as map(item => item) or the name of a function
> let double = n => n * 2
  double(5)
x E205  => stands only in an argument, as in items.map(item => item.price), or in a call of an own function with a parameter such as body: fn(Int) -> Int
> ["5", "x"].map(text => parseInt(text)?)
# The first failure ends the whole function.
! expected an Int, found "x"
> emptyList<Text>().map(name => name.len)
= []
```

### fn name<T>
Write a function that works for values of every type.
Words: generic, template, type parameter, any type, <T>
Form: `fn NAME<T>(PARAMETER: T) -> T { ... }`

`T` stands for the type that a call brings along.

```duoryn
fn last<T>(items: List<T>) -> T {
    return items[items.len - 1]
}

fn main() {
    print(last([3, 7, 9]))
    print(last(["tea", "milk"]))
}
```

```output
9
milk
```

```edges
fn last<T>(items: List<T>) -> T { return items[items.len - 1] }
fn same<T>(a: T, b: T) -> Bool { return a == b }
fn joined<T>(a: T, b: T) -> T { return a + b }
> last(["tea"])
= "tea"
> last(emptyList<Int>())
! list index -1 outside range, the list has 0 items
> last([])
x E206  an empty list needs its type here, such as emptyList<Int>()
> last(5)
x E206  wrong arguments to last: got (Int), it is declared as fn last<T>(items: List<T>) -> T
> last<Text>([3, 7])
x E212  one type parameter stands for Text and for Int
> same(5, "5")
# `T` is one type for the whole call.
x E212  one type parameter stands for Int and for Text
> joined("a", "b")
= "ab"
> joined(true, false)
# The type has to know what the function does with it.
x E206  Bool has only the operators ==, !=, &&, || and !
```

## Lists, maps and own types

### [ ]
Keep several values of the same type in one list.
Words: array, vector, vec, list, square brackets, index, element, collection, empty list
Form: `[VALUE, VALUE]`

The first position is 0. An empty list needs its type: `var names: List<Text> = []`. The page about lists shows everything that a list can do.

```duoryn
fn main() {
    var tasks = ["write", "test"]
    tasks.push("sleep")
    print(tasks[0])
    print(tasks.len)
    tasks[1] = "check"
    print(tasks.join(", "))
}
```

```output
write
3
write, check, sleep
```

A position that does not exist stops the program.

```duoryn stops
fn main() {
    let tasks = ["write", "test"]
    print(tasks[2])
}
```

```output
main.duo:3: list index 2 outside range, the list has 2 items
```

```edges
let tasks = ["write", "test"]
> tasks[tasks.len - 1]
= "test"
> tasks[-1]
# A position does not count from the end.
! list index -1 outside range, the list has 2 items
> var copy = tasks
  copy[2] = "sleep"
  copy
# `push` adds an item.
! list index 2 outside range, the list has 2 items
> var copy = tasks
  copy.push("sleep")
  copy.len - tasks.len
# The copy has one item more, `tasks` is as before.
= 1
> tasks.push("sleep")
  tasks
x E208  tasks cannot change, declare it with var in line 2
> tasks["test"]
x E206  type mismatch: expected Int, got Text, parseInt(text) reads a number
> [1, "tea"]
# For values of different types make a `record`.
x E206  type mismatch: expected Int, got Text, parseInt(text) reads a number
> [1, 2.5]
# Write `[1.0, 2.5]`.
x E206  type mismatch: expected Int, got Float, toFloat(n) turns the Int into a Float, x.toInt() drops the decimals of the Float
> var names = []
  names.push("Ada")
  names
# Write `var names: List<Text> = []`.
x E206  an empty list needs its type here, such as emptyList<Int>()
> tasks.length
x E210  unknown field length of List<Text>, use len
> [0] * 5
# Write `filledList(5, 0)`.
x E206  type mismatch: expected List<Int>, got Int
> [[1, 2], [3]][1][0]
= 3
```

### Map
Keep values that you find again by a key, such as a price by its name.
Words: dictionary, hash map, hashmap, unordered_map, associative array, key value, lookup, object, set
Form: `emptyMap<KEY, VALUE>()`

A key is a Text or an Int. Start with an empty map and fill it.

```duoryn
fn main() {
    var prices = emptyMap<Text, Int>()
    prices["tea"] = 250
    prices["cake"] = 390
    print(prices["cake"])
    print(prices.has("milk"))
}
```

```output
390
false
```

```edges
fn stock() -> Map<Text, Int> {
    var out = emptyMap<Text, Int>()
    out["tea"] = 3
    out["cake"] = 0
    return out
}
> stock()["milk"]
! the map has no key "milk"
> stock().get("milk")
= None
> stock().get("cake")
# The key is there, and its value is 0.
= Some(0)
> stock().getOr("milk", 0)
= 0
> stock().has("Tea")
# Capital and small letters are different.
= false
> var now = stock()
  now["tea"] = 5
  now["ale"] = 1
  now
# A known key gets the new value and keeps its place.
= {"tea":5,"cake":0,"ale":1}
> var now = stock()
  now["milk"] += 1
  now
! the map has no key "milk"
> var now = stock()
  now.getOr("milk", 0) += 1
  now
= {"tea":3,"cake":0,"milk":1}
> let empty = emptyMap()
  empty.len
x E206  an empty map needs its types here, such as emptyMap<Text, Int>()
> emptyMap<Float, Int>().len
x E206  the keys of a Map are Text or Int, got Float
> let prices = {"tea": 3}
  prices
x E104  expected a value, found {, a record is written Name { field: value } and a map starts with emptyMap<Text, Int>()
```

### record
Make a type of your own with several named fields.
Words: struct, class, object, type, fields, data class, tuple, define a type
Form: `record NAME { FIELD: TYPE, FIELD: TYPE }`

The name starts with a capital letter. Functions stand outside of the record and take it as a parameter.

```duoryn
record Person {
    name: Text
    age: Int
}

fn describe(person: Person) -> Text {
    return person.name + ", " + intText(person.age)
}

fn main() {
    print(describe(Person { name: "Ada", age: 36 }))
}
```

```output
Ada, 36
```

```edges
record Person {
    name: Text
    age: Int
}
fn describe(person: Person) -> Text { return person.name + ", " + intText(person.age) }
fn ada() -> Person { return Person { name: "Ada", age: 36 } }
> ada().mail
x E210  unknown field mail of Person, it has name, age
> ada().Name
x E210  unknown field Name of Person, did you mean name? It has name, age
> ada().describe()
# The same as `describe(ada())`.
= "Ada, 36"
> ada() == Person { age: 36, name: "Ada" }
# Two records are equal when all fields are.
= true
> ada() < ada()
# Compare a field: `a.age < b.age`.
x E206  Person has only the operators == and !=
> print(ada())
  1
x E206  print requires Int, Bool, Float, Decimal or Text, got Person, write print(toJson(ada()))
> toJson(ada())
= "{\"name\":\"Ada\",\"age\":36}"
> record City { name: Text }
  1
# A record stands outside of all functions.
x E205  unknown variable: record
```

### NAME { }
Create a value of a record, and read or change its fields.
Words: constructor, new, create object, instance, struct literal, initialize, dot, set a field, copy
Form: `NAME { FIELD: VALUE, FIELD: VALUE }`

The fields can stand in any order. Only a record in a `var` can change. Every variable has its own value: a change of `later` never shows up in `order`.

```duoryn
record Order { item: Text, count: Int }

fn main() {
    let order = Order { item: "tea", count: 2 }
    var later = order
    later.count = 5
    print(order.count)
    print(later.count)
}
```

```output
2
5
```

```edges
record Order { item: Text, count: Int }
let order = Order { item: "tea", count: 2 }
> Order { item: "tea" }
x E210  missing field count of Order
> Order { item: "tea", count: "2" }
x E206  type mismatch: expected Int, got Text, parseInt(text) reads a number
> Order { item: "tea", count: 2, price: 5 }
x E210  unknown field price of Order, it has item, count
> Order { item: "tea", count: 2, count: 3 }
x E210  the field count stands twice
> Order("tea", 2)
x E205  Order is a record and no function, write Order { item: Text, count: Int }
> new Order { item: "tea", count: 2 }
x E205  unknown variable: new, leave out new
> Order { item = "tea", count = 2 }
x E205  Order is a record, a value is written Order { item: Text, count: Int }
> let item = "tea"
  Order { item, count: 2 }
# Write `item: item`.
x E205  Order is a record, a value is written Order { item: Text, count: Int }
> order.count = 5
  order
x E208  order cannot change, declare it with var in line 3
> var orders = [order, order]
  orders[0].count = 9
  orders
# Each place in the list has its own value.
= [{"item":"tea","count":9},{"item":"tea","count":2}]
```

### FIELD = VALUE
Give a field of a record a value that is used when nobody names one.
Words: default value, default parameter, optional field, optional argument, settings, preset
Form: `record NAME { FIELD: TYPE = VALUE }`

A parameter of a function has no such value. Pass a record when a function has many settings.

```duoryn
record Settings {
    name: Text
    port: Int = 8080
    open: Bool = true
}

fn main() {
    let shop = Settings { name: "shop" }
    let test = Settings { name: "test", port: 9000 }
    print(shop.port)
    print(test.port)
}
```

```output
8080
9000
```

```edges
record Settings {
    name: Text
    port: Int = 8080
    tags: List<Text> = []
}
> Settings { name: "shop" }
= {"name":"shop","port":8080,"tags":[]}
> Settings { name: "shop", port: 0 }
# 0 is a value like any other.
= {"name":"shop","port":0,"tags":[]}
> Settings { port: 9000 }
# `name` has no value of its own.
x E210  missing field name of Settings
> var first = Settings { name: "a" }
  first.tags.push("new")
  first.tags.len + Settings { name: "b" }.tags.len
# Every record gets a new list, so the second one is empty.
= 1
> fromJson<Settings>("{\"name\":\"shop\"}")
# A field that the JSON leaves out gets its value too.
= Ok({"name":"shop","port":8080,"tags":[]})
> fromJson<Settings>("{\"port\":80}")
= Err("missing value at /name")
```

### enum
Make a type that is exactly one of several cases.
Words: enumeration, variant, union, tagged union, sum type, one of, state, constants
Form: `enum NAME { CASE CASE(FIELD: TYPE) }`

Write the name of the enum in front to make a value: `State.Open`. A case can carry values of its own. `match` tells the cases apart, and the compiler names the ones that you forget.

```duoryn
enum State { Open Paid(amount: Int) Cancelled }

fn label(state: State) -> Text {
    return match state {
        Open { "waiting for the money" }
        Paid(amount) { "paid " + intText(amount) }
        Cancelled { "cancelled" }
    }
}

fn main() {
    print(label(State.Open))
    print(label(State.Paid(1200)))
}
```

```output
waiting for the money
paid 1200
```

```edges
enum State { Open Paid(amount: Int) Cancelled }
let state = State.Paid(1200)
> state.name
= "Paid"
> State.Paid(5) == State.Paid(6)
# The values inside count as well.
= false
> state.amount
x E210  unknown field amount of State, an enum has only name, take its values apart with match
> match state { Paid(amount) { amount } else { 0 } }
= 1200
> match state { Open { 0 } Paid(amount) { amount } }
x E214  match of State has no arm for Cancelled, add it or else { }
> State.Paid
x E214  Paid needs its values: State.Paid(amount: Int)
> State.Open(5)
x E214  Open has no values, write State.Open
> State.Closed
x E210  unknown variant Closed of State, it has Open, Paid, Cancelled
> Open
x E205  unknown variable: Open, write State.Open
> print(State.Open)
  1
x E206  print cannot show a value of the enum State, write print(State.Open.name) for its variant or print(toJson(State.Open)) for all of it
> state == "Paid"
# Compare `state.name == "Paid"`.
x E206  type mismatch: expected State, got Text
> toJson(state)
= "{\"type\":\"Paid\",\"amount\":1200}"
```

## Missing values and errors

### Option
A value that can be missing: `Some(value)` or `None`.
Words: null, nil, optional, nullable, nullptr, missing, maybe, undefined, no value, Some, None
Form: `Option<TYPE>`

There is no null. A type such as `Option<Text>` says that the value can be missing, and you cannot use it before you have looked. `getOr` gives another value for a missing one.

```duoryn
fn main() {
    let names = ["Ada", "Bo", "Cy"]
    match names.find(name => name.startsWith("B")) {
        Some(name) { print("found " + name) }
        None { print("nobody") }
    }
    print(names.find(name => name == "Zoe").getOr("nobody"))
}
```

```output
found Bo
nobody
```

```edges
let names = ["Ada", "Bo"]
> names.find(name => name == "Bo")
= Some("Bo")
> names.find(name => name == "Zoe")
= None
> names.find(name => name == "Bo").upper()
x E205  wrong arguments to upper: got (Option<Text>), write text.upper() -> Text, take the Option apart with match or getOr(value)
> names.find(name => name == "Bo") == "Bo"
x E206  type mismatch: expected Option<Text>, got Text, wrap the value in Some(...)
> names.find(name => name == "Zoe") == None
= true
> let found: Option<Text> = "Ada"
  found
x E206  type mismatch: expected Option<Text>, got Text, wrap the value in Some(...)
> let found: Option<Text> = null
  found
# Write `None`.
x E205  unknown variable: null, Duoryn has None<T>()
> let found: Text = None
  found
# Only an Option can be `None`.
x E206  type mismatch: expected Text, got None
> match names.find(name => name == "Bo") { Some(name) { name } }
x E214  a match of an Option has the arms Some(value) { } and None { }, found }
> if names.find(name => name == "Bo") { print("found") }
  1
x E206  type mismatch: expected Bool, got Option<Text>, take the Option apart with match or getOr(value), a condition compares, such as text != ""
> names.find(name => name == "Zoe")?
x E209  ? behind an Option needs a function that returns an Option, write getOr(value) for a missing one or take it apart with match
> Some("").isSome()
# An empty text is a value and not missing.
= true
```

### Result
The outcome of something that can fail: `Ok(value)` or `Err(reason)`.
Words: exception, error, throw, try catch, error handling, failure, errno, raise, Ok, Err
Form: `Result<TYPE>`

There are no exceptions. A function that can fail gives a `Result`, and the compiler does not let you ignore it. `match` handles both cases, and the program goes on.

```duoryn
fn half(n: Int) -> Result<Int> {
    if n % 2 != 0 { return Err(intText(n) + " is odd") }
    return Ok(n / 2)
}

fn main() {
    for n in [10, 7] {
        match half(n) {
            Ok(value) { print(value) }
            Err(reason) { print("sorry, " + reason) }
        }
    }
}
```

```output
5
sorry, 7 is odd
```

```edges
fn half(n: Int) -> Result<Int> {
    if n % 2 != 0 { return Err(intText(n) + " is odd") }
    return Ok(n / 2)
}
> half(10)
= Ok(5)
> half(7)
= Err("7 is odd")
> half(7).getOr(0)
= 0
> half(7)?
! 7 is odd
> half(10) + 1
x E206  type mismatch: expected Int, got Result<Int>, a ? behind the call passes its failure on, getOr(value) replaces it and match handles it
> half(10)
  1
x E502  nothing looks at this Result, so a failure would go unnoticed, use match, or ? to pass it on, or let _ = to ignore it
> let result = half(10)
  1
x E502  nothing looks at result, so a failure would go unnoticed, use match, or ? behind the value to pass it on, or call it _result to ignore it
> let _ = half(7)
  1
# The failure is ignored on purpose.
= 1
> half(10) == 5
x E206  type mismatch: expected Result<Int>, got Int, wrap the value in Ok(...)
> match half(7) { Ok(n) { n } }
x E214  a match of a Result has the arms Ok(value) { } and Err(reason) { }, found }
> try { half(7) }
  1
x E205  unknown variable: try, return a Result and take it apart with match
> throw "odd"
  1
x E205  unknown variable: throw, return a Result and take it apart with match
```

### ?
Take the value of a Result, or end the function with the error.
Words: question mark, propagate, unwrap, try, pass on an error, rethrow, early return
Form: `EXPRESSION?`

The function around it needs a `Result` too, because it returns the error. In `main` an error ends the program and shows the reason.

```duoryn
fn total(lines: List<Text>) -> Result<Int> {
    var sum = 0
    for line in lines { sum += parseInt(line)? }
    return Ok(sum)
}

fn main() {
    print(total(["5", "7"])?)
    match total(["5", "seven"]) {
        Ok(sum) { print(sum) }
        Err(reason) { print(reason) }
    }
}
```

```output
12
expected an Int, found "seven"
```

```duoryn stops
fn main() {
    let age = parseInt("twenty")?
    print(age)
}
```

```output
main.duo:2: expected an Int, found "twenty"
```

```edges
fn total(lines: List<Text>) -> Result<Int> {
    var sum = 0
    for line in lines { sum += parseInt(line)? }
    return Ok(sum)
}
> total([])
= Ok(0)
> total(["5", "x", "y"])
# The first failure ends the function, nobody looks at "y".
= Err("expected an Int, found \"x\"")
> total(["5"])? + 1
= 6
> total(["x"])? + 1
! expected an Int, found "x"
> 5?
x E209  ? stands behind a Result or an Option, got Int, a choice between two values is written if n == 1 { a } else { b }
> parseInt("5")??
x E209  ? stands behind a Result or an Option, got Int, a choice between two values is written if n == 1 { a } else { b }
> ["tea"].find(name => name == "tea")?
# `main` can pass on an error, but no missing value.
x E209  ? behind an Option needs a function that returns an Option, write getOr(value) for a missing one or take it apart with match
> let n = ?parseInt("5")
  n
# The sign stands behind the call.
x E104  expected a value, found ?
```

## Permissions and promises

A function says in its head what it may touch: files, the network, the clock. So you see from the first line what it can do. The promises about memory further down are for programs with narrow limits. You can leave them out while you learn.

### uses
Name what a function may do besides calculating, such as reading files.
Words: permission, capability, effect, E303, access, allow, files, network, console
Form: `fn NAME() uses PERMISSION, PERMISSION { ... }`

Without `uses` a function may only print. With it, the list is complete, so add `console` when the function prints too. Whoever calls the function needs the same permissions. The compiler prints the list that you have to write.

| Permission | Allows |
| --- | --- |
| `console` | Print |
| `input`, `args`, `env` | Read what the user types, the arguments, the environment |
| `files`, `database` | Read and write files, or the store |
| `clock`, `random` | Read the time and wait, get random numbers |
| `net`, `connect` | Be a server, call other servers |
| `process` | Start other programs |

```duoryn
fn save(path: Text, note: Text) -> Result<Text> uses files {
    writeFile(path, note)?
    return readText(path)
}

fn main() uses files, console {
    print(save("note.txt", "buy milk")?)
}
```

```output
buy milk
```

```edges
fn save(note: Text) -> Result<Bool> uses files { return writeFile("note.txt", note) }
> save("milk")?
# Who calls the function needs the same permission.
x E303  missing permission files in function main, save in line 3 needs files. Write uses console, files
> readText("note.txt")?
x E303  missing permission files in function main, readText in line 3 needs files. Write uses console, files
> readLine()?.getOr("")
x E303  missing permission input in function main, readLine in line 3 needs input. Write uses console, input
> unixMillis() > 0
x E303  missing permission clock in function main, unixMillis in line 3 needs clock. Write uses console, clock
> environment("PORT")
x E303  missing permission env in function main, environment in line 3 needs env. Write uses console, env
> tryArg(0)
x E303  missing permission args in function main, tryArg in line 3 needs args. Write uses console, args
> randomBytes(4)?.len
x E303  missing permission random in function main, randomBytes in line 3 needs random. Write uses console, random
```

### none
Promise that a function only calculates and touches nothing outside.
Words: pure function, no side effects, permission, cannot print
Form: `fn NAME() uses none { ... }`

Then it cannot even print. The same arguments give the same result every time.

```duoryn
fn netPrice(gross: Int) -> Int uses none {
    return gross * 100 / 119
}

fn main() {
    print(netPrice(11900))
}
```

```output
10000
```

```edges
fn netPrice(gross: Int) -> Int uses none { return gross * 100 / 119 }
fn shown<T>(value: T) -> T uses none {
    print(toJson(value))
    return value
}
> netPrice(11900)
= 10000
> netPrice(1)
= 0
> shown(5)
# `print` is not allowed there.
x E303  missing permission console in function shown, print in line 3 needs console. Write uses console
```

### noalloc
Promise that a function takes no new memory.
Words: no allocation, heap, malloc, free, allocator, performance, garbage collection
Form: `fn NAME() noalloc { ... }`

The compiler checks the promise. It fits functions that read and calculate. Building a text or a list needs memory, so that is refused.

```duoryn
fn total(prices: List<Int>) -> Int noalloc uses none {
    var sum = 0
    for price in prices { sum += price }
    return sum
}

fn main() {
    print(total([250, 390, 120]))
}
```

```output
760
```

```edges
fn total(prices: List<Int>) -> Int noalloc uses none {
    var sum = 0
    for price in prices { sum += price }
    return sum
}
> total([])
= 0
> total([9223372036854775807, 1])
# A promise about memory does not prevent other mistakes.
! integer overflow, the result needs more than 64 bits
```

### retains
Limit how much memory the result of a function keeps in use.
Words: memory limit, keep alive, memory leak, slice, lifetime, release, free, reference
Form: `fn NAME() -> TYPE retains 16B { ... }`

You never free memory yourself. A small part of a large file can still keep more in use than you expect, and with `retains` the compiler proves that it does not. The units are `B`, `KiB` and `MiB`.

```duoryn
fn header(message: Bytes) -> Bytes retains 3B {
    return message.take(3)
}

fn main() {
    let message = "GET /orders/17 and a lot of other bytes"
    print(header(message).asText())
}
```

```output
GET
```

```edges
fn header(message: Bytes) -> Bytes retains 3B { return message.take(3) }
fn all<T>(message: Bytes, _more: T) -> Bytes retains 3B { return message }
> header("GET /orders").asText()
= "GET"
> header("GO").asText()
# Less than the limit is fine.
= "GO"
> header("").len
= 0
> all("GET /orders", 0).len
# The compiler refuses a function that may keep more.
x E301  the result may keep more than 3 bytes of a larger value, return a part with a known end such as data.take(3)
```

### peak
Set the most memory that may be in use while a function runs.
Words: memory limit, maximum memory, cap, budget, ulimit, out of memory
Form: `fn NAME() peak 8MiB { ... }`

It counts all memory of the program, also that of its callers. A program that needs more stops with a message.

```duoryn
fn main() peak 8MiB {
    let page = "duoryn ".repeat(1000)
    print(page.len)
}
```

```output
7000
```

```edges
fn page(times: Int) -> Int peak 1MiB { return "duoryn ".repeat(times).len }
> page(0)
= 0
> page(100000)
= 700000
> page(1000000)
! managed memory peak limit exceeded
> let photo = bytes(2000000)
  page(1) + photo.len
# The photo of the caller counts as well.
! managed memory peak limit exceeded
```

## Tests and several files

### test
Check that your functions do what you expect.
Words: unit test, assertion, testing, check, test case, tdd
Form: `test "WHAT HOLDS" { ... }`

`duoryn test prices.duo` runs all tests of the file. A normal start of the program leaves them out, so here only the last line prints. When one test fails, the others still run.

```duoryn
fn withTax(net: Int) -> Int { return net * 119 / 100 }

test "the tax is added" {
    assert(withTax(100) == 119)
    assert(withTax(0) == 0)
}

fn main() {
    print(withTax(200))
}
```

```output
238
```

```edges
fn withTax(net: Int) -> Int { return net * 119 / 100 }
test "this one is wrong" { assert(withTax(100) == 0) }
> withTax(100)
# A normal start does not run the test, so nobody notices. `duoryn test` does.
= 119
> test "inside" { assert(true) }
  1
# A test stands outside of all functions.
x E205  unknown variable: test
```

### assert
Stop the program when something is not true that has to be true.
Words: check, test, expect, assertEqual, invariant, panic, abort, precondition
Form: `assert(CONDITION, REASON)`

The reason can be left out. A comparison such as `count > 0` then shows its values. Use it for mistakes in the program. For wrong input from outside return an `Err`.

```duoryn stops
fn average(total: Int, count: Int) -> Int {
    assert(count > 0)
    return total / count
}

fn main() {
    print(average(100, 4))
    print(average(100, 0))
}
```

```output
25
main.duo:2: assertion failed: 0 > 0
```

```edges
let count = 0
> assert(count == 0)
  "goes on"
= "goes on"
> assert(count > 0)
  1
! assertion failed: 0 > 0
> assert(count > 0, "nothing to share")
  1
! assertion failed: nothing to share (0 > 0)
> assert("tea" == "Tea")
  1
! assertion failed: "tea" == "Tea"
> assert(count == 0 && count > 5)
  1
# Two conditions show no values. Write two lines with `assert`.
! assertion failed
> assert(0.1 + 0.2 == 0.3)
  1
! assertion failed: 0.30000000000000004 == 0.3
> assert(count)
  1
x E206  type mismatch: expected Bool, got Int, a condition compares, such as n != 0
> assertEqual(count, 0)
  1
# Write `assert(count == 0)`.
x E205  unknown function: assertEqual, Duoryn has assert(a == b)
```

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
# The function has another name, see the page Math and vectors: `mean`.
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
