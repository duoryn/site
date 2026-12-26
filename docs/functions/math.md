---
title: Math and vectors
group: Values
summary: Powers, logarithms, angles, random numbers, and products of long lists of numbers.
from: Vectors
module: math
---

Most of these functions need `use math` at the top of the file. They take and give a `Float`, so write `2.0` and not `2`, and turn an Int into a Float with `toFloat(n)`. Rounding, `sqrt`, `min`, `max` and `abs` need no module and are on the page Numbers.

## Powers and logarithms

### pow
Raise a number to a power, such as 2 to the power 10.
Words: power, exponent, **, ^, squared, cubed, compound interest, root

A power of 0.5 is the square root, one of `1.0 / 3.0` the cube root. A negative number needs a whole number as its power, otherwise the result is `NaN`, which means that it is no number.

```duoryn
use math

fn main() {
    let start = 1000.0
    let years = 10
    let saved = start * pow(1.05, toFloat(years))
    print(saved.fixed(2))
    print(pow(2.0, 10.0))
}
```

```output
1628.89
1024
```

```edges
> pow(2.0, -1.0)
= 0.5
> pow(9.0, 0.5)
# The power 0.5 is the square root.
= 3
> pow(5.0, 0.0)
= 1
> pow(0.0, 0.0)
= 1
> pow(0.0, -1.0)
# 1 divided by 0 is infinite for a Float.
= inf
> pow(-2.0, 3.0)
= -8
> pow(-8.0, 1.0 / 3.0)
# For the cube root write `-pow(8.0, 1.0 / 3.0)`.
= NaN
> pow(10.0, 400.0)
# The largest Float has 309 digits in front of the point.
= inf
> pow(2.0, 10.0).toInt()
= 1024
> pow(2, 10)
x E206  wrong arguments to pow: got (Int, Int), it is declared as fn pow(x: Float, y: Float) -> Float noalloc, toFloat(n) makes a Float
> let n = 2.0 ** 10.0
  n
x E104  expected a value, found *
```

### exp
Raise the number e, about 2.718, to a power.
Words: exponential, e^x, growth, decay, euler number

```duoryn
use math

fn main() {
    let coffee = 20.0 + 70.0 * exp(-0.05 * 30.0)
    print("after 30 minutes: " + coffee.fixed(1) + " degrees")
}
```

```output
after 30 minutes: 35.6 degrees
```

```edges
> exp(0.0)
= 1
> exp(1.0)
= 2.7182818284590455
> exp(-1.0)
= 0.36787944117144233
> exp(710.0)
# From about 709.8 on, the result is too large for a Float.
= inf
> exp(-746.0)
# The result is too small and becomes 0.
= 0
> exp(1)
x E206  wrong arguments to exp: got (Int), it is declared as fn exp(x: Float) -> Float noalloc, toFloat(n) makes a Float
```

### ln
Take the natural logarithm, the opposite of `exp`.
Words: log, logarithm, natural log, loge, doubling time

It answers how long something grows until it reaches a size. Zero gives minus infinity, shown as `-inf`, and a negative number `NaN`.

```duoryn
use math

fn main() {
    let years = ln(2.0) / ln(1.05)
    print("the money doubles in " + years.fixed(1) + " years")
}
```

```output
the money doubles in 14.2 years
```

```edges
> ln(1.0)
= 0
> ln(0.0)
= -inf
> ln(-1.0)
= NaN
> ln(1.0 / 0.0)
= inf
> ln(8.0) / ln(2.0)
# This gives the logarithm to any base, here 2.
= 3
> log(8.0)
# The names are `ln`, `log2` and `log10`.
x E205  unknown function: log, Duoryn has print
> ln(8)
x E206  wrong arguments to ln: got (Int), it is declared as fn ln(x: Float) -> Float noalloc, toFloat(n) makes a Float
```

### log2, log10
Take the logarithm to base 2 or to base 10.
Words: logarithm, log base 2, log base 10, number of bits, number of digits, decibel, magnitude

`log2` tells how often a number can be halved, `log10` goes up by 1 for each further digit.

