---
title: Other programs and parallel work
group: Programs
summary: Start other programs, read what they print, and use all processors for heavy work.
from: Other programs and parallel work
module: process
---

Your program can start other programs of the computer, such as `git`, and read their output. It can also share a long calculation between all processors.

| You want | Use |
| --- | --- |
| Only the output of a program | `outputOf("git", ["status"])?` |
| The status, input, a folder or a time limit as well | `runCommand(Command { ... })?` |
| One function for many items at the same time | `items.parallelMap(work)?` |

Starting programs needs the permission `process`. No shell takes part: each argument reaches the program exactly as you wrote it. So signs such as `*`, `|`, `>` and `$` have no special meaning.

## Start a program

### outputOf
Run a program and get what it prints.
Words: system, exec, popen, shell command, subprocess, run command, capture output, backticks

The first argument is the name of the program, the second one the list of its arguments. The line end behind the output is taken off.

```duoryn
use process

fn main() uses process, console {
    let line = outputOf("echo", ["hello", "world"])?
    print("it said: " + line)
}
```

```output
it said: hello world
```

A program tells with a number, its status, how it went. 0 means success. Any other status is an error here, with what the program wrote about it.

```duoryn
use process

fn main() uses process, console {
    match outputOf("ls", ["/no/such/folder"]) {
        Ok(text) { print(text) }
        Err(reason) { print(reason.startsWith("ls ended with status 2")) }
    }
    print(outputOf("no-such-program", []).isErr())
}
```

```output
true
true
```

Many people write the whole command as one text. That looks for a program with a space in its name. Then the reason is `cannot start ls -l: program not found`. Each word is an argument of its own: `outputOf("ls", ["-l", "/tmp"])`.

```edges
uses process, console
> outputOf("echo", ["tea"])
= Ok("tea")
> outputOf("printf", ["a\nb\n\n"])
# Only the last line end is taken off.
= Ok("a\nb\n")
> outputOf("true", [])
= Ok("")
> outputOf("false", [])
# `false` is a program that always fails.
= Err("false ended with status 1")
> outputOf("ls", ["/no/such/folder"])
= Err("ls ended with status 2: ls: cannot access '/no/such/folder': No such file or directory")
> outputOf("no-such-program", [])
= Err("cannot start no-such-program: program not found")
> outputOf("ls -l", [])
= Err("cannot start ls -l: program not found")
> outputOf("", [])
= Err("expected the name of a program")
> outputOf("echo", ["*", "$HOME", "a | b"])
# Without a shell these signs have no meaning.
= Ok("* $HOME a | b")
> outputOf("echo", ["two words", ""])
= Ok("two words ")
> outputOf("sh", ["-c", "echo $((6 * 7)) | cat"])
# Start a shell yourself when you need one, but never with a text from strangers.
= Ok("42")
> outputOf("printf", ["\\377"])
# Output that is no text needs `runCommand`.
= Err("invalid UTF-8 at byte 0")
> outputOf("cat", [])
# There is no input, so `cat` ends at once.
= Ok("")
> outputOf("cd", ["/tmp"])
# `cd` belongs to the shell. Use the field `folder` of a Command.
= Err("cannot start cd: program not found")
> outputOf("echo", "tea")
x E206  wrong arguments to outputOf: got (Text, Text), it is declared as fn outputOf(program: Text, arguments: List<Text>) -> Result<Text>
```

### runCommand
Run a program with input, a folder, a time limit and more, and get its status.
Words: subprocess, exit code, exit status, stdin, stderr, timeout, working directory, spawn, CreateProcess, execve

Only `program` is needed in a `Command`. Without other values it may run for 30 seconds and print 16 MiB. The result has `status`, `output` and `errors`, and the last two are Bytes.

```duoryn
use process

fn main() uses process, console {
    let done = runCommand(Command { program: "sort", input: "pear\napple\nplum\n" })?
    print(done.status)
    writeBytes(done.output)
}
```

```output
0
apple
pear
plum
```

A status other than 0 is no error here, because it has a meaning for many programs. So look at it. `grep`, for example, gives 1 when it finds nothing.

```duoryn
use process

fn main() uses process, console {
    let done = runCommand(Command { program: "grep", arguments: ["tea"], input: "milk\nbread\n" })?
    if done.status == 1 { print("no line has tea") }
}
```

```output
no line has tea
```

At the time limit the program is ended, and the result is an error.

```duoryn
use process

fn main() uses process, console {
    match runCommand(Command { program: "sleep", arguments: ["20"], timeoutMillis: 100 }) {
        Ok(done) { print(done.status) }
        Err(reason) { print(reason) }
    }
}
```

