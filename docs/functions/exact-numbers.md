---
title: Exact numbers
group: Values
summary: Money, taxes and shares without a rounding error. Every digit is kept.
module: decimal
---

`0.1 + 0.2` is `0.30000000000000004` as a Float, because a Float is binary. The module `decimal` keeps every digit, so use it for prices, taxes, interest and invoices.

| You have | Write |
| --- | --- |
| A text, from a user, JSON or a database | `decimal("19.99")?` |
| An Int | `decimalOf(3)` |
| A Float | `decimal(floatText(x))?` |
| A value from outside, `1` or `0.2` | Keep it as a text: `decimal(text)?` |

## Make a Decimal

### decimal
Read an exact number from a text.
Words: int or float, unknown number, any number, parse, string to decimal, text to decimal, float to decimal, convert float, money, price, BigDecimal, 0.1 + 0.2, add floats, sum of floats

Write the number between quotes. Without them, `0.1` would be a Float that has already lost its exact value. The `?` passes the error on when the text is no number.

```duoryn
use decimal

fn main() {
    let a = decimal("0.1")?
    let b = decimal("0.2")?
    print(a.plus(b).decimalText())
}
```

```output
0.3
```

A Float has to become a text first. Do that before you calculate with it, not afterwards.

```duoryn
use decimal

fn main() {
    let rate = 0.1
    let exact = decimal(floatText(rate))?
    print(exact.plus(decimal("0.2")?).decimalText())
}
```

```output
0.3
```

You do not have to know whether somebody types `1` or `0.2`. Input is a text, and `decimal` reads both. Anything else, such as `abc`, stops the program with a message.

```input
1
```

```duoryn
use decimal

fn main() uses console, input {
    let amount = decimal(readLine()?.getOr("0"))?
    print(amount.plus(decimal("0.2")?).decimalText())
}
```

```output
1.2
```

A calculated value that can be whole or not is a Float, because a Float holds both. In the code, `1` is an Int and `1.0` is a Float.

```duoryn
use decimal

fn exact(x: Float) -> Result<Decimal> {
    return decimal(floatText(x))
}

fn main() {
    print(exact(3.0 / 3.0)?.decimalText())
    print(exact(1.0 / 5.0)?.decimalText())
}
```

```output
1
0.2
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
> decimal(0.1)
x E206  wrong arguments to decimal: got (Float), it is declared as fn decimal(text: Text) -> Result<Decimal>, floatText(x) makes a Text
> decimal("5") + decimal("6")
# Write `decimal("5")?.plus(decimal("6")?)`.
x E206  type mismatch: expected Decimal, got Result<Decimal>, a ? behind the call passes its failure on, getOr(value) replaces it and match handles it
```

### decimalOf
Make an exact number from an Int.
Words: int to decimal, convert, whole number

This cannot fail, so it needs no `?`.

```duoryn
use decimal

fn main() {
    let price = decimal("19.99")?
    print(price.times(decimalOf(3)).decimalText())
}
```

```output
59.97
```

```edges
> decimalOf(-5)
= -5
> decimalOf(-9223372036854775807 - 1)
# Every Int has its Decimal.
= -9223372036854775808
> decimalOf(2.5)
# Write `decimal("2.5")?`.
x E206  wrong arguments to decimalOf: got (Float), it is declared as fn decimalOf(n: Int) -> Decimal, x.toInt() makes an Int without the decimals, toFloat(n) a Float
> decimalOf("3")
# A text is read with `decimal("3")?`.
x E206  wrong arguments to decimalOf: got (Text), it is declared as fn decimalOf(n: Int) -> Decimal, parseInt(text) reads a number
```

## Calculate

`+`, `-` and `*` do not work on a Decimal. Each has a function, and every result is exact.

### plus, minus
Add or subtract two exact numbers.
Words: add, subtract, sum, difference, +, -

```duoryn
use decimal

fn main() {
    let balance = decimal("100.00")?
    let bill = decimal("33.45")?
    print(balance.minus(bill).decimalText())
    print(balance.plus(bill).decimalText())
}
```

```output
66.55
133.45
```