```duoryn
use math

fn main() {
    print(log2(1024.0))
    print(log10(1000.0))
    print(log10(54321.0).floor() + 1.0)
}
```

```output
10
3
5
```

```edges
> log2(8.0)
= 3
> log2(0.5)
= -1
> log2(10.0)
= 3.321928094887362
> log10(999.0)
# One more than the part in front of the point is the number of digits.
= 2.9995654882259823
> log10(0.001)
= -3
> log2(0.0)
= -inf
> log10(-5.0)
= NaN
> log2(8)
x E206  wrong arguments to log2: got (Int), it is declared as fn log2(x: Float) -> Float noalloc, toFloat(n) makes a Float
```

## Angles

Angles are in radians, where half a turn is `pi()`. Multiply degrees by `pi() / 180.0` to get radians, and radians by `180.0 / pi()` to get degrees.

### pi
Get the number pi, 3.14159.
Words: circle, circumference, M_PI, radians, degrees

It is a function, so write the parentheses.

```duoryn
use math

fn main() {
    let radius = 2.5
    print("area: " + (pi() * radius * radius).fixed(2))
    print("around: " + (2.0 * pi() * radius).fixed(2))
}
```

```output
area: 19.63
around: 15.71
```

```edges
> pi()
= 3.141592653589793
> pi
x E205  pi is a function, a call is written pi(...)
> PI
x E205  unknown variable: PI, did you mean pi?
> 2 * pi()
# Write `2.0 * pi()`.
x E206  type mismatch: expected Int, got Float, x.toInt() makes an Int without the decimals, toFloat(n) a Float
```

### sin, cos, tan
Get the sine, cosine or tangent of an angle.
Words: sine, cosine, tangent, trigonometry, triangle, circle, wave, angle, degrees

The results are rounded in the last digit, so `sin(pi())` is a very small number and not exactly 0.

```duoryn
use math

fn main() {
    let angle = 30.0 * pi() / 180.0
    let ladder = 4.0
    print("height: " + (ladder * sin(angle)).fixed(2))
    print("distance: " + (ladder * cos(angle)).fixed(2))
    print(tan(pi() / 4.0).fixed(3))
}
```

```output
height: 2.00
distance: 3.46
1.000
```

```edges
> sin(0.0)
= 0
> sin(pi())
# This is 0.00000000000000012. Compare with `abs(x) < 0.001` and not with 0.
= 1.2246467991473532e-16
> sin(90.0)
# 90 is meant in radians here.
= 0.8939966636005579
> sin(90.0 * pi() / 180.0)
= 1
> cos(pi())
= -1
> tan(pi() / 4.0)
= 0.9999999999999999
> tan(pi() / 2.0)
# The tangent of 90 degrees has no value, and `pi()` is rounded.
= 1.633123935319537e16
> cos(1.0 / 0.0)
= NaN
> sin(0)
x E206  wrong arguments to sin: got (Int), it is declared as fn sin(x: Float) -> Float noalloc, toFloat(n) makes a Float
```

### asin, acos, atan
Get the angle back from its sine, cosine or tangent.
Words: arcsine, arccosine, arctangent, inverse sine, inverse cosine, inverse tangent, angle from sides

`asin` and `acos` take a number from -1 to 1, and give `NaN` for any other. For the direction of a point use `atan2`.

```duoryn
use math

fn degrees(angle: Float) -> Text {
    return (angle * 180.0 / pi()).fixed(1)
}

fn main() {
    print(degrees(asin(0.5)))
    print(degrees(acos(0.5)))
    print(degrees(atan(1.0)))
}
```

```output
30.0
60.0
45.0
```

```edges
> asin(1.0)
= 1.5707963267948966
> asin(1.0) * 180.0 / pi()
= 90
> asin(1.1)
# No angle has a sine above 1.
= NaN
> acos(-1.0)
= 3.141592653589793
> atan(1.0 / 0.0)
# The largest result is a quarter turn.
= 1.5707963267948966
> asin(sin(3.0))
# Two angles have the same sine, and the result lies between -pi / 2 and pi / 2.
= 0.14159265358979323
> acos(0)
x E206  wrong arguments to acos: got (Int), it is declared as fn acos(x: Float) -> Float noalloc, toFloat(n) makes a Float
```

