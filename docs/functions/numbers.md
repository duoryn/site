---
title: Numbers
group: Values
summary: Convert, round and compare numbers, read them from a text, and work with single bits.
from: Numbers
---

A whole number is an `Int`, from about -9 to 9 quintillion (19 digits). A number with a point is a `Float`, with about 16 exact digits. `+`, `-`, `*`, `/` and `%` are signs of the [syntax](/docs/syntax/values), sine and logarithms are in the library [Mathematics](/docs/libraries/math).

| You have | You want | Use |
| --- | --- | --- |
| A text | An Int or a Float | `parseInt(text)?`, `parseFloat(text)?` |
| An Int | A text | `intText(n)` |
| A Float | A text | `floatText(x)`, or `x.fixed(2)` for two decimals |
| An Int | A Float | `toFloat(n)` |
| A Float | An Int | `x.toInt()`, or `x.round().toInt()` |
| A price | A sum that is exact | An Int with cents, or the module `decimal` |

## Numbers and texts

### parseInt
Read a whole number from a text.
Words: string to int, atoi, strtol, stoi, convert text to number, parse, to integer, user input

What users type is a text, also when it looks like a number. It may be no number, so the result is a `Result`. Blanks around the number are an error: use `text.trim()` first.

```duoryn
fn main() {
    let answer = " 42 "
    print(parseInt(answer.trim())? + 1)
    match parseInt("12 apples") {
        Ok(n) { print(n) }
        Err(reason) { print(reason) }
    }
}
```

```output
43
expected an Int, found "12 apples"
```

`getOr` gives another number when the text is none.

```duoryn
fn main() {
    print(parseInt("").getOr(0))
}
```

```output
0
```

```edges
> parseInt("-12")
= Ok(-12)
> parseInt("+7")
= Ok(7)
> parseInt("007")
= Ok(7)
> parseInt("")
= Err("expected an Int, found \"\"")
> parseInt(" 5")
# Remove blanks with `trim()` first.
= Err("expected an Int, found \" 5\"")
> parseInt("1.0")
# A number with a point is read by `parseFloat`.
= Err("expected an Int, found \"1.0\"")
> parseInt("1,000")
= Err("expected an Int, found \"1,000\"")
> parseInt("0xff")
= Err("expected an Int, found \"0xff\"")
> parseInt("9223372036854775807")
# The largest Int.
= Ok(9223372036854775807)
> parseInt("9223372036854775808")
= Err("the number 9223372036854775808 does not fit an Int of 64 bits")
> parseInt("abc")?
# The `?` in `main` stops the program with the message.
! expected an Int, found "abc"
```

### parseFloat
Read a number with a point from a text.
Words: string to float, string to double, atof, strtod, stod, decimal number, parse

The point is always `.`, never a comma. For money use `decimal`, which keeps every digit.

```duoryn
fn main() {
    let height = parseFloat("1.75")?
    print(height * 2.0)
    match parseFloat("1,75") {
        Ok(x) { print(x) }
        Err(reason) { print(reason) }
    }
}
```

```output
3.5
expected a Float, found "1,75"
```

```edges
> parseFloat("1.75")
= Ok(1.75)
> parseFloat("3")
# A whole number is fine as well.
= Ok(3)
> parseFloat("2.5e3")
= Ok(2500)
> parseFloat("-0.5")
= Ok(-0.5)
> parseFloat(".5")
= Ok(0.5)
> parseFloat("5.")
= Ok(5)
> parseFloat("1,75")
= Err("expected a Float, found \"1,75\"")
> parseFloat("")
= Err("expected a Float, found \"\"")
> parseFloat(" 1.5")
= Err("expected a Float, found \" 1.5\"")
> parseFloat("1e999")
= Err("the number 1e999 does not fit a Float")
> parseFloat("NaN")
= Err("expected a Float, found \"NaN\"")
```

### intText
Turn a whole number into a text.
Words: int to string, itoa, to_string, number to text, convert, concatenate a number

You need it to put a number into a text with `+`. `print(n)` works without it.

```duoryn
fn main() {
    let count = 3
    print("You have " + intText(count) + " new messages.")
    print(intText(7).padStart(3, "0"))
}
```

```output
You have 3 new messages.
007
```