```output
sleep took longer than 100 ms
```

```edges
uses process, console
> runCommand(Command { program: "false" })?.status
= 1
> runCommand(Command { program: "sh", arguments: ["-c", "exit 300"] })?.status
# A status has only 8 bits, so 300 becomes 44.
= 44
> runCommand(Command { program: "sh", arguments: ["-c", "kill -9 $$"] })?.status
# 128 and the number of the signal that ended the program.
= 137
> runCommand(Command { program: "sh", arguments: ["-c", "echo oh >&2"] })?.errors.asText()
= "oh\n"
> runCommand(Command { program: "cat", input: "tea" })?.output.asText()
= "tea"
> runCommand(Command { program: "pwd", folder: "/tmp" })?.output.asText()
= "/tmp\n"
> runCommand(Command { program: "pwd", folder: "/no/such" })?.status
! cannot start pwd: cannot enter its folder
> runCommand(Command { program: "sleep", arguments: ["5"], timeoutMillis: 50 })?.status
! sleep took longer than 50 ms
> runCommand(Command { program: "true", timeoutMillis: 0 })?.status
! expected a time limit of 1 to 86400000 ms, found 0
> runCommand(Command { program: "echo", arguments: ["tea"], maxBytes: 4 })?.output.len
= 4
> runCommand(Command { program: "echo", arguments: ["tea"], maxBytes: 3 })?.output.len
# The line end is the fourth byte.
! echo wrote more than 3 bytes
> runCommand(Command { program: "true", input: "nobody reads this" })?.status
= 0
> runCommand(Command { program: "no-such-program" })?.status
! cannot start no-such-program: program not found
> runCommand(Command { program: "echo tea" })?.status
! cannot start echo tea: program not found
> runCommand(Command { program: "/etc/hostname" })?.status
! cannot start /etc/hostname: permission denied
> runCommand(Command { program: "/tmp" })?.status
! cannot start /tmp: permission denied
> runCommand("ls")
x E206  wrong arguments to runCommand: got (Text), it is declared as fn runCommand(c: Command) -> Result<CommandResult>
```

### command
Make a Command from a program and its arguments, the short way.
Words: build command, arguments, command line, args list, new command

Change the other fields afterwards when you need them.

```duoryn
use process

fn main() uses process, console {
    var c = command("sh", ["-c", "echo $GREETING from $PWD"])
    c.folder = "/tmp"
    c.variables = ["GREETING=hello"]
    print(runCommand(c)?.output.asText().trim())
}
```

```output
hello from /tmp
```

```edges
uses process, console
> command("echo", ["tea"]).program
= "echo"
> command("echo", []).timeoutMillis
= 30000
> command("echo", []).folder
# An empty text stands for the current folder.
= ""
> command("echo")
# An empty list is needed as well.
x E206  wrong arguments to command: got (Text), it is declared as fn command(program: Text, arguments: List<Text>) -> Command
> var c = command("sh", ["-c", "echo $COLOR"])
  c.variables = ["COLOR=green"]
  runCommand(c)?.output.asText()
= "green\n"
> var c = command("sh", ["-c", "echo $COLOR"])
  c.variables = ["COLOR"]
  runCommand(c)?.status
! expected NAME=value for every variable of a program
> let c = command("echo", [])
  c.folder = "/tmp"
  c.folder
x E208  c cannot change, declare it with var in line 3
```

### runProgram
Run a program with all six settings in one call. The base of the functions above.
Words: low level, exec, spawn, fork, waitpid

Use `runCommand`, whose fields have names. The arguments here are the program with its arguments, variables, the folder, the input, the time limit in milliseconds and the largest output in bytes. The result is a list with the status as a text, the output and the errors.

```duoryn
fn main() uses process, console {
    let parts = runProgram(["echo", "hello"], [], "", "", 5000, 1000)?
    print("status " + parts[0].asText())
    print(parts[1].asText().trim())
}
```

```output
status 0
hello
```

```edges
uses process, console
> runProgram(["true"], [], "", "", 5000, 1000)?.len
= 3
> runProgram(["false"], [], "", "", 5000, 1000)?[0].asText()
= "1"
> runProgram([], [], "", "", 5000, 1000)?.len
! expected the name of a program
> runProgram(["true"], [], "", "", 0, 1000)?.len
! expected a time limit of 1 to 86400000 ms, found 0
> runProgram(["true"], [], "", "", 5000, -1)?.len
! expected an output limit of 0 to 1073741824 bytes, found -1
> runProgram(["echo", "tea"], [], "", "", 5000, 0)?.len
! echo wrote more than 0 bytes
> runProgram(["true"], ["COLOR"], "", "", 5000, 1000)?.len
! expected NAME=value for every variable of a program
> runProgram(["echo", "a\u0000b"], [], "", "", 5000, 1000)?[1].len
! zero byte in an argument or folder of a program
```