```edges
> decimal("0.1")?.plus(decimal("0.2")?)
= 0.3
> decimal("5")?.minus(decimal("5.00")?)
= 0
> decimal("1")?.minus(decimal("2.5")?)
= -1.5
> decimalOf(9223372036854775807).plus(decimalOf(1))
# There is no largest number.
= 9223372036854775808
> let price = decimal("5")?
  price.plus(decimalOf(1))
  price
# The result is new, `price` stays as it is. Write `let sum = price.plus(...)`.
= 5
> decimalOf(1) + decimalOf(2)
x E206  Decimal has only the operators == and !=
> decimalOf(1).plus(2)
# Write `plus(decimalOf(2))`.
x E206  wrong arguments to plus: got (Decimal, Int), it is declared as fn plus(a: Decimal, b: Decimal) -> Decimal
```

### times
Multiply two exact numbers.
Words: multiply, product, tax, percent, *

The result has as many digits as it needs. Round it at the end, not in between.

```duoryn
use decimal

fn main() {
    let net = decimal("49.90")?
    let tax = net.times(decimal("0.19")?)
    print(tax.decimalText())
    print(tax.rounded(2, Rounding.HalfUp).decimalText())
}
```

```output
9.481
9.48
```

```edges
> decimal("0.1")?.times(decimal("0.1")?)
= 0.01
> decimal("-2")?.times(decimal("-3")?)
= 6
> decimal("-5")?.times(decimalOf(0))
# There is no minus zero.
= 0
> decimalOf(9223372036854775807).times(decimalOf(9223372036854775807))
= 85070591730234615847396907784232501249
> decimalOf(2) * decimalOf(3)
x E206  Decimal has only the operators == and !=
> decimalOf(2).times(3)
# Write `times(decimalOf(3))`.
x E206  wrong arguments to times: got (Decimal, Int), it is declared as fn times(a: Decimal, b: Decimal) -> Decimal
```

### dividedBy
Divide, with the number of digits and the rounding that you choose.
Words: divide, quotient, /, per, average

A division such as 1 / 3 never ends, so you always say where to stop. A division by zero stops the program.

```duoryn
use decimal

fn main() {
    let total = decimal("100")?
    print(total.dividedBy(decimalOf(3), 2, Rounding.HalfEven).decimalText())
    print(total.dividedBy(decimalOf(3), 10, Rounding.HalfEven).decimalText())
}
```

```output
33.33
33.3333333333
```

```edges
> decimalOf(2).dividedBy(decimalOf(3), 2, Rounding.HalfUp)
= 0.67
> decimalOf(2).dividedBy(decimalOf(3), 2, Rounding.Down)
= 0.66
> decimalOf(1).dividedBy(decimalOf(4), 10, Rounding.HalfUp)
# The number of digits is the most, not a fixed one.
= 0.25
> decimalOf(-5).dividedBy(decimalOf(2), 0, Rounding.HalfUp)
# A half goes away from zero.
= -3
> decimalOf(-5).dividedBy(decimalOf(2), 0, Rounding.HalfEven)
= -2
> decimalOf(1234).dividedBy(decimalOf(1), -2, Rounding.HalfUp)
# Below 0, digits in front of the point go as well.
= 1200
> decimalOf(0).dividedBy(decimalOf(5), 2, Rounding.HalfUp)
= 0
> decimalOf(1).dividedBy(decimalOf(3))
x E206  wrong arguments to dividedBy: got (Decimal, Decimal), it is declared as fn dividedBy(a: Decimal, b: Decimal, places: Int, rounding: Rounding) -> Decimal
> decimalOf(1).dividedBy(decimalOf(3), 2, HalfUp)
x E205  unknown variable: HalfUp, write Rounding.HalfUp
> decimalOf(1) / decimalOf(3)
x E206  Decimal has only the operators == and !=
> decimalOf(1).dividedBy(decimalOf(0), 2, Rounding.HalfUp)
! assertion failed: division by zero (0 > 0)
> decimalOf(1).dividedBy(decimalOf(3), 100001, Rounding.HalfUp)
! assertion failed: expected up to 100000 places, found 100001
```

### remainder
Get what is left over after a division.
Words: modulo, rest, %

```duoryn
use decimal

fn main() {
    print(decimal("7.5")?.remainder(decimal("2")?).decimalText())
}
```

```output
1.5
```

```edges
> decimalOf(6).remainder(decimalOf(2))
= 0
> decimalOf(1).remainder(decimalOf(5))
= 1
> decimal("1")?.remainder(decimal("0.3")?)
= 0.1
> decimal("-7.5")?.remainder(decimalOf(2))
# The rest has the sign of the first number.
= -1.5
> decimal("7.5")?.remainder(decimalOf(-2))
= 1.5
> decimalOf(7) % decimalOf(2)
x E206  Decimal has only the operators == and !=
> decimalOf(1).remainder(decimalOf(0))
! assertion failed: division by zero (0 > 0)
```

