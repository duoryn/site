---
title: Exact numbers
group: Numbers and time
summary: Money, taxes and shares without a rounding error. Every digit is kept.
module: decimal
guide: Money and other exact numbers
---

`0.1 + 0.2` is `0.30000000000000004` as a Float, because a Float is binary. A `Decimal` keeps every digit, so use it for prices, taxes, interest and invoices. Say `use decimal` at the top and give the type once:

```duoryn
use decimal

fn main() {
    let a: Decimal = 0.1
    let b: Decimal = 0.2
    print(a + b)
}
```

```output
0.3
```

| You have | Write |
| --- | --- |
| A number in the code | `let price: Decimal = 19.99` |
| An Int in a variable | Nothing. `price * count` and `let total: Decimal = count` just work |
| A text, from a user, a file or a database | `decimal(text)?` |
| A Float in a variable | `decimal(x)?` |
| JSON | A field of the type `Decimal`, `fromJson` reads it exactly |

The `?` stands where something can go wrong: a text can be no number, and a Float can be infinite. An Int always fits, so it needs neither a function nor a `?`.

A small invoice shows all of it:

```duoryn
use decimal

fn main() {
    let price: Decimal = 19.99
    let count = 3
    let net = price * count
    let tax = (net * 0.19).rounded(2, Rounding.HalfUp)
    print("Net:", net)
    print("Tax:", tax)
    print("Total:", net + tax)
}
```

```output
Net: 59.97
Tax: 11.39
Total: 71.36
```

## Make a Decimal

### decimal
Read an exact number from a Text, an Int or a Float.
Words: int or float, unknown number, any number, parse, string to decimal, text to decimal, float to decimal, convert float, money, price, BigDecimal, 0.1 + 0.2, add floats, sum of floats

Use it for everything that comes from outside. The `?` passes the error on when the value is no number. An Int or a number in the code cannot fail, so `decimal(5)` needs no `?`.

```input
0.2
```

```duoryn
use decimal

fn main() uses console, input {
    let amount = decimal(readLine()?.getOr("0"))?
    print(amount + 0.1)
}
```

```output
0.3
```

You do not have to know whether a value is whole or not. `decimal` takes a Text, an Int or a Float, and the result is the same number.

```duoryn
use decimal

fn main() {
    let whole = 1
    let half = 0.5
    print(decimal("1")?, decimal(whole), decimal(half)?)
}
```

```output
1 1 0.5
```

```edges
> decimal("19.90")?
# Zeros at the end do not change the number.
= 19.9
> decimal("007.50")?
= 7.5
> decimal("-0")?
= 0
> decimal("1.5e3")?
= 1500
> decimal(0.1)
# A number in the code is exact here too.
= 0.1
> decimal(0.1 + 0.2)?
= 0.3
> decimal("123456789012345678901234567890.123456789")?
= 123456789012345678901234567890.123456789
> decimal("")
= Err("expected a decimal number such as 12.50, found \"\"")
> decimal(" 5")
# Remove blanks with `trim()` first.
= Err("expected a decimal number such as 12.50, found \" 5\"")
> decimal("1,5")
# The point is always `.`, never a comma.
= Err("expected a decimal number such as 12.50, found \"1,5\"")
> decimal("5.")
= Err("expected a decimal number such as 12.50, found \"5.\"")
> decimal("+5")
= Err("expected a decimal number such as 12.50, found \"+5\"")
> decimal("1e10000")
= Err("a decimal number has up to 10000 digits on each side of the point, found \"1e10000\"")
> let a = decimal("0.1")
  a + 0.2
# Without the `?`, `a` is a Result that could be an error.
x E206  type mismatch: expected Decimal, got Result<Decimal>, a in line 3 is a Result, write ? behind decimal(...) there, or take it apart with match
> let count = 5
  decimal(count)
# An Int gives the Decimal itself.
= 5
> let count = 5
  decimal(count).getOr(0)
# There is no Result, so there is nothing to take apart.
x E205  this is a Decimal already and no Result, so leave .getOr(...) out
> decimal(true)
x E206  wrong arguments to decimal: got (Bool), it is declared as fn decimal(text: Text) -> Result<Decimal>, decimal takes a Text, an Int or a Float
```