## Use all processors

### parallelMap
Run a function for every item of a list on all processors at the same time.
Words: threads, thread pool, async, concurrent, multicore, parallel for, rayon, openmp, speed up, pthread

The results stand in the order of the items. The function has one parameter, uses no permission, and may give a value of any type. It works on a copy of the data and changes nothing outside of itself, so there is nothing to lock.

```duoryn
fn countPrimes(limit: Int) -> Int {
    var count = 0
    for n in 2..limit {
        var prime = true
        for d in 2..n {
            if d * d > n { break }
            if n % d == 0 {
                prime = false
                break
            }
        }
        if prime { count += 1 }
    }
    return count
}

fn main() {
    let counts = [1000, 10000, 100000].parallelMap(countPrimes)?
    print(counts.map(intText).join(", "))
}
```

```output
168, 1229, 9592
```

This helps when all items together need at least some milliseconds of work. For less, `map` is faster, because starting the processes takes time as well.

A record is as good a result as a number, so one function can work out several things together. Every result is copied back, so give back a sum and not all of its parts.

```duoryn
record Letters { word: Text, vowels: Int, others: Int }

fn count(word: Text) -> Letters {
    var vowels = 0
    for letter in word.chars() { if "aeiou".contains(letter) { vowels += 1 } }
    return Letters { word: word, vowels: vowels, others: word.chars().len - vowels }
}

fn main() {
    for l in ["teapot", "sky"].parallelMap(count)? { print(l.word, l.vowels, l.others) }
}
```

```output
teapot 3 3
sky 0 3
```

If the function fails for one item, the result is an error that names the item, counted from 0. The same happens when everything together takes more than 30 seconds. A second argument allows another number of milliseconds.

```duoryn
fn share(people: Int) -> Int { return 100 / people }

fn main() {
    match [4, 0, 5].parallelMap(share, 60000) {
        Ok(parts) { print(parts.len) }
        Err(reason) { print(reason) }
    }
}
```

```output
item 1 of parallelMap failed: main.duo:1: division by zero
```

```edges
uses console
fn double(n: Int) -> Int { return 2 * n }
fn name(n: Int) -> Text { return "item " + intText(n) }
fn check(n: Int) -> Result<Int> { return if n > 1 { Err("too large") } else { Ok(n) } }
fn quiet(n: Int) { }
fn slow(n: Int) -> Int {
    var sum = n
    for i in 0..9000000000000000 { sum = wrapAdd(sum, i) }
    return sum
}
let none: List<Int> = []
> none.parallelMap(double)
= Ok([])
> [5].parallelMap(double)
= Ok([10])
> [3, 1, 2].parallelMap(name)
= Ok(["item 3","item 1","item 2"])
> [1, 2].parallelMap(n => 2 * n)
# Give it the name of a function.
x E206  parallelMap needs the name of a function here, because another process calls it
> [1, 2].parallelMap(check)?.map(r => r.isOk())
# When each item may fail alone, let the function give a Result.
= [true,false]
> [1, 2].parallelMap(quiet)
# A function without a result does not fit.
x E206  parallelMap needs a function from Int with a result, got fn quiet(n: Int)
> [1, 9223372036854775807].parallelMap(double)
# One failure is enough, and the other results are lost.
= Err("item 1 of parallelMap failed: main.duo:2: integer overflow, the result needs more than 64 bits")
> [1].parallelMap(slow, 50)
= Err("parallelMap timed out after 50 ms")
> [1].parallelMap(double, 0)
= Err("expected a time limit of 1 to 86400000 ms, found 0")
> [1].parallelMap(double, -1)
= Err("expected a time limit of 1 to 86400000 ms, found -1")
> ["a"].parallelMap(double)
x E206  parallelMap needs a function from Text with a result, got fn double(n: Int) -> Int
> [1, 2].parallelMap(double)
  double(2)
x E502  nothing looks at this Result, so a failure would go unnoticed, use match, or ? to pass it on, or let _ = to ignore it
> let numbers = [1, 2]
  let _ = numbers.parallelMap(double)?
  numbers
= [1,2]
> [1, 2].parallelMap(double)?[2]
! list index 2 outside range, the list has 2 items
```