### decimalSum
Add up a list of exact numbers.
Words: total, sum of a list, invoice

This is quicker than one `plus` after the other.

```duoryn
use decimal

fn main() {
    let prices = ["19.99", "5.01", "0.10"].map(text => decimal(text)?)
    print(decimalSum(prices).decimalText())
}
```

```output
25.1
```

```edges
> decimalSum([])
= 0
> decimalSum([decimalOf(5)])
= 5
> decimalSum([decimal("5.50")?, decimal("-5.5")?])
= 0
> decimalSum(["0.1", "0.2"])
# Turn the texts into numbers first, as in the example above.
x E206  wrong arguments to decimalSum: got (List<Text>), it is declared as fn decimalSum(items: List<Decimal>) -> Decimal
> [decimalOf(1), decimalOf(2)].sum()
# Write `decimalSum(list)`.
x E206  sum adds Int or Float values, got Decimal
```

### raised
Multiply a number by itself several times.
Words: power, exponent, compound interest, pow

```duoryn
use decimal

fn main() {
    let start = decimal("1000")?
    let growth = decimal("1.05")?.raised(10)
    print(start.times(growth).rounded(2, Rounding.HalfEven).decimalText())
}
```

```output
1628.89
```

```edges
> decimal("1.1")?.raised(2)
# Nothing is rounded, so each step adds digits.
= 1.21
> decimalOf(5).raised(0)
= 1
> decimalOf(0).raised(0)
= 1
> decimalOf(-2).raised(3)
= -8
> decimalOf(2).raised(100)
= 1267650600228229401496703205376
> decimalOf(2).raised(0.5)
# For a root use `squareRoot`.
x E206  wrong arguments to raised: got (Decimal, Float), it is declared as fn raised(a: Decimal, n: Int) -> Decimal, x.toInt() makes an Int without the decimals, toFloat(n) a Float
> decimalOf(2).raised(-1)
# Divide 1 by the number instead.
! assertion failed: expected a power of 0 or more, found -1 (-1 >= 0)
> decimalOf(2).raised(100001)
! assertion failed: the power 100001 has too many digits
```

### squareRoot
Take the square root with as many digits as you want.
Words: sqrt, root

```duoryn
use decimal

fn main() {
    print(decimal("2")?.squareRoot(30, Rounding.HalfEven).decimalText())
}
```

```output
1.41421356237309504880168872421
```

```edges
> decimalOf(9).squareRoot(2, Rounding.HalfEven)
= 3
> decimalOf(2).squareRoot(5, Rounding.HalfEven)
= 1.41421
> decimalOf(2).squareRoot(0, Rounding.HalfEven)
= 1
> decimal("0.25")?.squareRoot(5, Rounding.HalfEven)
= 0.5
> decimalOf(0).squareRoot(5, Rounding.HalfEven)
= 0
> decimalOf(2).squareRoot()
x E206  wrong arguments to squareRoot: got (Decimal), it is declared as fn squareRoot(a: Decimal, places: Int, rounding: Rounding) -> Decimal
> decimalOf(9).sqrt()
x E205  wrong arguments to sqrt: got (Decimal), write sqrt(x: Float) -> Float
> decimalOf(-1).squareRoot(5, Rounding.HalfEven)
! assertion failed: a negative number has no square root
```

### negated
Change the sign.
Words: minus sign, negative, opposite, refund

```duoryn
use decimal

fn main() {
    print(decimal("12.50")?.negated().decimalText())
}
```

```output
-12.5
```

```edges
> decimal("-12.5")?.negated()
= 12.5
> decimalOf(0).negated()
# There is no minus zero.
= 0
> -decimalOf(5)
# Write `decimalOf(5).negated()`.
x E206  type mismatch: expected Int, got Decimal
```

### shares
Split an amount so that the parts add up to exactly the whole.
Words: split a bill, distribute, divide money, allocate, percentages

The numbers in the list are the weights. `[1, 1, 1]` makes three equal parts, `[70, 30]` gives 70 and 30 percent.

```duoryn
use decimal

fn main() {
    let parts = shares(decimal("100.00")?, [1, 1, 1], 2)
    print(parts.map(part => part.decimalFixed(2, Rounding.Down)).join(", "))
}
```