### decimalOf
Make an exact number from an Int.
Words: int to decimal, convert, whole number

You rarely need it: beside a Decimal, or where one is expected, an Int works by itself. `decimalOf(count)` helps when nothing around it says that the result has to be exact, as in the last line here.

```duoryn
use decimal

fn main() {
    let price: Decimal = 19.99
    let count = 3
    print(price * count)
    let shipping: Decimal = count
    print(price + shipping)
    print(decimalOf(count) * 0.1)
}
```

```output
59.97
22.99
0.3
```

```edges
> decimalOf(-5)
= -5
> decimalOf(-9223372036854775807 - 1)
# Every Int has its Decimal.
= -9223372036854775808
> let price: Decimal = 5
  let count = 2
  count * price
# An Int beside a Decimal needs nothing.
= 10
> let part = 1
  let whole = 3
  let price: Decimal = 90
  part / whole * price
# `/` between two Ints drops the fraction, so this would be 0.
x E206  this / drops the fraction before the Decimal behind it comes, so put the Decimal in front and write .dividedBy(b, 2, Rounding.HalfUp) with the digits behind the point and the way to round, or say that the fraction may go with decimalOf(a / b)
> let price: Decimal = 2
  let count = 3
  count * 0.5 * price
# The number is exact, because a Decimal follows it.
= 3
> decimalOf(2.5)
# Write `let x: Decimal = 2.5`.
x E206  wrong arguments to decimalOf: got (Float), it is declared as fn decimalOf(n: Int) -> Decimal, toFloat(n) turns the Int into a Float, x.toInt() drops the decimals of the Float
> decimalOf("3")
# A text is read with `decimal("3")?`.
x E206  wrong arguments to decimalOf: got (Text), it is declared as fn decimalOf(n: Int) -> Decimal, parseInt(text) reads a number
```

### decimalOfFloat
Make an exact number from a Float.
Words: float to decimal, double to decimal, convert float, int or float, unknown number

It takes the digits that `print` shows, so a Float of 0.1 becomes exactly 0.1. Convert before you calculate: the error of `0.1 + 0.2` as Floats stays in the result.

```duoryn
use decimal

fn main() {
    let rate = 0.1
    print(decimalOfFloat(rate)? + 0.2)
}
```

```output
0.3
```

```edges
> decimalOfFloat(5.0)?
= 5
> decimalOfFloat(0.1 + 0.2)?
# Too late, the Floats have already lost the exact value.
= 0.30000000000000004
> decimalOfFloat(1e-7)?
= 0.0000001
> decimalOfFloat(1.0 / 0.0)
# Infinity is no number.
= Err("expected a decimal number such as 12.50, found \"inf\"")
> let count = 5
  decimalOfFloat(count)
# An Int has `decimal(count)`.
x E206  wrong arguments to decimalOfFloat: got (Int), it is declared as fn decimalOfFloat(x: Float) -> Result<Decimal>, toFloat(n) makes a Float
```

## Calculate

`+`, `-` and `*` are exact. A number in the code beside a Decimal is one too, so `price * 0.19` needs nothing else.

### plus, minus
Add or subtract exact numbers with + and -.
Words: add, subtract, sum, difference, +, -

```duoryn
use decimal

fn main() {
    let balance: Decimal = 100
    let bill: Decimal = 33.45
    print(balance - bill)
    print(balance + bill)
}
```

```output
66.55
133.45
```

`a + b` and `a.plus(b)` are the same. The function helps in a chain or as an argument.