```edges
> intText(0)
= "0"
> intText(-7)
= "-7"
> intText(1000000)
# There are no separators between thousands.
= "1000000"
> intText(-9223372036854775807 - 1)
# The smallest Int.
= "-9223372036854775808"
> intText(2.5)
x E205  wrong arguments to intText: got (Float), write intText(n: Int) -> Text, toFloat(n) turns the Int into a Float, x.toInt() drops the decimals of the Float
> intText(5) + 1
x E206  type mismatch: expected Text, got Int, intText(n) makes a Text
```

### floatText
Turn a Float into a text with all the digits that it needs.
Words: float to string, double to string, number to text, convert, 0.1 + 0.2, rounding error

A Float is binary, so some results have a small error, and this shows it. For a fixed number of decimals use `fixed`.

```duoryn
fn main() {
    print("height: " + floatText(1.65) + " m")
    print("sum: " + floatText(0.1 + 0.2))
}
```

```output
height: 1.65 m
sum: 0.30000000000000004
```

```edges
> floatText(1.0)
# A whole number has no point.
= "1"
> floatText(1)
x E205  wrong arguments to floatText: got (Int), write floatText(x: Float) -> Text, write floatText(1.0) or intText(1)
> floatText(0.1 + 0.2)
= "0.30000000000000004"
> floatText(-0.0)
= "-0"
> floatText(1.0 / 3.0)
= "0.3333333333333333"
> floatText(1e21)
= "1e21"
> floatText(0.0000005)
= "5e-7"
> floatText(1.0 / 0.0)
= "inf"
> floatText(0.0 / 0.0)
= "NaN"
```

### fixed
Show a Float with exactly so many digits behind the point.
Words: two decimals, format number, toFixed, printf %.2f, setprecision, round to text, decimals

The result is a text to show, not a number to calculate with. `fixed(0)` leaves the point out.

```duoryn
fn main() {
    let average = 23.0 / 7.0
    print(average.fixed(2))
    print((12.5).fixed(2) + " kg")
}
```

```output
3.29
12.50 kg
```

```edges
> (2.0).fixed(2)
= "2.00"
> (2.5).fixed(0)
# A half goes away from zero.
= "3"
> (-2.5).fixed(0)
= "-3"
> (1.005).fixed(2)
# The Float nearest to 1.005 is a little smaller. Use a Decimal for money.
= "1.00"
> (0.0).fixed(2)
= "0.00"
> (-0.001).fixed(2)
= "-0.00"
> (1.0 / 0.0).fixed(2)
= "inf"
> (1.5).fixed(-1)
! expected 0 to 100 decimals
> (1.5).fixed(101)
! expected 0 to 100 decimals
> 5.fixed(2)
x E205  wrong arguments to fixed: got (Int, Int), write x.fixed(decimals: Int) -> Text, toFloat(n) makes a Float
> toFloat(5).fixed(2)
= "5.00"
```

## Int and Float

### toFloat
Turn a whole number into a Float.
Words: int to float, int to double, cast, convert, static_cast, as f64, average

An Int and a Float do not mix: `total / 2.0` is an error for an Int `total`. Convert before you divide, because `/` between two Int values drops the decimals.

```duoryn
fn main() {
    let total = 17
    let people = 5
    print(total / people)
    print(toFloat(total) / toFloat(people))
}
```

```output
3
3.4
```

```edges
> toFloat(3) / 2.0
= 1.5
> toFloat(-7)
= -7
> toFloat(9007199254740993)
# From 2^53 on, a Float cannot hold every whole number.
= 9.007199254740992e15
> toFloat(1.5)
x E205  wrong arguments to toFloat: got (Float), write toFloat(n: Int) -> Float, the value is a Float already
```

### toInt
Turn a Float into a whole number and drop the digits behind the point.
Words: float to int, double to int, cast, truncate, cut off decimals, trunc, as i64

It does not round. Use `x.round().toInt()` for the nearest whole number.

```duoryn
fn main() {
    print((7.9).toInt())
    print((-7.9).toInt())
    print((7.9).round().toInt())
}
```

```output
7
-7
8
```

```edges
> (2.9).toInt()
= 2
> (-2.9).toInt()
# The decimals are cut off, nothing is rounded.
= -2
> (2.9).round().toInt()
= 3
> (-0.5).toInt()
= 0
> (1e19).toInt()
! the Float 1e19 does not fit an Int of 64 bits
> (0.0 / 0.0).toInt()
! the Float NaN does not fit an Int of 64 bits
> 3.toInt()
x E205  wrong arguments to toInt: got (Int), write x.toInt() -> Int, the value is an Int already
```

### tryToInt
Turn a Float into a whole number, with an error for one that does not fit.
Words: checked cast, float to int, NaN, infinity, overflow, safe conversion

