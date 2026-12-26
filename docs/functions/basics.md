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

### print
Show a value on the screen, on a line of its own.
Words: output, write, console, println, printf, cout, echo, log, show, print several values, print multiple values, comma, same line
Form: `print(VALUE)`

It takes one value: a Text, an Int, a Float or a Bool. Join several values to one text with `+`. For a list, a record or a map use `print(toJson(value))`.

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

Several values on one line, as `print(a, b, c)` in other languages. `intText` and `floatText` turn numbers into texts:

```duoryn
fn main() {
    let name = "tea"
    let count = 3
    let price = 2.5
    print(name + " " + intText(count) + " " + floatText(price))
}
```

```output
tea 3 2.5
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

### const
Name a value that the whole program can use.
Words: constant, global, define, static, constexpr, fixed value, limit
Form: `const NAME = VALUE`

A constant stands outside of functions. There are no global variables that change: give such values to functions instead. Write the type for a list, a map or the result of a function.

```duoryn
const MAX_TRIES = 3
const COLORS: List<Text> = ["red", "green", "blue"]

fn main() {
    print("You have " + intText(MAX_TRIES) + " tries.")
    print(COLORS[0])
}
```

```output
You have 3 tries.
red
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
    print(name + " is " + intText(age) + " years old and " + floatText(height) + " m tall")
    print(member)
}
```

```output
Ada is 36 years old and 1.65 m tall
true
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

### "a" + "b"
Put texts and values together into one text.
Words: concatenate, join strings, string interpolation, format, template, f-string, sprintf, value in text, append, ${}, braces
Form: `"..." + NAME + "..."`

A number has to become a text first, with `intText(n)` or `floatText(x)`. A text has no places for values: `"Hello {name}"` prints the braces as they are.

```duoryn
fn main() {
    let name = "Ada"
    let count = 3
    print("Hello " + name + ", you have " + intText(count) + " new messages.")
}
```

```output
Hello Ada, you have 3 new messages.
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
    print(intText(count) + " " + word)
}
```

```output
1 file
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

### 0..n
Count from one number up to another one, without the last.
Words: range, for i, count, loop n times, from to, ..=, step, count down, enumerate
Form: `for NAME in FROM..TO { ... }`

`1..4` gives 1, 2 and 3. Write `1..n + 1` to include `n`. A range stands only behind `in`, and it always goes up by one: `3..0` runs no round at all. For other steps use `while`.

```duoryn
fn main() {
    for i in 1..4 { print(i) }
    for i in 0..3 { print("from the end: " + intText(2 - i)) }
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
    print(intText(years) + " years")
}
```

```output
4 years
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

## Tests and several files

### test
Check that your functions do what you expect.
Words: unit test, assertion, testing, check, test case, tdd
Form: `test "WHAT HOLDS" { ... }`

`duoryn test prices.duo` runs all tests of the file. A normal start of the program leaves them out, so here only the last line prints.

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
