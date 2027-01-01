---
title: Programs for Windows
group: Tools
summary: Build an .exe for Windows on your Linux computer, and know what works there and what does not.
guide: Programs for Windows
---

The compiler on Linux also makes programs for Windows. You need no Windows, no Visual Studio and no other tools for it. The result is one file that runs without an installation.

```file hello.duo
fn main() uses args, console, env, files {
    let name = if argCount() > 0 { arg(0) } else { "you" }
    print("Hello", name)
    writeFile(settings(), name)?
}

fn settings() -> Text uses env {
    if systemName() == "windows" { return environment("APPDATA").getOr(".") + "/hello.txt" }
    return environment("HOME").getOr(".") + "/.hello"
}

test "the settings have a name" uses env { assert(settings().contains("hello")) }
```

```console
$ duoryn build hello.duo --target windows
build/hello.exe
$ ls build
hello.exe
```

Copy `hello.exe` to a computer with Windows and start it there, in a terminal with `hello.exe Ada`. It needs a Windows with 64 bits. For every change of Duoryn, 21 programs, a window with clicks and typing, and an installation run on Windows Server 2025 and on Windows 11 for ARM64, which runs programs for x86-64 too. Other versions have not been tried.

## What works

- Everything that only computes: texts, lists, maps, records, JSON, exact numbers and all modules for them
- Printing, reading what the user types, arguments and the environment
- Files and folders, the clock and random values
- `fetch` and other clients, TCP connections with `connect` and `listen`, and UDP
- `together` and `togetherMap`, to wait for several things at once
- Windows with the modules [ui](/docs/libraries/ui) and [window](/docs/libraries/window), from the same source as on Linux, also with full screen, files that the user drops, notices and a picture in the bar of the screen

## What does not work

- Servers with `serveHttp`, and so all modules that need them
- The built-in store: `dbPut`, `dbGet` and the others
- `parallelMap`. A program uses one processor there.
- Other programs, such as `runProgram` of the module `process`

The compiler tells you. It refuses a program that needs one of these with the message E308, so nothing fails only when it runs.

```file store.duo
fn main() uses database {
    dbPut("shop.db", "tea", "3")?
}
```

```console
$ duoryn build store.duo --target windows
store.duo:2:5  E308  dbPut does not work on Windows yet
```

A server belongs on Linux. On a computer with Windows you can run the program for Linux in WSL.

## What is different

**Paths.** You may write `/` or `\` in a path, and `/` works on both systems. In a text of Duoryn a single `\` is written `\\`.

**Places for files.** Settings belong into another folder than on Linux. Ask `systemName()`, which gives `"windows"` or `"linux"`, as the program above does.

**Rights.** Files have no rights, owner or group of Linux. Programs on Windows cannot create symbolic links with `createLink`.

**Windows and the console.** A program with a window opens no console. What it prints goes nowhere, unless somebody sends it into a file. When such a program fails, its message stands in a small window.

**Fingers.** On a touch screen the fingers work like a mouse. Lists do not follow them.

**Notices.** A notice from `noticeOutside` has no buttons. A click on it works.

**Screen readers.** They find the window and its title, but not the controls in it.

**Chinese, Japanese and Korean.** The unfinished text stands in a window of the system at the cursor, and the finished one in the field.

**Linux only.** The module `dbus`, `windowPlace` of `window`, and `filesOver`, which is always `false` on Windows.

For the registry, shortcuts and other things that only Windows has, there are [operations of their own](/docs/functions/windows-system).

## Test it there

Some mistakes show only on the real system, such as a path that does not exist. Write your tests as a program, take it to Windows and start it. It runs all tests and tells what has failed.

```console
$ duoryn test hello.duo --target windows -o tests.exe
tests.exe
```

## Give it to others

A ZIP or a setup looks more serious than a single file. Both have an icon and a version, and a setup makes an entry in the start menu.

```text
$ duoryn package hello.duo --setup
```

[Files that install your program](/docs/tools/install-files) has the details. The files have no signature, so Windows warns the user before the first start.