```output
33.34, 33.33, 33.33
```

```edges
let total = decimal("100")?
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
> shares(decimal("0.02")?, [1, 1, 1], 2).map(part => part.decimalText())
# There are not enough cents for all three.
= ["0.01","0.01","0"]
> shares(decimal("-1")?, [1, 1, 1], 2).map(part => part.decimalText())
= ["-0.34","-0.33","-0.33"]
> shares(total, [0.7, 0.3], 2)
# The weights are Int values, such as `[70, 30]`.
x E206  wrong arguments to shares: got (Decimal, List<Float>, Int), it is declared as fn shares(amount: Decimal, weights: List<Int>, places: Int) -> List<Decimal>
> shares(total, [], 2)
! assertion failed: expected a weight above 0 (0 > 0)
> shares(total, [1, -1], 2)
! assertion failed: a weight is below 0
> shares(decimal("0.005")?, [1, 1], 2)
# Round the amount first.
! assertion failed: expected an amount with up to 2 digits behind the point, found "0.005" ({"negative":false,"parts":[],"behind":0} == {"negative":false,"parts":[5000000],"behind":1})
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
    let a = decimal("2.675")?
    print(a.rounded(2, Rounding.HalfUp).decimalText())
    print(a.rounded(2, Rounding.Down).decimalText())
}
```

```output
2.68
2.67
```

```edges
> decimal("2.5")?.rounded(0, Rounding.HalfEven)
= 2
> decimal("3.5")?.rounded(0, Rounding.HalfEven)
# A half goes to the even number.
= 4
> decimal("-2.5")?.rounded(0, Rounding.HalfUp)
= -3
> decimal("0.001")?.rounded(2, Rounding.Up)
= 0.01
> decimal("-0.001")?.rounded(2, Rounding.HalfUp)
= 0
> decimal("9.999")?.rounded(2, Rounding.HalfUp)
# It is a number, so there are no zeros at the end. `decimalFixed` shows 10.00.
= 10
> decimalOf(1250).rounded(-2, Rounding.HalfUp)
# Below 0, digits in front of the point go as well.
= 1300
> decimal("2.675")?.rounded(2)
x E206  wrong arguments to rounded: got (Decimal, Int), it is declared as fn rounded(a: Decimal, places: Int, rounding: Rounding) -> Decimal
> decimal("2.675")?.round()
x E205  wrong arguments to round: got (Decimal), write round(x: Float) -> Float
> decimalOf(1).rounded(100001, Rounding.HalfUp)
! assertion failed: expected up to 100000 places, found 100001
```

### decimalText
Turn an exact number into a text, with all of its digits.
Words: decimal to string, print, show, toString

`print` needs this text. Zeros at the end are left out.

```duoryn
use decimal

fn main() {
    print(decimal("12.500")?.decimalText())
}
```

```output
12.5
```

```edges
> decimal("1200")?.decimalText()
# Zeros in front of the point stay.
= "1200"
> decimal("-0.0")?.decimalText()
= "0"
> decimal("1e-20")?.decimalText()
# There is never an exponent.
= "0.00000000000000000001"
> print(decimalOf(5))
  1
# Write `print(decimalOf(5).decimalText())`.
x E206  print requires Int, Bool, Float or Text, got Decimal, join several values with + and intText(n), toJson(value) shows any other value
> toJson(decimal("12.5")?)
# This is how the number is stored. For JSON use `decimalText()`.
= "{\"negative\":false,\"parts\":[500000000,12],\"behind\":1}"
> "total: " + decimalOf(5)
x E206  type mismatch: expected Text, got Decimal
> intText(decimalOf(5))
x E205  wrong arguments to intText: got (Decimal), write intText(n: Int) -> Text
```

### decimalFixed
Show a number with exactly so many digits behind the point, such as 12.50.
Words: format money, two digits, toFixed, price

```duoryn
use decimal

fn main() {
    print("Total: " + decimal("12.5")?.decimalFixed(2, Rounding.HalfEven) + " EUR")
}
```

```output
Total: 12.50 EUR
```

