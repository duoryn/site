---
title: All commands
group: Tools
summary: What the compiler can do for you, with every option and an example.
from: Commands
---

`duoryn COMMAND FILE` works with one file or with the folder of a project. Without a file it takes the project in the current folder. `duoryn --help` prints this list, and `duoryn check --help` the options of one command.

The examples use this file.

```file shop.duo
/// The sum of all prices.
fn total(prices: List<Int>) -> Int {
    var sum = 0
    for price in prices {
        sum += price
    }
    return sum
}

fn main() uses args, console {
    print("Total:", total([3, 5]))
    if argCount() > 0 {
        print("for", arg(0))
    }
}

test "a total has all prices" {
    assert(total([3, 5]) == 8)
}
```

## Write and run a program

### new
Create the folder of a project, with a first program and a test.
Words: init, create, scaffold, project

```console
$ duoryn new demo
Created demo
$ find demo -type f
demo/duoryn.toml
demo/src/main.duo
```

### run
Build a program and start it at once.
Words: start, execute

Words behind `--` go to the program.

```console
$ duoryn run shop.duo
Total: 8
$ duoryn run shop.duo -- Ada
Total: 8
for Ada
```

### test
Run the tests of a program.
Words: unit test, assert, suite

A word behind the file takes only the tests with this word in their name.

```console
$ duoryn test shop.duo
PASS a total has all prices
1 passed, 0 failed
$ duoryn test shop.duo prices
PASS a total has all prices
1 passed, 0 failed
```

### check
Find errors without building anything.
Words: compile, type check, errors, validate, autofix, missing permission

No output of the program appears, because it does not run. `--all --json` is the form for editors and AI assistants. `--fix` writes missing permissions such as `uses files` into the heads of all functions that need them.

```console
$ duoryn check shop.duo
OK   shop.duo
$ duoryn check shop.duo --json
{"ok":true,"functions":[{"name":"total","signature":"fn total(prices: List<Int>) -> Int","retains_bytes":null,"may_allocate":false,"effects":[],"line":2,"completion_events":[],"calls":[]},{"name":"main","signature":"fn main() uses console, args","retains_bytes":null,"may_allocate":true,"effects":["args","console"],"line":10,"completion_events":[],"calls":["total"]}]}
```

### lint
Find errors and also private functions that nobody calls.
Words: unused, dead code, warnings

```console
$ duoryn lint shop.duo
OK   shop.duo
```

### fmt
Write a file in the standard format.
Words: format, prettier, style, indent

```console
$ duoryn fmt shop.duo
$ duoryn fmt shop.duo --check
```

### build
Make one file that runs without Duoryn.
Words: compile, executable, binary, release, wasm

```console
$ duoryn build shop.duo -o shop
shop
$ ./shop Ada
Total: 8
for Ada
```

With `--library` a program answers calls from other languages, see [Use from JavaScript](/docs/tools/javascript).

## Learn about the language and a program

### guide
Look up a function, a library or an error without a browser.
Words: help, manual, man, docs

```console
$ duoryn guide split
text.split(separator: Text) -> List<Text>
    The parts between the separators. Empty parts stay. An empty separator stops the program.

```

### doc
Write the functions and types of a file as Markdown.
Words: documentation, api, docs

```console
$ duoryn doc shop.duo
# Duoryn API
## fn total(prices: List<Int>) -> Int
 The sum of all prices.

  effects []
## fn main() uses console, args
  effects ["args","console"]
```

### explain
See what each function may reach and what it keeps in memory.
Words: permissions, effects, memory, audit

```console
$ duoryn explain shop.duo
fn total(prices: List<Int>) -> Int
  effects []
fn main() uses console, args
  effects ["args","console"]
```

### diff
See whether a new version of a file breaks those who use it.
Words: breaking change, compatibility, semver

```file new.duo
fn total(prices: List<Int>, tax: Int) -> Int {
    return prices.sum() + tax
}

fn main() {
    print(total([3, 5], 1))
}
```

```console
$ duoryn diff shop.duo new.duo
Changed fn total(prices: List<Int>) -> Int
     to fn total(prices: List<Int>, tax: Int) -> Int
Changed fn main() uses console, args, its body needs console, args
     to fn main(), its body needs console
```

### simulate
Run a program and count its memory.
Words: memory statistics, allocations

```console
$ duoryn simulate shop.duo 2>&1 | head -n 3
Total: 8
Payload bytes   peak 0   live 0   copied 0   shared 0
Mapped bytes    peak 4096   live 0   peak metadata 96
```

### profile
Find out which functions take the time.
Words: performance, slow, hot spot, benchmark, perf

The numbers are other ones at each run, so only the first line stands here.

```console
$ duoryn profile shop.duo 2>&1 | head -n 1
Total: 8
```

## Use packages from other folders

### add
Give a package in another folder a name for `use`.
Words: install package, dependency, import

The words behind the folder are the permissions that the package may have. Without them it can only calculate and print.

```file prices/src/lib.duo
fn withTax(price: Int) -> Int {
    return price + price * 19 / 100
}
```

```console
$ cd demo && duoryn add prices ../prices files && cat duoryn.toml
Updated duoryn.toml, duoryn lock keeps a copy of the sources
[dependencies]
prices = { path = "../prices", uses = ["files"] }
```

### tree
List all files that a program consists of.
Words: dependencies, dependency tree

```console
$ duoryn tree shop.duo
shop.duo
```

### lock
Keep a copy of the packages, so that nothing changes without your notice.
Words: lockfile, pin, freeze

```console
$ cd demo && duoryn lock && duoryn lock --check
OK   src/duoryn.lock
OK   src/duoryn.lock
```

### remove
Take a package out again.
Words: uninstall, delete dependency

```console
$ cd demo && duoryn remove prices && cat duoryn.toml
Updated duoryn.toml, duoryn lock keeps a copy of the sources
[dependencies]
```

## Look after a store

### db
Check, copy or repair a file of `dbPut`.
Words: database, backup, recover, verify, store

```file save.duo
fn main() uses database {
    dbPut("shop.db", "tea", "3")?
}
```

```console
$ duoryn run save.duo
$ duoryn db verify shop.db
no damage in shop.db, its current data take 8236 bytes
$ duoryn db backup shop.db copy.db
saved in copy.db with 8236 bytes
```

## Tools for editors and installations

### lsp
Start the language server for an editor.
Words: language server, vscode, neovim, helix

The editor starts it by itself, see [Editor and AI tools](/docs/tools/editor).

```console
$ duoryn lsp < /dev/null
```

### install
Install this version of Duoryn below a folder.
Words: setup, update, upgrade, path

```console
$ duoryn install tools
tools/current/duoryn -> 0.20.0
$ ls tools
0.20.0
current
```

### rollback
Go back to a version that is installed there.
Words: downgrade, undo update

Give a version a name of its own to keep two of them.

```console
$ duoryn install tools spare
tools/current/duoryn -> spare
$ duoryn rollback tools 0.19.0
this installation is incomplete or missing: tools/0.19.0
```

### verify
Check the sources of Duoryn itself.
Words: self test, source distribution

It belongs into the folder of the sources from GitHub.

### bootstrap
Build the compiler from its sources.
Words: self hosting, build compiler

`scripts/reproduce.py` in the sources does this and compares the result with the published compiler.
