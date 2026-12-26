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