### atan2
Get the direction of a point, seen from 0, 0.
Words: angle between points, direction, heading, bearing, polar coordinates, arctangent

The first argument is `y`, the second `x`. The result is right in all four directions, because it sees both signs.

```duoryn
use math

fn main() {
    let x = -3.0
    let y = 3.0
    print((atan2(y, x) * 180.0 / pi()).fixed(1))
}
```

```output
135.0
```

```edges
> atan2(1.0, 1.0) * 180.0 / pi()
= 45
> atan2(-1.0, -1.0) * 180.0 / pi()
# The result lies between -180 and 180 degrees.
= -135
> atan2(1.0, 0.0) * 180.0 / pi()
# Straight up. `atan(y / x)` would divide by zero.
= 90
> atan2(0.0, -1.0) * 180.0 / pi()
= 180
> atan2(0.0, 0.0)
# The point itself has no direction, the result is 0.
= 0
> atan2(1, 1)
x E206  wrong arguments to atan2: got (Int, Int), it is declared as fn atan2(y: Float, x: Float) -> Float noalloc, toFloat(n) makes a Float
```

## Random numbers and limits

### randomInt
Get a random whole number, such as the roll of a die.
Words: random, rand, dice, range, uniform, shuffle, pick a random item, random number generator

Both limits can come up. The function needs `uses random`. For a random item take `items[randomInt(0, items.len - 1)]`. The numbers come from the system and are good enough for secrets.

```duoryn
use math

fn main() uses random, console {
    let die = randomInt(1, 6)
    print(die >= 1 && die <= 6)
}
```

```output
true
```

In a test, `testRandom(7)` in front of it gives the same numbers every time.

```edges
uses random
> randomInt(5, 5)
= 5
> let n = randomInt(-3, 3)
  n >= -3 && n <= 3
= true
> randomInt(6, 1)
! assertion failed: randomInt takes the lower limit first (6 <= 1)
> let names = emptyList<Text>()
  names[randomInt(0, names.len - 1)]
# An empty list has no random item. Ask for `names.len > 0` first.
! assertion failed: randomInt takes the lower limit first (0 <= -1)
> randomInt(6)
# Write `randomInt(1, 6)`.
x E206  wrong arguments to randomInt: got (Int), it is declared as fn randomInt(low: Int, high: Int) -> Int
> randomInt(0.0, 1.0)
x E206  wrong arguments to randomInt: got (Float, Float), it is declared as fn randomInt(low: Int, high: Int) -> Int, x.toInt() makes an Int without the decimals, toFloat(n) a Float
> random()
x E205  unknown function: random, Duoryn has randomBytes
```

### clamp
Keep a number between a lower and an upper limit.
Words: limit, restrict, bound, between, constrain, saturate, min max

It is for Float values. For an Int write `max(low, min(n, high))`.

```duoryn
use math

fn main() {
    for volume in [-5.0, 42.0, 130.0] { print(clamp(volume, 0.0, 100.0)) }
    let page = 17
    print(max(1, min(page, 12)))
}
```

```output
0
42
100
12
```

```edges
> clamp(130.0, 0.0, 100.0)
= 100
> clamp(100.0, 0.0, 100.0)
= 100
> clamp(5.0, 3.0, 3.0)
= 3
> clamp(5.0, 100.0, 0.0)
! assertion failed: clamp takes the lower limit first (100 <= 0)
> clamp(0.0 / 0.0, 0.0, 1.0)
# NaN is no number and stays one.
= NaN
> clamp(5, 0, 10)
x E206  wrong arguments to clamp: got (Int, Int, Int), it is declared as fn clamp(x: Float, low: Float, high: Float) -> Float noalloc, toFloat(n) makes a Float
> max(0, min(12, 10))
# The same for an Int.
= 10
```

### relu
Turn every negative number into 0.
Words: rectifier, activation function, neural network, max with zero, not below zero

```duoryn
use math

fn main() {
    print(relu(2.5))
    print(relu(-2.5))
}
```

