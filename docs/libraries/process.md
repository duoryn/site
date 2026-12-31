---
title: Other programs
group: Background work
summary: Start another program, give it input and read what it prints.
module: process
from: Other programs and parallel work
hidden: startProgram, programEnded, endStarted, talkProgram, replaceProgram, confineProgram
guide: Other programs
---

Your program can start other programs of the computer, such as `git`, and read their output.

| You want | Use |
| --- | --- |
| Only the output of a program | `outputOf("git", ["status"])?` |
| The status, input, a folder or a time limit as well | `runCommand(Command { ... })?` |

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

Only `program` is needed in a `Command`. A program gets the variables of yours, and with `onlyVariables: true` only those that you name. Without other values it may run for 30 seconds and print 16 MiB. The result has `status`, `output` and `errors`, and the last two are Bytes.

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

## Start a program beside yours

### startCommand, statusOf, stopCommand
Start a program, go on with other work, and look later how it ended.
Words: background, spawn, child process, daemon, kill, terminate, wait, exit status

`startCommand` gives the number of the new program. `statusOf` gives `None` while it runs and its status once at the end. `stopCommand` asks it to end, and after so many milliseconds it ends it by force. With `outlives: true` in the `Command` it goes on when your program ends.

```duoryn
use process

fn main() uses process, clock, console {
    let id = startCommand(Command { program: "sleep", arguments: ["60"] })?
    print(statusOf(id)?.isNone())
    // 143 is 128 and the number of the signal that asked it to end.
    print(stopCommand(id, 1000)?)
}
```

```output
true
143
```

```edges
use process
uses process, clock, console
> let id = startCommand(Command { program: "sh", arguments: ["-c", "exit 3"] })?
  sleepMillis(300)
  statusOf(id)?
= Some(3)
> let id = startCommand(Command { program: "true" })?
  sleepMillis(300)
  let _ = statusOf(id)?
  statusOf(id).isErr()
# The status is told only once.
= true
> startCommand(Command { program: "no-such-program" })?
! cannot start no-such-program: program not found
> statusOf(1)?
! program 1 does not belong to this process or has told its status already
```

### startTalk
Talk with a program while it runs: write to its input and read its output.
Words: pipe, interactive, stdin, stdout, coprocess, language server, repl

```duoryn
use process

fn main() uses process, connect, clock, console {
    let talk = startTalk(Command { program: "cat" })?
    sendData(talk.connection, "tea\n".asBytes(), 1000)?
    writeBytes(receiveData(talk.connection, 100, 1000)?)
    closeConnection(talk.connection)
    print(stopCommand(talk.program, 1000)? >= 0)
}
```

```output
tea
true
```

Errors of the program come with its output. An empty answer means that it has closed its output. `waitConnections` waits for many programs at once.

```edges
use process
uses process, connect, clock, console
> startTalk(Command { program: "no-such-program" })?.program
! cannot start no-such-program: program not found
```

### becomeProgram
Put another program in the place of this one.
Words: exec, execve, replace process, launcher, wrapper

It keeps the number, the input, the output and the walls of `confine`. The call only comes back with an error.

```duoryn
use process

fn main() uses process, console {
    print("first")
    let _ = becomeProgram(Command { program: "echo", arguments: ["second"] })?
}
```

```output
first
second
```

```edges
use process
uses process
> becomeProgram(Command { program: "no-such-program" })?
! cannot start no-such-program: program not found
```

## Lock a program in

### confine
Limit this program, and all that it starts, to a few files and ports for ever.
Words: sandbox, landlock, seccomp, jail, isolation, untrusted code, plugins

A `Room` names what is left: `reads` are files and folders to read, `programs` also to start programs from, `writes` also to change. `listens` and `connects` are TCP ports. `memory` is the most that each process can have. It needs Linux 6.12 or newer and no special user.

Some things stay possible inside, so for a program that you do not trust at all, also use a user of its own for it:

- UDP, sockets with a file name, and listening at a port that the system chooses
- finding out whether a file outside exists, its size and its times
- changing the rights, times and attributes of files that belong to the same user, but not what is in them, unless `keepsRights` is `true`
- giving other programs of the same user a lower priority

With `keepsRights: true` nobody inside can change the rights, owner, times or attributes of a file by its path, inside and outside. `chmod`, `install`, `cp -a` and whole folders that `tar` unpacks or Node.js copies then give an error, and copying a file works. A program can still change them for a file that it has opened, so also for one that it may only read.

Shared memory of System V, Multipath TCP and programs with 32 bits do not work inside. A few databases, such as PostgreSQL, may need the first one.

```duoryn
use process

fn main() uses process, files, console {
    writeFile("/tmp/duoryn-secret.txt", "a secret")?
    confine(Room { programs: ["/usr", "/lib", "/lib64", "/bin"] })?
    print(runCommand(Command { program: "echo", arguments: ["hello"] })?.status)
    print(readFile("/tmp/duoryn-secret.txt").isErr())
}
```

```output
0
true
```

Files and connections that are open already stay open. UDP and sockets with a file name are not limited.

```edges
use process
uses process, files, connect, clock, random
> confine(Room { connects: [70000] })?
! expected a port from 0 to 65535, found 70000
> confine(Room { reads: ["/no/such/folder"] })?
! no such file or folder: /no/such/folder
> confine(Room {})?
  readFile("/etc/hostname").isErr()
= true
> writeFile("mine.txt", "x")?
  confine(Room { programs: ["/usr", "/lib", "/lib64", "/bin"], writes: ["."], keepsRights: true })?
  runCommand(Command { program: "chmod", arguments: ["600", "mine.txt"] })?.status
# The file can be written, but its rights stay as they are.
= 1
```

### endConfined
End everything that a confined program has started, also what hides in the background.
Words: kill all, cleanup, process group, orphans, daemons

```duoryn
use process

fn main() uses process, console {
    confine(Room { programs: ["/usr", "/lib", "/lib64", "/bin"] })?
    let _ = startCommand(Command { program: "sleep", arguments: ["60"] })?
    print(endConfined()?)
}
```

```output
true
```

```edges
uses process
> endConfined()?
# Without walls it does not know what belongs to it.
! only a program that has confined itself can end all that runs inside
```

## Share the processors

### processors, useProcessors
See which processors this program may use, and limit it to some of them.
Words: cpu count, cores, nproc, affinity, taskset, pin

```duoryn
fn main() uses process, console {
    let all = processors()
    print(all.len > 0)
    useProcessors([all[0]])?
    print(processors().len)
}
```

```output
true
1
```

All that the program starts afterwards keeps to them too.

```edges
uses process
> useProcessors([])?
! this program can use none of these processors
> useProcessors([-1])?
! expected the number of a processor from 0 to 32767
> useProcessors([100000])?
! expected the number of a processor from 0 to 32767
```
