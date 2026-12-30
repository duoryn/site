---
title: Functions
group: Syntax
summary: Give a piece of work a name, with values that go in and one that comes out.
from: Syntax
guide: Functions as arguments
---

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
= [2,4]
> let tens = [1, 2, 3].map(n => { if n == 2 { return 0 } n * 10 })
  tens
# Behind `=>` it gives the value of this function, not of the one around it.
= [10,0,30]
```

### =>
Say in a few words what happens with each item of a list.
Words: lambda, closure, arrow function, anonymous function, callback, inline function, ->
Form: `NAME => EXPRESSION`

The name in front stands for one item. It works in the operations of a list, such as `map`, `filter`, `find`, `any`, `all`, `count`, `sum` and `sortedBy`, and wherever a function is wanted, see [functions as values](#fn-Text).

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
x E205  nothing tells the types of this function, write them behind the name, such as let double: fn(Int) -> Int = n => ...
> ["5", "x"].map(text => parseInt(text)?)
# The first failure ends the whole function.
! expected an Int, found "x"
> emptyList<Text>().map(name => name.len)
= []
```

### fn(Text)
Keep a function in a variable, a record, a list or a map, and give one back as a result.
Words: closure, callback, function pointer, delegate, higher-order function, router, plugin, handler table, strategy, first-class function
Form: `fn(TYPE, ...) -> TYPE`

This is the type of a function. It has the types of the parameters and the type of the result, and `uses` when the function needs permissions. The value is a small function with `=>` or the name of one.

```duoryn
record Command {
    name: Text
    help: Text
    run: fn(Text) -> Text
}

fn shout(text: Text) -> Text { return text.upper() + "!" }

fn main() {
    let commands = [
        Command { name: "shout", help: "make it loud", run: shout },
        Command { name: "count", help: "count the letters", run: text => intText(text.len) }
    ]
    for command in commands { print(command.name + ": " + command.run("hello")) }
}
```

```output
shout: HELLO!
count: 5
```

A function can also make another one. What stands behind `=>` keeps the values that it uses, here the percent:

```duoryn
fn discount(percent: Int) -> fn(Int) -> Int {
    return cents => cents - cents * percent / 100
}

fn main() {
    let sale = discount(20)
    let staff = discount(50)
    print(sale(1000), staff(1000))
    print(toJson([250, 1200].map(sale)))
}
```

```output
800 500
[200,960]
```

It keeps them as they were at that moment, and it cannot change a variable around it. Give the new value back as the result.

The type tells what the function may do. `fn(Text)` may print, `fn(Text) uses files` may also use files, and `fn(Text) uses none` nothing. Whoever calls it needs the same permissions, and whoever only keeps it needs none. So a function from somebody else can never do more than its type says.

```edges
fn adder(n: Int) -> fn(Int) -> Int { return x => x + n }
fn save(text: Text) uses files { let _ = writeFile("note.txt", text) }
fn area(width: Int, height: Int) -> Int { return width * height }
> adder(2)(5)
= 7
> let f: fn(Int, Int) -> Int = area
  f(4, 5)
= 20
> let clean: fn(Text) -> Text = trim
  clean("  tea ")
= "tea"
> let double = n => n * 2
  double(5)
x E205  nothing tells the types of this function, write them behind the name, such as let double: fn(Int) -> Int = n => ...
> var rate = 2
  let f: fn(Int) -> Int = n => n * rate
  rate = 10
  f(5)
# It kept the 2.
= 10
> var total = 0
  let add: fn(Int) -> Int = n => { total += n total }
  add(5)
x E206  a function that is kept as a value cannot change total, a variable around it, because it can run when that is gone. Give the new value back as the result, or keep it in a store
> var steps = emptyMap<Text, fn(Int) -> Int>()
  steps["twice"] = n => n * 2
  steps["twice"](21)
= 42
> let steps: List<fn(Int) -> Int> = [adder(1), adder(10)]
  steps.map(step => step(5))
= [6,15]
> let f: fn(Text) = save
  f("tea")
  "saved"
x E303  save needs files, but the type fn(Text) does not allow it here. Write uses console, files behind that type
> adder(1) == adder(1)
# Nobody can tell whether two functions do the same.
x E206  functions have no equality, compare a name or a number that stands beside the function
> let f: fn(Int) -> Int = n => 10 / n
  f(0)
! division by zero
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