`toInt` stops the program for such a number. Use this one when the number comes from outside.

```duoryn
fn main() {
    print((2.5e3).tryToInt()?)
    match (1e30).tryToInt() {
        Ok(n) { print(n) }
        Err(reason) { print(reason) }
    }
}
```

```output
2500
the Float 1e30 does not fit an Int of 64 bits
```

```edges
> (2.9).tryToInt()
= Ok(2)
> (1e19).tryToInt()
= Err("the Float 1e19 does not fit an Int of 64 bits")
> (0.0 / 0.0).tryToInt()
= Err("the Float NaN does not fit an Int of 64 bits")
> (1.0 / 0.0).tryToInt().getOr(0)
= 0
```

## Round

### round
Round to the nearest whole number.
Words: nearest, rounding, round half up, whole number, round to two decimals

The result is still a Float. A half goes away from zero. To show a number with two decimals use `fixed(2)`.

```duoryn
fn main() {
    print((2.4).round())
    print((2.5).round())
    print((-2.5).round())
}
```

```output
2
3
-3
```

To round to a step, divide by it first and multiply afterwards.

```duoryn
fn main() {
    let minutes = 52.0
    print((minutes / 15.0).round() * 15.0)
}
```

```output
45
```

```edges
> (2.4).round()
= 2
> (2.5).round()
= 3
> (-2.5).round()
# A half goes away from zero.
= -3
> (0.49999999999999994).round()
= 0
> ((2.345) * 100.0).round() / 100.0
= 2.35
> (1.0 / 0.0).round()
= inf
> 5.round()
x E205  wrong arguments to round: got (Int), write round(x: Float) -> Float, toFloat(n) makes a Float
```

### floor, ceil
Round down or up to a whole number.
Words: round down, round up, ceiling, pages needed, next whole number

Down means towards the smaller number, so `(-2.5).floor()` is -3. For two positive Int values, `(a + b - 1) / b` rounds up without a Float.

```duoryn
fn main() {
    let eggs = 32.0
    print((eggs / 10.0).floor())
    print((eggs / 10.0).ceil())
    print((-2.5).floor())
}
```

```output
3
4
-3
```

```edges
> (2.9).floor()
= 2
> (-2.1).floor()
= -3
> (2.1).ceil()
= 3
> (-2.9).ceil()
= -2
> (3.0).ceil()
= 3
> (0.0 / 0.0).floor()
= NaN
```

## Everyday arithmetic

### min, max
Get the smaller or the larger of two numbers.
Words: minimum, maximum, smallest, largest, limit, clamp, fmin, fmax, at most, at least

For the smallest number of a list, sort it or go through it with a loop. Decimals work too: `max(price - discount, 0)`.

```duoryn
fn main() {
    let order = 12
    let stock = 8
    print("we can send", min(order, stock))
    var hottest = -100
    for degrees in [18, 24, 21] { hottest = max(hottest, degrees) }
    print(hottest)
}
```

```output
we can send 8
24
```

```edges
> min(3, 3)
= 3
> min(-1, 0)
= -1
> max(2.5, 2.0)
= 2.5
> min(1, 2.0)
# Both numbers have the same type.
x E205  wrong arguments to min: got (Int, Float), write min(a: Int, b: Int) -> Int or min(a: Float, b: Float) -> Float, toFloat(n) turns the Int into a Float, x.toInt() drops the decimals of the Float
> max(0.0 / 0.0, 1.0)
= NaN
> min([3, 1, 2])
# For a list use `sortedBy` and the first item.
x E205  wrong arguments to min: got (List<Int>), write min(a: Int, b: Int) -> Int or min(a: Float, b: Float) -> Float
```

### abs
Get a number without its sign.
Words: absolute value, fabs, distance, difference, magnitude, positive

```duoryn
fn main() {
    let planned = 40
    let needed = 46
    print("off by", abs(planned - needed))
    print(abs(-2.5))
}
```

```output
off by 6
2.5
```

```edges
> abs(-5)
= 5
> abs(0)
= 0
> abs(-2.5)
= 2.5
> abs(-9223372036854775807)
= 9223372036854775807
> abs(-9223372036854775807 - 1)
# The smallest Int has no positive counterpart.
! integer overflow, the result needs more than 64 bits
```

### sqrt
Take the square root of a Float.
Words: square root, root, distance, pythagoras, hypot

An Int has to become a Float first. The root of a negative number is `NaN`, which means that it is no number.

