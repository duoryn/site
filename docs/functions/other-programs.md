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

## Use all processors

### parallelMap
Run a function for every item of a list on all processors at the same time.
Words: threads, thread pool, async, concurrent, multicore, parallel for, rayon, openmp, speed up, pthread

The results stand in the order of the items. The function has one parameter, uses no permission, and gives an Int, a Bool, a Float, a Text or Bytes. It works on a copy of the data and changes nothing outside of itself, so there is nothing to lock.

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

For a record as the result, let the function return `toJson(value)` and read it with `fromJson`.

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