```output
2.5
0
```

```edges
> relu(0.0)
= 0
> relu(-0.001)
= 0
> relu(1.0 / 0.0)
= inf
> relu(5)
x E206  wrong arguments to relu: got (Int), it is declared as fn relu(x: Float) -> Float noalloc, toFloat(n) makes a Float
> [1.5, -2.0].map(relu)
# For a whole list.
= [1.5,0]
```

## Lists of numbers

A vector is a list of numbers that belong together, such as the measured values of a day.

### mean
Get the average of a list of Float values.
Words: average, avg, arithmetic mean, statistics

The list cannot be empty, that stops the program. For Int values write `toFloat(numbers.sum()) / toFloat(numbers.len)`.

```duoryn
use math

fn main() {
    let temperatures = [18.5, 21.0, 24.5, 19.0]
    print(mean(temperatures).fixed(2))
    let grades = [1, 2, 2, 4]
    print(toFloat(grades.sum()) / toFloat(grades.len))
}
```

```output
20.75
2.25
```

```edges
> mean([5.0])
= 5
> mean([1.0, 2.0])
= 1.5
> mean([])
! assertion failed: mean needs a value (0 > 0)
> mean([1, 2])
x E206  wrong arguments to mean: got (List<Int>), it is declared as fn mean(values: List<Float>) -> Float noalloc
> mean([1.0, 0.0 / 0.0])
# One NaN makes the whole result NaN.
= NaN
> mean([1e308, 1e308])
# The sum is too large for a Float.
= inf
```

### argmax
Find the position of the largest number in a list.
Words: index of maximum, largest, max of a list, best score, max_element

Use it to get the largest number itself, too. The list cannot be empty.

```duoryn
use math

fn main() {
    let days = ["Mon", "Tue", "Wed"]
    let hours = [6.5, 9.0, 7.25]
    let best = argmax(hours)
    print(days[best] + ": " + floatText(hours[best]))
}
```

```output
Tue: 9
```

```edges
> argmax([5.0])
= 0
> argmax([6.5, 9.0, 9.0])
# The first of two equal ones.
= 1
> argmax([-3.0, -1.0])
= 1
> argmax([])
! assertion failed: argmax needs a value (0 > 0)
> argmax([1, 3, 2])
x E206  wrong arguments to argmax: got (List<Int>), it is declared as fn argmax(values: List<Float>) -> Int noalloc
> argmax([6.5, 9.0, 7.0].map(hour => -hour))
# The position of the smallest number.
= 0
```

### dot
Multiply two lists item by item and add up the products.
Words: dot product, inner product, scalar product, weighted sum, similarity, cosine similarity, length of a vector

Both lists have the same length. The dot product of a list with itself is the square of its length as a vector.

```duoryn
use math

fn main() {
    let amounts = [2.0, 1.0, 3.0]
    let prices = [2.5, 3.9, 1.2]
    print(dot(amounts, prices).fixed(2))
    let way = [3.0, 4.0]
    print(dot(way, way).sqrt())
}
```

```output
12.50
5
```

```edges
> dot([1.0, 0.0], [0.0, 1.0])
# 0 means that the two directions have a right angle.
= 0
> dot([], [])
= 0
> dot([1.0], [1.0, 2.0])
! dot requires equal vector lengths
> dot([1, 2], [3, 4])
x E206  wrong arguments to dot: got (List<Int>, List<Int>), it is declared as fn dot(a: List<Float>, b: List<Float>) -> Float noalloc
> dot([0.1, 0.2], [1.0, 1.0])
# A Float has a small error.
= 0.30000000000000004
> dot([1e200], [1e200])
= inf
```

### packedDot
Do the same as `dot`, without loading the module `math`.
Words: dot product, inner product, vector product, built in

```duoryn
fn main() {
    print(packedDot([1.0, 2.0], [3.0, 4.0]))
}
```

```output
11
```

```edges
> packedDot([], [])
= 0
> packedDot([1.0], [1.0, 2.0])
! dot requires equal vector lengths
> packedDot([1, 2], [3, 4])
x E206  type mismatch: expected List<Float>, got List<Int>
```