```duoryn
fn main() {
    let width = 3.0
    let height = 4.0
    print((width * width + height * height).sqrt())
    print(sqrt(toFloat(2)))
}
```

```output
5
1.4142135623730951
```

```edges
> sqrt(9.0)
= 3
> sqrt(2.0)
= 1.4142135623730951
> sqrt(0.0)
= 0
> sqrt(-1.0)
= NaN
> sqrt(9)
x E205  wrong arguments to sqrt: got (Int), write sqrt(x: Float) -> Float, toFloat(n) makes a Float
> sqrt(toFloat(9)).toInt()
= 3
```

## Limits and errors

### tryAdd, trySub, tryMul
Add, subtract or multiply, with an error when the result is too large.
Words: overflow, checked arithmetic, checked_add, integer overflow, wraparound, too large, __builtin_add_overflow

`+`, `-` and `*` never give a wrong result. They stop the program when the result does not fit into an Int. Use these three for numbers from outside, where the program has to go on.

```duoryn
fn main() {
    let price = 9000000000000000000
    match tryMul(price, 2) {
        Ok(total) { print(total) }
        Err(reason) { print(reason) }
    }
    print(tryAdd(2, 3)?)
}
```

```output
integer overflow, the result needs more than 64 bits
5
```

```duoryn stops
fn main() {
    let price = 9000000000000000000
    print(price * 2)
}
```

```output
main.duo:3: integer overflow, the result needs more than 64 bits
```

```edges
let largest = 9223372036854775807
> tryAdd(2, 3)
= Ok(5)
> tryAdd(largest, 1)
= Err("integer overflow, the result needs more than 64 bits")
> trySub(-largest, 2)
= Err("integer overflow, the result needs more than 64 bits")
> tryMul(largest, 2)
= Err("integer overflow, the result needs more than 64 bits")
> tryMul(largest, 0)
= Ok(0)
> largest + 1
# Without `try` the program stops.
! integer overflow, the result needs more than 64 bits
```

### tryDiv, tryRem
Divide, or get the rest, with an error for a division by zero.
Words: divide by zero, checked division, modulo, remainder, safe division, average of nothing

```duoryn
fn main() {
    let visitors: List<Int> = []
    print(tryDiv(100, visitors.len).getOr(0))
    match tryRem(17, 0) {
        Ok(rest) { print(rest) }
        Err(reason) { print(reason) }
    }
}
```

```output
0
division by zero
```

```edges
> tryDiv(7, 2)
# The decimals are cut off.
= Ok(3)
> tryDiv(-7, 2)
= Ok(-3)
> tryDiv(7, 0)
= Err("division by zero")
> tryRem(7, 3)
= Ok(1)
> tryRem(-7, 3)
# The rest has the sign of the first number.
= Ok(-1)
> tryRem(7, 0)
= Err("division by zero")
> tryDiv(-9223372036854775807 - 1, -1)
= Err("integer overflow, the result needs more than 64 bits")
> 7 / 0
! division by zero
```

## Bits

These functions work on the 64 bits of an Int. Use them for flags, file formats, protocols and checksums. There are no signs such as `&`, `|` or `<<`. A number can be written as `0xff`.

### bitAnd, bitOr, bitXor
Combine the bits of two numbers.
Words: &, |, ^, bitwise and, bitwise or, xor, mask, flags, bit test, bitmask

`bitAnd` keeps the bits that both have, `bitOr` those of either one, `bitXor` those that differ. `bitXor(n, -1)` turns all bits around.

```duoryn
const READ = 1
const WRITE = 2
const SHARE = 4

fn main() {
    let rights = bitOr(READ, SHARE)
    print(rights)
    print(bitAnd(rights, WRITE) != 0)
    print(bitAnd(rights, SHARE) != 0)
    print(bitXor(rights, SHARE))
}
```

```output
5
false
true
1
```

```edges
> bitAnd(6, 3)
= 2
> bitOr(6, 3)
= 7
> bitXor(6, 3)
= 5
> bitAnd(7, 0)
= 0
> bitAnd(-1, 255)
# A negative number has all upper bits set.
= 255
> bitXor(5, 5)
= 0
> bitAnd(6, 3) == 2
= true
> 6 & 3
x E100  expected a comma or ) behind an argument, found &, bits are combined with bitAnd, bitOr, bitXor, shiftLeft and shiftRight
```

### shiftLeft, shiftRight
Move the bits of a number to the left or to the right.
Words: <<, >>, bit shift, logical shift, power of two, high bits, unsigned shift

