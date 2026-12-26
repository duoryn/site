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