```edges
let price: Decimal = 5
> price + 0.1 + 0.2
= 5.3
> price - 5.00
= 0
> 1 - price
= -4
> decimal(9223372036854775807) + 1
# There is no largest number.
= 9223372036854775808
> price.plus(1)
  price
# The result is new, `price` stays as it is. Write `price += 1` for a `var`.
x E213  nothing uses the Decimal from this line, assign it, or write let _ = in front when only the work matters
> var total = 0
  total += price
  total
# Give the type of the sum.
x E206  type mismatch: expected Int, got Decimal, write total: Decimal = 0 in line 4, so that it is exact from the start
> let x = 0.1
  price + x
# `x` is a Float here. Write `let x: Decimal = 0.1`.
x E206  type mismatch: expected Decimal, got Float, write decimalOfFloat(x)?, or write x: Decimal = 0.1 in line 4
> let count = 2
  price + count
= 7
> "total: " + price
x E206  type mismatch: expected Text, got Decimal, a.decimalText() makes a Text
```

### times
Multiply exact numbers with *.
Words: multiply, product, tax, percent, *

The result has as many digits as it needs. Round it at the end, not in between.

```duoryn
use decimal

fn main() {
    let net: Decimal = 49.90
    let tax = net * 0.19
    print(tax)
    print(tax.rounded(2, Rounding.HalfUp))
}
```

```output
9.481
9.48
```

```edges
let price: Decimal = 0.1
> price * 0.1
= 0.01
> -2 * price
= -0.2
> price * 0
= 0
> (price + 1) * (price - 1)
= -0.99
> decimal(9223372036854775807) * decimal(9223372036854775807)
= 85070591730234615847396907784232501249
> price.times(3)
# The same as `price * 3`.
= 0.3
> let count = 3
  price * count
= 0.3
```

### dividedBy
Divide, with the number of digits and the rounding that you choose.
Words: divide, quotient, /, per, average

A division such as 1 / 3 never ends, so you always say where to stop, and there is no `/`. A division by zero stops the program.

```duoryn
use decimal

fn main() {
    let total: Decimal = 100
    print(total.dividedBy(3, 2, Rounding.HalfEven))
    print(total.dividedBy(3, 10, Rounding.HalfEven))
}
```

```output
33.33
33.3333333333
```

```edges
let two: Decimal = 2
> two.dividedBy(3, 2, Rounding.HalfUp)
= 0.67
> two.dividedBy(3, 2, Rounding.Down)
= 0.66
> two.dividedBy(8, 10, Rounding.HalfUp)
# The number of digits is the most, not a fixed one.
= 0.25
> decimal(-5).dividedBy(2, 0, Rounding.HalfUp)
# A half goes away from zero.
= -3
> decimal(-5).dividedBy(2, 0, Rounding.HalfEven)
= -2
> decimal(1234).dividedBy(1, -2, Rounding.HalfUp)
# Below 0, digits in front of the point go as well.
= 1200
> decimal(0).dividedBy(5, 2, Rounding.HalfUp)
= 0
> two / 3
x E206  a Decimal has no /, because a quotient has to be rounded, write a.dividedBy(b, 2, Rounding.HalfUp) with the digits behind the point and the way to round
> two.dividedBy(3)
x E206  wrong arguments to dividedBy: got (Decimal, Decimal), it is declared as fn dividedBy(a: Decimal, b: Decimal, places: Int, rounding: Rounding) -> Decimal
> two.dividedBy(3, 2, HalfUp)
x E205  unknown variable: HalfUp, write Rounding.HalfUp
> two.dividedBy(0, 2, Rounding.HalfUp)
! division by zero
> two.dividedBy(3, 100001, Rounding.HalfUp)
! expected up to 100000 places, found 100001
```

### remainder
Get what is left over after a division.
Words: modulo, rest, %

```duoryn
use decimal

fn main() {
    let length: Decimal = 7.5
    print(length.remainder(2))
}
```

```output
1.5
```

```edges
let a: Decimal = 7.5
> a.remainder(2.5)
= 0
> decimal(1).remainder(5)
= 1
> decimal(1).remainder(0.3)
= 0.1
> (-a).remainder(2)
# The rest has the sign of the first number.
= -1.5
> a.remainder(-2)
= 1.5
> a % 2
x E206  a Decimal has no %, write a.remainder(b)
> a.remainder(0)
! division by zero
```