## Vectors in Bytes

Files with the vectors of a model often store each number in 32 bits, as the type `float` of C does. These functions calculate with such Bytes directly, without making a list first. The lowest byte of every number comes first.

### dot32
Multiply two vectors of 32-bit numbers and add up the products.
Words: float32, f32, single precision, dot product, embedding, similarity, model weights, simd

Usually the bytes come from a file. Here a small function makes them: `floatBits` gives the 64 bits of a Float, and `bits32` takes from them the 32 bits of the shorter form. It is right for usual numbers, not for 0 and not for very large or small ones.

```duoryn
fn bits32(x: Float) -> Int {
    let bits = floatBits(x)
    let sign = shiftLeft(shiftRight(bits, 63), 31)
    let size = bitAnd(shiftRight(bits, 52), 2047) - 896
    return sign + shiftLeft(size, 23) + bitAnd(shiftRight(bits, 29), 8388607)
}

fn packed(numbers: List<Float>) -> Bytes {
    var data = bytes(numbers.len * 4)
    for i in 0..numbers.len { data.putNumber(i * 4, 4, bits32(numbers[i])) }
    return data
}

fn main() {
    print(dot32(packed([1.0, 2.0, 0.5]), packed([4.0, -1.5, 8.0])))
}
```

```output
5
```

```edges
fn packed(numbers: List<Int>) -> Bytes {
    var data = bytes(numbers.len * 4)
    for i in 0..numbers.len { data.putNumber(i * 4, 4, numbers[i]) }
    return data
}
let one = packed([1065353216])
let two = packed([1073741824])
> dot32(one, two)
# The bytes hold 1.0 and 2.0.
= 2
> dot32(bytes(0), bytes(0))
= 0
> dot32(one, one + two)
! dot32 requires equal vector lengths
> dot32(bytes(3), bytes(3))
# Each number has four bytes, so the length is a multiple of 4.
! invalid binary32 vector range
> dot32([1.0], [2.0])
# For a List use `dot`.
x E205  wrong arguments to dot32: got (List<Float>, List<Float>), write dot32(a: Bytes, b: Bytes) -> Float
```

### dot32At, dot32Rows
Multiply one row of a table, or every row, with a vector of 32-bit numbers.
Words: matrix, matrix vector product, float32, search embeddings, nearest neighbor, rows

The rows of the table stand one behind the other. `dot32At` takes the position of the first byte of a row, `dot32Rows` gives one result for each row. In this program the numbers are 1.0, 2.0, 3.0 and 4.0, already as 32 bits.

```duoryn
fn packed(numbers: List<Int>) -> Bytes {
    var data = bytes(numbers.len * 4)
    for i in 0..numbers.len { data.putNumber(i * 4, 4, numbers[i]) }
    return data
}

fn main() {
    let table = packed([1065353216, 1073741824, 1077936128, 1082130432])
    let vector = packed([1065353216, 1065353216])
    print(toJson(dot32Rows(table, vector)))
    let rowSize = vector.len
    print(dot32At(table, rowSize, vector)) // the second row
}
```

```output
[3,7]
7
```

```edges
fn packed(numbers: List<Int>) -> Bytes {
    var data = bytes(numbers.len * 4)
    for i in 0..numbers.len { data.putNumber(i * 4, 4, numbers[i]) }
    return data
}
let table = packed([1065353216, 1073741824, 1077936128, 1082130432])
let vector = packed([1065353216, 1065353216])
> dot32Rows(bytes(0), vector)
# A table without rows gives no result.
= []
> dot32Rows(table, bytes(0))
! invalid binary32 matrix shape
> dot32Rows(table, packed([1065353216, 0, 0]))
# Four numbers make no rows of three.
! invalid binary32 matrix shape
> dot32At(table, 0, vector)
= 3
> dot32At(table, 4, vector)
# The position counts bytes, so this starts at the second number and not in the second row.
= 5
> dot32At(table, 16, vector)
! invalid binary32 vector range
> dot32At(table, -8, vector)
! invalid binary32 vector range
```
