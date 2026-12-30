---
title: Vectors
group: Values
summary: Compare and combine long rows of small numbers, as search and AI models do.
from: Vectors
guide: Vector products
programs: ai
---

## Texts of numbers

### packedDot
Do the same as `dot`, built into the language.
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

### bytes32, floats32
Turn a list of numbers into vectors of 32 bits for each number, and back.
Words: float32, embedding, pack, unpack, Float32Array, tobytes

```duoryn
fn main() {
    let vector = bytes32([0.5, -1.5, 2.0])
    print(vector.len)
    print(dot32(vector, vector))
    print(toJson(floats32(vector)))
}
```

```output
12
6.5
[0.5,-1.5,2]
```

```edges
> floats32(bytes32([0.1]))[0]
# The nearest number with 32 bits.
= 0.10000000149011612
> bytes32([]).len
= 0
> floats32(bytes(5))
! floats32 requires numbers of 4 bytes
```

### dot8, dot8At
Add the products of numbers of 1 byte. A vector takes a quarter of the memory this way.
Words: int8, quantization, quantized embeddings, similarity, dot product

The numbers go from -128 to 127, and the sum is exact. `dot8At` takes one vector out of many that stand behind each other.

```duoryn
fn main() {
    let a = bytes(4, 2)
    let b = bytes(4, 255)
    print(dot8(a, b))
    print(dot8At(bytes(12, 3), 4, a))
}
```

```output
-8
24
```

```edges
> dot8(bytes(2, 128), bytes(2, 128))
= 32768
> dot8(bytes(0), bytes(0))
= 0
> dot8(bytes(3), bytes(4))
! dot8 requires vectors with the same length
> dot8At(bytes(12), 10, bytes(4))
! invalid range of a vector with numbers of 1 byte
```
