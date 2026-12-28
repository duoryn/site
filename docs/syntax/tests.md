---
title: Tests
group: Syntax
summary: Write tests beside your code, with a server or with random values.
from: Syntax
guide: Tests
---

## Write a test

### test
Check that your functions do what you expect.
Words: unit test, assertion, testing, check, test case, tdd
Form: `test "WHAT HOLDS" { ... }`

`duoryn test prices.duo` runs all tests of the file. A normal start of the program leaves them out, so here only the last line prints. When one test fails, the others still run.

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

```edges
fn withTax(net: Int) -> Int { return net * 119 / 100 }
test "this one is wrong" { assert(withTax(100) == 0) }
> withTax(100)
# A normal start does not run the test, so nobody notices. `duoryn test` does.
= 119
> test "inside" { assert(true) }
  1
# A test stands outside of all functions.
x E205  unknown variable: test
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

```edges
let count = 0
> assert(count == 0)
  "goes on"
= "goes on"
> assert(count > 0)
  1
! assertion failed: 0 > 0
> assert(count > 0, "nothing to share")
  1
! assertion failed: nothing to share (0 > 0)
> assert("tea" == "Tea")
  1
! assertion failed: "tea" == "Tea"
> assert(count == 0 && count > 5)
  1
# Two conditions show no values. Write two lines with `assert`.
! assertion failed
> assert(0.1 + 0.2 == 0.3)
  1
! assertion failed: 0.30000000000000004 == 0.3
> assert(count)
  1
x E206  type mismatch: expected Bool, got Int, a condition compares, such as n != 0
> assertEqual(count, 0)
  1
# Write `assert(count == 0)`.
x E205  unknown function: assertEqual, Duoryn has assert(a == b)
```
