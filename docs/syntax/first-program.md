---
title: Your first program
group: Syntax
summary: How a program starts, how it prints, and how you write notes in it.
from: Syntax
guide: A first function
programs: hello
---

Write a program into a file such as `hello.duo` and start it with `duoryn run hello.duo`. You can also change and run every example of these pages in the [playground](/playground).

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
x E205  wrong arguments to readLine: got (Text), write readLine() -> Result<Option<Text>> uses input or readLine(most: Int) -> Result<Option<Text>> uses input, parseInt(text) reads a number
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