```edges
> decimal("12.345")?.decimalFixed(2, Rounding.HalfEven)
= "12.34"
> decimal("12.345")?.decimalFixed(2, Rounding.HalfUp)
= "12.35"
> decimal("12.5")?.decimalFixed(0, Rounding.HalfUp)
= "13"
> decimalOf(0).decimalFixed(2, Rounding.HalfUp)
= "0.00"
> decimal("-0.001")?.decimalFixed(2, Rounding.HalfUp)
# There is no minus zero.
= "0.00"
> decimal("1234567.5")?.decimalFixed(2, Rounding.HalfUp)
# There are no separators between thousands.
= "1234567.50"
> decimalOf(5).decimalFixed(2)
x E206  wrong arguments to decimalFixed: got (Decimal, Int), it is declared as fn decimalFixed(a: Decimal, places: Int, rounding: Rounding) -> Text
> decimalOf(5).fixed(2)
x E205  wrong arguments to fixed: got (Decimal, Int), write x.fixed(decimals: Int) -> Text
> decimalOf(5).decimalFixed(-1, Rounding.HalfUp)
! assertion failed: expected 0 or more digits behind the point (-1 >= 0)
```

### decimalInt
Turn a whole Decimal back into an Int.
Words: decimal to int, cents, convert

A number with digits behind the point is an error, so nothing is lost without notice. Round first when you mean it.

```duoryn
use decimal

fn main() {
    let price = decimal("12.50")?
    print(price.times(decimalOf(100)).decimalInt()?)
}
```

```output
1250
```

```edges
> decimal("12.00")?.decimalInt()
= Ok(12)
> decimal("12.5")?.decimalInt()
= Err("expected a whole number, found \"12.5\"")
> decimal("12.5")?.rounded(0, Rounding.HalfUp).decimalInt()
= Ok(13)
> decimal("-3")?.decimalInt()
= Ok(-3)
> decimal("9223372036854775808")?.decimalInt()
= Err("the number 9223372036854775808 does not fit an Int of 64 bits")
> decimalOf(5).toInt()
x E205  wrong arguments to toInt: got (Decimal), write x.toInt() -> Int
```

## Compare

### compared
Find out which of two exact numbers is larger.
Words: less than, greater than, order, <, >, max, min

The result is -1, 0 or 1. For equal numbers, `a == b` works as well.

```duoryn
use decimal

fn main() {
    let limit = decimal("100")?
    let price = decimal("99.99")?
    if price.compared(limit) < 0 { print("within the limit") }
    print(decimal("1.5")? == decimal("1.50")?)
}
```

```output
within the limit
true
```

```edges
> decimal("1.5")?.compared(decimal("1.50")?)
= 0
> decimalOf(2).compared(decimalOf(1))
= 1
> decimalOf(-2).compared(decimalOf(1))
= -1
> decimalOf(1) < decimalOf(2)
# Write `a.compared(b) < 0`.
x E206  Decimal has only the operators == and !=
> decimalOf(1) == 1
# Write `== decimalOf(1)`.
x E206  type mismatch: expected Decimal, got Int
> decimalOf(1).compared(2)
x E206  wrong arguments to compared: got (Decimal, Int), it is declared as fn compared(a: Decimal, b: Decimal) -> Int
> max(decimalOf(1), decimalOf(2))
x E205  wrong arguments to max: got (Decimal, Decimal), write max(a: Int, b: Int) -> Int or max(a: Float, b: Float) -> Float
```

### decimalOrder
Sort a list by an exact number.
Words: sort prices, order by, sortedBy

```duoryn
use decimal

record Item { name: Text, price: Decimal }

fn main() {
    let items = [Item { name: "tea", price: decimal("9.50")? }, Item { name: "cup", price: decimal("12")? }, Item { name: "pen", price: decimal("1.20")? }]
    print(items.sortedBy(item => item.price.decimalOrder()).map(item => item.name).join(", "))
}
```

```output
pen, tea, cup
```

```edges
let prices = [decimal("9.5")?, decimalOf(12), decimalOf(-3), decimalOf(0)]
> prices.sortedBy(price => price.decimalOrder()).map(price => price.decimalText())
= ["-3","0","9.5","12"]
> prices.sortedBy(price => price.decimalText()).map(price => price.decimalText())
# As texts, "12" stands before "9.5".
= ["-3","0","12","9.5"]
> prices.sortedBy(price => price.negated().decimalOrder()).map(price => price.decimalText())
# The largest one first.
= ["12","9.5","0","-3"]
> prices.sortedBy(price => price).map(price => price.decimalText())
x E206  sortedBy needs Int, Float or Text values, got Decimal
> decimal("1.5")?.decimalOrder() == decimal("1.50")?.decimalOrder()
= true
```