### tryDividedBy, tryRemainder
Divide and get an error instead of a stop when the divisor is zero.
Words: safe division, divide by zero, checked division, user input

`dividedBy` and `remainder` stop the program when somebody divides by zero. Take these two when the numbers come from a user or a file. They give a `Result`.

```duoryn
use decimal

fn main() {
    let total: Decimal = 100
    for people in [3, 0] {
        match total.tryDividedBy(people, 2, Rounding.HalfEven) {
            Ok(share) { print("each pays", share) }
            Err(reason) { print("nobody can pay:", reason) }
        }
    }
}
```

```output
each pays 33.33
nobody can pay: division by zero
```

```edges
> decimal(7).tryDividedBy(2, 2, Rounding.HalfUp)?
= 3.5
> decimal(7).tryDividedBy(0, 2, Rounding.HalfUp).isErr()
= true
> decimal(7).tryDividedBy(2, 100001, Rounding.HalfUp)?
! expected up to 100000 places, found 100001
> decimal(7).tryRemainder(2)?
= 1
> decimal(7).tryRemainder(0)?
! division by zero
```

### decimalSum
Add up a list of exact numbers.
Words: total, sum of a list, invoice

`items.sum(item => item.price)` adds a field of every item. Both are quicker than one `+` after the other.

```duoryn
use decimal

record Item { name: Text, price: Decimal }

fn main() {
    let prices: List<Decimal> = [19.99, 5.01, 0.10]
    print(decimalSum(prices))
    let items = [Item { name: "tea", price: 9.50 }, Item { name: "cup", price: 12 }]
    print(items.sum(item => item.price))
}
```

```output
25.1
21.5
```

```edges
> decimalSum([])
= 0
> decimalSum([5.50, -5.5])
= 0
> decimalSum(["0.1", "0.2"].map(text => decimal(text)?))
= 0.3
> decimalSum(["0.1", "0.2"])
# Turn the texts into numbers first, as in the line above.
x E206  wrong arguments to decimalSum: got (List<Text>), it is declared as fn decimalSum(items: List<Decimal>) -> Decimal
> [0.1, 0.2].sum()
# Without a `Decimal` these are Floats. Write `decimalSum([0.1, 0.2])`.
= 0.30000000000000004
```

### raised
Multiply a number by itself several times.
Words: power, exponent, compound interest, pow

```duoryn
use decimal

fn main() {
    let start: Decimal = 1000
    let rate: Decimal = 1.05
    print((start * rate.raised(10)).rounded(2, Rounding.HalfEven))
}
```

```output
1628.89
```

```edges
let rate: Decimal = 1.1
> rate.raised(2)
# Nothing is rounded, so each step adds digits.
= 1.21
> rate.raised(0)
= 1
> decimal(0).raised(0)
= 1
> decimal(-2).raised(3)
= -8
> decimal(2).raised(100)
= 1267650600228229401496703205376
> rate.raised(0.5)
# For a root use `squareRoot`.
x E206  wrong arguments to raised: got (Decimal, Float), it is declared as fn raised(a: Decimal, n: Int) -> Decimal, toFloat(n) turns the Int into a Float, x.toInt() drops the decimals of the Float
> rate.raised(-1)
# Divide 1 by the number instead.
! expected a power of 0 or more, found -1
> rate.raised(100001)
! the power 100001 has too many digits
```

### squareRoot
Take the square root with as many digits as you want.
Words: sqrt, root

```duoryn
use decimal

fn main() {
    let two: Decimal = 2
    print(two.squareRoot(30, Rounding.HalfEven))
}
```

```output
1.41421356237309504880168872421
```

