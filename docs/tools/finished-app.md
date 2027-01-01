---
title: From source to finished app
group: Tools
summary: Check a program, repair what the compiler finds, test it, and build one file that you can give away.
---

You write text, and at the end there is one file that runs without anything else. These are all steps between the two. Every command here ran with this version, and the output is what it printed.

| Step | Command |
| --- | --- |
| Create a project | `duoryn new shop` |
| Look for errors | `duoryn check` |
| Try it | `duoryn run` |
| Run the tests | `duoryn test` |
| Bring it into the standard format | `duoryn fmt` |
| Make the finished program | `duoryn build` |

Without a file, each command takes the project in the folder where you are.

## Create a project

```console
$ duoryn new shop
Created shop
$ find shop -type f
shop/duoryn.toml
shop/src/main.duo
```

The program is in `src/main.duo`. `duoryn.toml` lists packages from other folders. A single file such as `hello.duo` works too, so you need no project for a small program.

## Find and repair errors

Here is a program with a mistake.

```file shop/src/main.duo
fn total(prices: List<Int>) -> Int {
    var sum = 0
    for price in prices {
        sum += price
    }
    return sum
}

fn main() {
    print("Total: " + total([3, 5]))
}
```

`check` reads the whole program and builds nothing, so it answers at once.

```console
$ duoryn check shop
shop/src/main.duo:10:23  E206  type mismatch: expected Text, got Int, intText(n) makes a Text, or give print several values, such as print("total", n)
```

The line says where: the file, the line and the column. `E206` is the code of the error, and the text says what is wrong and what to write in its place. The page [Error messages](/docs/errors) explains every code, and `duoryn guide E206` prints the same in the terminal. A program with an error never starts, so nothing goes wrong halfway.

Here `print` takes several values. The repaired program also gets a test.

```file shop/src/main.duo
fn total(prices: List<Int>) -> Int {
    var sum = 0
    for price in prices {
        sum += price
    }
    return sum
}

fn main() {
    print("Total:", total([3, 5]))
}

test "a total has all prices" {
    assert(total([3, 5]) == 8)
    assert(total([]) == 0)
}
```

```console
$ duoryn check shop
OK   shop/src/main.duo
$ duoryn run shop
Total: 8
```

With `--all` you get every error at once, and with `--json` in a form for editors and AI assistants.

## Test it

```console
$ duoryn test shop
PASS a total has all prices
1 passed, 0 failed
```

Each test runs in a process of its own. See [Tests](/docs/syntax/tests) for tests with files, servers, a fixed clock and random values.

## Keep it tidy

`fmt` writes every file in the same format. `lint` finds what `check` finds, and private functions that nothing calls. Both print nothing bad here. In an automatic check use `fmt --check`, which changes nothing and fails when something would change.

```console
$ cd shop && duoryn fmt --check && duoryn lint
OK   src/main.duo
```

## Build the finished program

```console
$ duoryn build shop -o shop-app
shop-app
$ ./shop-app
Total: 8
```

`shop-app` is a program for Linux and the processor of the computer that built it. `--target arm64` or `--target x86-64` makes it for the other one, and `--target windows` makes an `.exe` for Windows. It needs no Duoryn, no library and no other file on the computer where it runs. Copy it there, and it is installed. For a container an empty image is enough.

## See what it needs

`explain` lists what each function may reach. The program of a stranger that calculates totals and wants `connect` deserves a question.

```console
$ duoryn explain shop
fn total(prices: List<Int>) -> Int
  effects []
fn main()
  effects ["console"]
```

## Where to go from here

- A program that answers requests: [Build a small service](/docs/service) and the library [http](/docs/libraries/http)
- Start it with the computer, behind a proxy or in a container: [Services on Linux](/docs/services)
- A library for the browser, Node.js or Cloudflare Workers: [Use from JavaScript](/docs/tools/javascript)
- A program for Windows: [Programs for Windows](/docs/tools/programs-for-windows)
- An installer with an entry in the menu: [Files that install your program](/docs/tools/install-files)
- A computer with macOS, or the compiler on Windows: the [portable edition](/get-started#portable)