A step to the left doubles the number. `shiftRight` fills with zeros, so a negative number becomes a large positive one. Use `shiftRightSigned` when the sign counts.

The number of a color holds red, green and blue in eight bits each. This takes out the first two.

```duoryn
fn main() {
    print(shiftLeft(1, 10))
    let color = 16744448
    print(bitAnd(shiftRight(color, 16), 255))
    print(bitAnd(shiftRight(color, 8), 255))
}
```

```output
1024
255
128
```

```edges
> shiftLeft(1, 10)
= 1024
> shiftLeft(1, 63)
# The upper bit is the sign.
= -9223372036854775808
> shiftLeft(1, 64)
= 0
> shiftLeft(1, -1)
= 0
> shiftRight(1024, 3)
= 128
> shiftRight(-1, 60)
= 15
> 1 << 4
x E104  expected a value, found <, bits are combined with bitAnd, bitOr, bitXor, shiftLeft and shiftRight
```

### shiftRightSigned
Move the bits to the right and keep the sign.
Words: >>, arithmetic shift, signed shift, sar, negative number

```duoryn
fn main() {
    print(shiftRightSigned(-80, 3))
    print(shiftRight(-80, 3))
}
```

```output
-10
2305843009213693942
```

```edges
> shiftRightSigned(-16, 2)
= -4
> shiftRightSigned(16, 2)
= 4
> shiftRightSigned(-1, 64)
= -1
> shiftRightSigned(5, 64)
= 0
> shiftRightSigned(-16, 0)
= -16
```

### wrapAdd, wrapSub, wrapMul
Calculate and keep only the lower 64 bits, without an error.
Words: wraparound, wrapping_add, unsigned arithmetic, modulo 2^64, hash function, overflow allowed, random generator

Digests and simple random numbers need this. For amounts and counters use `+`, `-` and `*`, which report a number that is too large.

```duoryn
fn hash(text: Text) -> Int {
    var h = 5381
    for byte in text.asBytes() { h = wrapAdd(wrapMul(h, 33), byte) }
    return h
}

fn main() {
    print(hash("tea"))
    print(hash("a longer text overflows"))
}
```

```output
193506751
-2708226668742937543
```

```edges
let largest = 9223372036854775807
> wrapAdd(largest, 1)
= -9223372036854775808
> wrapSub(-largest, 2)
= 9223372036854775807
> wrapMul(largest, 2)
= -2
> wrapAdd(2, 3)
= 5
```

### mulHigh
Get the upper half of a product that has 128 bits.
Words: 128 bit multiplication, __int128, high word, umulh, big numbers, unsigned

Together with `wrapMul`, which gives the lower half, this makes numbers of several words.

```duoryn
fn main() {
    let a = 4294967296
    let b = 8589934592
    print(mulHigh(a, b))
    print(wrapMul(a, b))
}
```

```output
2
0
```

```edges
> mulHigh(2, 3)
# A product that fits into an Int leaves nothing above.
= 0
> mulHigh(-2, 3)
= -1
> mulHigh(9223372036854775807, 4)
= 1
> mulHigh(0, 5)
= 0
```

### swapBytes
Turn the order of the eight bytes of a number around.
Words: endian, big endian, little endian, bswap, htonl, ntohl, network byte order, byteswap

```duoryn
fn main() {
    let first = swapBytes(1)
    print(first == shiftLeft(1, 56))
    print(swapBytes(first))
}
```

```output
true
1
```

```edges
> swapBytes(1)
= 72057594037927936
> swapBytes(0)
= 0
> swapBytes(-1)
= -1
> swapBytes(swapBytes(1234))
= 1234
```

### floatBits, floatFromBits
See the 64 bits of a Float as an Int, and turn them back.
Words: bit pattern, reinterpret cast, to_bits, from_bits, ieee 754, serialize a float, memcpy, bit_cast

This is no conversion: `floatBits(1.0)` is not 1. Use it to store a Float in Bytes.

```duoryn
fn main() {
    let bits = floatBits(36.6)
    let stored = bytes(8).putInt(0, bits)
    print(floatFromBits(stored.intAt(0)))
    print(floatBits(1.0))
}
```

```output
36.6
4607182418800017408
```

```edges
> floatBits(1.0)
= 4607182418800017408
> floatBits(0.0)
= 0
> floatBits(-0.0)
= -9223372036854775808
> floatFromBits(0)
= 0
> floatFromBits(floatBits(2.5))
= 2.5
> floatFromBits(9218868437227405312)
= inf
```