```edges
> decimal(9).squareRoot(2, Rounding.HalfEven)
= 3
> decimal(2).squareRoot(5, Rounding.HalfEven)
= 1.41421
> decimal(2).squareRoot(0, Rounding.HalfEven)
= 1
> decimal(0.25).squareRoot(5, Rounding.HalfEven)
= 0.5
> decimal(0).squareRoot(5, Rounding.HalfEven)
= 0
> decimal(2).squareRoot()
x E206  wrong arguments to squareRoot: got (Decimal), it is declared as fn squareRoot(a: Decimal, places: Int, rounding: Rounding) -> Decimal
> decimal(9).sqrt()
x E205  sqrt takes a Float, for this Decimal write a.squareRoot(10, Rounding.HalfEven) with the digits behind the point
> decimal(-1).squareRoot(5, Rounding.HalfEven)
! a negative number has no square root
```

### tryRaised, trySquareRoot
Take a power or a root and get an error instead of a stop when there is none.
Words: safe sqrt, root of a negative number, checked power, overflow

They do the same as `raised` and `squareRoot` and give a `Result`. An error comes for a power below 0, for a result with too many digits and for the root of a negative number.

```duoryn
use decimal

fn main() {
    print(decimal(2).tryRaised(10)?)
    match decimal(-4).trySquareRoot(5, Rounding.HalfEven) {
        Ok(root) { print(root) }
        Err(reason) { print(reason) }
    }
}
```

```output
1024
a negative number has no square root
```

```edges
> decimal(1.5).tryRaised(2)?
= 2.25
> decimal(1.5).tryRaised(-1)?
! expected a power of 0 or more, found -1
> decimal(1.5).tryRaised(100001)?
! the power 100001 has too many digits
> decimal(9).trySquareRoot(2, Rounding.HalfEven)?
= 3
> decimal(9).trySquareRoot(-1, Rounding.HalfEven)?
= 0
```

### negated
Change the sign with a minus in front.
Words: minus sign, negative, opposite, refund

```duoryn
use decimal

fn main() {
    let price: Decimal = 12.50
    print(-price, price.negated())
}
```

```output
-12.5 -12.5
```

```edges
let price: Decimal = 12.50
> -(-price)
= 12.5
> (price - price).negated()
# There is no minus zero.
= 0
> 10 + -price
= -2.5
```

### shares
Split an amount so that the parts add up to exactly the whole.
Words: split a bill, distribute, divide money, allocate, percentages

The numbers in the list are the weights. `[1, 1, 1]` makes three equal parts, `[70, 30]` gives 70 and 30 percent.

```duoryn
use decimal

fn main() {
    let parts = shares(100, [1, 1, 1], 2)
    print(parts.map(part => part.decimalFixed(2, Rounding.Down)).join(", "))
}
```

```output
33.34, 33.33, 33.33
```

```edges
let total: Decimal = 100
> shares(total, [1, 1, 1], 0).map(part => part.decimalText())
# What is left over goes to the first ones here.
= ["34","33","33"]
> shares(total, [70, 30], 2).map(part => part.decimalText())
= ["70","30"]
> shares(total, [2, 1, 1], 0).map(part => part.decimalText())
= ["50","25","25"]
> shares(total, [1, 0], 2).map(part => part.decimalText())
= ["100","0"]
> shares(total, [5], 2).map(part => part.decimalText())
= ["100"]
> shares(0.02, [1, 1, 1], 2).map(part => part.decimalText())
# There are not enough cents for all three.
= ["0.01","0.01","0"]
> shares(-1, [1, 1, 1], 2).map(part => part.decimalText())
= ["-0.34","-0.33","-0.33"]
> shares(total, [0.7, 0.3], 2)
# The weights are Int values, such as `[70, 30]`.
x E206  wrong arguments to shares: got (Decimal, List<Float>, Int), it is declared as fn shares(amount: Decimal, weights: List<Int>, places: Int) -> List<Decimal>
> shares(total, [], 2)
! expected a weight above 0
> shares(total, [1, -1], 2)
! a weight is below 0
> shares(0.005, [1, 1], 2)
# Round the amount first.
! expected an amount with up to 2 digits behind the point, found "0.005"
```

## Round and show

You always name the rule, because it often comes from a contract or a law.

| Rule | 2.5 | -2.5 | 2.4 |
| --- | ---: | ---: | ---: |
| `Rounding.HalfEven`, common in banks | 2 | -2 | 2 |
| `Rounding.HalfUp`, common on invoices | 3 | -3 | 2 |
| `Rounding.HalfDown` | 2 | -2 | 2 |
| `Rounding.Up`, away from zero | 3 | -3 | 3 |
| `Rounding.Down`, towards zero | 2 | -2 | 2 |
| `Rounding.Ceiling`, to the larger number | 3 | -2 | 3 |
| `Rounding.Floor`, to the smaller number | 2 | -3 | 2 |

### rounded
Round to so many digits behind the point.
Words: round, two decimals, cents

```duoryn
use decimal

fn main() {
    let a: Decimal = 2.675
    print(a.rounded(2, Rounding.HalfUp))
    print(a.rounded(2, Rounding.Down))
}
```

```output
2.68
2.67
```

```edges
> decimal(2.5).rounded(0, Rounding.HalfEven)
= 2
> decimal(3.5).rounded(0, Rounding.HalfEven)
# A half goes to the even number.
= 4
> decimal(-2.5).rounded(0, Rounding.HalfUp)
= -3
> decimal(0.001).rounded(2, Rounding.Up)
= 0.01
> decimal(-0.001).rounded(2, Rounding.HalfUp)
= 0
> decimal(9.999).rounded(2, Rounding.HalfUp)
# It is a number, so there are no zeros at the end. `decimalFixed` shows 10.00.
= 10
> decimal(1250).rounded(-2, Rounding.HalfUp)
# Below 0, digits in front of the point go as well.
= 1300
> decimal(2.675).rounded(2)
x E206  wrong arguments to rounded: got (Decimal, Int), it is declared as fn rounded(a: Decimal, places: Int, rounding: Rounding) -> Decimal
> decimal(2.675).round()
x E205  round takes a Float, for this Decimal write a.rounded(0, Rounding.HalfUp)
> decimal(1).rounded(100001, Rounding.HalfUp)
! expected up to 100000 places, found 100001
```

### decimalText
Turn an exact number into a text, with all of its digits.
Words: decimal to string, print, show, toString

`print` shows a Decimal by itself. You need the text to put it together with others. Zeros at the end are left out.

```duoryn
use decimal

fn main() {
    let price: Decimal = 12.500
    print(price)
    print("Price: " + price.decimalText() + " EUR")
}
```

```output
12.5
Price: 12.5 EUR
```

```edges
let price: Decimal = 12.5
> decimal(1200).decimalText()
# Zeros in front of the point stay.
= "1200"
> decimal("-0.0")?.decimalText()
= "0"
> decimal("1e-20")?.decimalText()
# There is never an exponent.
= "0.00000000000000000001"
> toJson([price, 3])
# In JSON it is a number with all its digits.
= "[12.5,3]"
> "total: " + price
x E206  type mismatch: expected Text, got Decimal, a.decimalText() makes a Text
> intText(price)
x E205  intText takes an Int, for this Decimal write price.decimalText()
```

### decimalFixed
Show a number with exactly so many digits behind the point, such as 12.50.
Words: format money, two digits, toFixed, price

```duoryn
use decimal

fn main() {
    let total: Decimal = 12.5
    print("Total:", total.decimalFixed(2, Rounding.HalfEven), "EUR")
}
```

```output
Total: 12.50 EUR
```

```edges
let price: Decimal = 12.345
> price.decimalFixed(2, Rounding.HalfEven)
= "12.34"
> price.decimalFixed(2, Rounding.HalfUp)
= "12.35"
> price.decimalFixed(0, Rounding.HalfUp)
= "12"
> decimal(0).decimalFixed(2, Rounding.HalfUp)
= "0.00"
> decimal(-0.001).decimalFixed(2, Rounding.HalfUp)
# There is no minus zero.
= "0.00"
> decimal(1234567.5).decimalFixed(2, Rounding.HalfUp)
# There are no separators between thousands.
= "1234567.50"
> price.decimalFixed(2)
x E206  wrong arguments to decimalFixed: got (Decimal, Int), it is declared as fn decimalFixed(a: Decimal, places: Int, rounding: Rounding) -> Text
> price.fixed(2)
x E205  fixed takes a Float, for this Decimal write price.decimalFixed(2, Rounding.HalfUp)
> price.decimalFixed(-1, Rounding.HalfUp)
! expected 0 or more digits behind the point
```

### decimalInt
Turn a whole Decimal back into an Int.
Words: decimal to int, cents, convert

A number with digits behind the point is an error, so nothing is lost without notice. Round first when you mean it.

```duoryn
use decimal

fn main() {
    let price: Decimal = 12.50
    let cents = (price * 100).decimalInt()?
    print(cents)
}
```

```output
1250
```

```edges
> decimal(12.00).decimalInt()
= Ok(12)
> decimal(12.5).decimalInt()
= Err("expected a whole number, found \"12.5\"")
> decimal(12.5).rounded(0, Rounding.HalfUp).decimalInt()
= Ok(13)
> decimal(-3).decimalInt()
= Ok(-3)
> decimal("9223372036854775808")?.decimalInt()
= Err("the number 9223372036854775808 does not fit an Int of 64 bits")
> decimal(5).toInt()
x E205  toInt takes a Float, for this Decimal write a.decimalInt()?, which refuses a fraction
> let n: Int = decimal(5)
  n
x E206  type mismatch: expected Int, got Decimal, a.decimalInt()? makes an Int of a Decimal without a fraction
```

## Compare

### compared
Find out which of two exact numbers is larger.
Words: less than, greater than, order, <, >, max, min, at least zero, sort prices

`<`, `<=`, `>`, `>=`, `==` and `!=` work, and so do `min`, `max`, `abs`, `sorted()` and `sortedBy`. `compared` gives -1, 0 or 1 when you need all three answers at once.

```duoryn
use decimal

fn main() {
    let limit: Decimal = 100
    let price: Decimal = 99.99
    if price < limit { print("within the limit") }
    print(price == 99.990, price.compared(limit))
    print("to pay:", max(price - 120, 0))
}
```

```output
within the limit
true -1
to pay: 0
```

```edges
let a: Decimal = 1.5
> a == 1.50
= true
> 0 < a
= true
> a.compared(1.5)
= 0
> a.compared(1)
= 1
> [decimal(1), 2.5].contains(2.50)
= true
> let count = 2
  a < count
= true
> max(a, 2)
= 2
> max(a - 5, 0)
# Never below zero.
= 0
> min(a, 0.5)
= 0.5
> abs(a - 5)
= 3.5
> let prices: List<Decimal> = [9.5, 12, -3]
  prices.sorted()
= [-3,9.5,12]
> max(7 / 2, a)
# Next to a Decimal these numbers are exact, and an exact quotient has to say how it is rounded.
x E206  a Decimal has no /, because a quotient has to be rounded, write a.dividedBy(b, 2, Rounding.HalfUp) with the digits behind the point and the way to round
```

### decimalOrder
Get a text that stands in the same order as the number.
Words: sort key, key of a store, order by, sortedBy

A list needs none of this: write `items.sortedBy(item => item.price)`. The text is for places that only sort texts, such as the keys of a store.

```duoryn
use decimal

fn main() {
    let small: Decimal = 9.50
    let large: Decimal = 12
    print(small.decimalText() < large.decimalText(), small.decimalOrder() < large.decimalOrder())
}
```

```output
false true
```

```edges
let prices: List<Decimal> = [9.5, 12, -3, 0]
> prices.sortedBy(price => price.decimalOrder()).map(price => price.decimalText())
= ["-3","0","9.5","12"]
> prices.sortedBy(price => price.decimalText()).map(price => price.decimalText())
# As texts, "12" stands before "9.5".
= ["-3","0","12","9.5"]
> prices.sortedBy(price => -price)
# The largest one first, without `decimalOrder`.
= [12,9.5,0,-3]
> decimal(1.5).decimalOrder() == decimal(1.50).decimalOrder()
= true
```
