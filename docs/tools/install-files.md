---
title: Files that install your program
group: Tools
summary: Make a .deb, an .rpm, a .tar.gz, a ZIP or a setup for Windows, with an entry in the menu and an icon.
guide: A file that installs your program
---

`duoryn build` makes one file, and for yourself that is enough. Other people expect something that they can install: with an entry in the menu, an icon and a way to remove it again. `duoryn package` makes such a file. It needs no other tools, and one computer with Linux makes all of them.

| Your users have | Command | What they get |
| --- | --- | --- |
| Debian, Ubuntu, Mint | `duoryn package --deb` | A `.deb` file |
| Fedora, openSUSE | `duoryn package --rpm` | An `.rpm` file |
| Another Linux | `duoryn package --tar` | A `.tar.gz` with an `install.sh` |
| Windows, nothing to install | `duoryn package --zip` | A ZIP with the `.exe` and its files |
| Windows | `duoryn package --setup` | One `.exe` that installs the program |

Each call makes one kind. This is for people who use your program. To give a library to people who write programs, use `duoryn pack`.

## A first package

This small program has a file with words beside it.

```file notes/src/main.duo
fn main() uses console, env, files {
    let words = readText(appDirectory() + "/words.txt")?.lines()
    print("My Notes knows", words.len, "words")
}
```

```file notes/data/words.txt
tea
cup
```

`duoryn.toml` beside the folder `src` says what stands in the package.

```file notes/duoryn.toml
[package]
name = "my-notes"
version = "1.2.0"
title = "My Notes"
summary = "Notes as files of your own"
maintainer = "Ada Example <ada@example.org>"
license = "MIT"
terminal = true

[files]
"data/words.txt" = "words.txt"
```

```console
$ duoryn package notes --deb
build/my-notes_1.2.0_amd64.deb with My Notes 1.2.0
$ duoryn package notes --rpm
build/my-notes-1.2.0-1.x86_64.rpm with My Notes 1.2.0
$ duoryn package notes --tar
build/my-notes-1.2.0-linux-x86_64.tar.gz with My Notes 1.2.0
$ duoryn package notes --zip
build/my-notes-1.2.0-windows-x86_64.zip with My Notes 1.2.0
$ duoryn package notes --setup
build/my-notes-1.2.0-setup.exe with My Notes 1.2.0
```

Here is how somebody installs the `.tar.gz`. Without `--prefix` it goes into the folder `.local` of the user, and with `sudo` to all users of the computer.

```console
$ tar -xf build/my-notes-1.2.0-linux-x86_64.tar.gz
$ ./my-notes-1.2.0/install.sh --prefix try > /dev/null
$ try/bin/my-notes
My Notes knows 2 words
$ try/lib/my-notes/uninstall.sh
Removed my-notes 1.2.0
```

And these are the commands for the others:

```text
$ sudo apt install ./my-notes_1.2.0_amd64.deb
$ sudo dnf install ./my-notes-1.2.0-1.x86_64.rpm
```

The setup for Windows installs the program for the user who starts it. It appears in the start menu and in the list of programs, where Windows also removes it. With `--quiet` behind it, it opens no window and ends with status 1 when something fails.

The same sources always give the same bytes. `--target arm64` makes the files for Linux on ARM64, and `-o PATH` gives the file another name.

## The program and its name

Everything in `[package]` is optional, with one exception: a `.deb` needs a `maintainer`.

| Line | What it means | Without it |
| --- | --- | --- |
| `name` | The name of the command and of the package | The name of the file or the folder |
| `version` | A version such as `1.2.0` or `1.2.0-beta.1` | `0.1.0` |
| `title` | The name that people read | The name with a large first letter |
| `summary` | One line that says what it does | The title |
| `maintainer` | Who makes it, as `"Name <mail>"` | No `.deb` |
| `icon` | A square PNG, or an SVG for Linux, or both as `["icon.svg", "icon.png"]` | The usual picture of the system |
| `categories` | Where it stands in the menu of Linux, such as `["Office"]` | |
| `terminal` | `true` for a program that needs a terminal | It opens without one |
| `license` | A name such as `"MIT"`, or a file | The file `LICENSE` beside `duoryn.toml` |
| `homepage` | The address of its website | |
| `depends` | Packages of Debian that it needs, such as `["git", "ffmpeg (>= 6)"]` | |
| `requires` | The same for systems with `.rpm` files, such as `["git", "ffmpeg >= 6"]` | |

A program gets an entry in the menu when it uses the module `window` or `ui`, or when it has a `title`. Give its window the same title as the package. Then the desktop knows that the two belong together.

The icons for Windows are made from the PNG.

## Files beside the program

`[files]` takes a file or a whole folder and its new place:

```text
[files]
"data/words.txt" = "words.txt"
"help" = "help"
"my-notes.1" = "/usr/share/man/man1/my-notes.1"
```

A place without `/` in front stands beside the program, on every system. The program finds it with `appDirectory() + "/words.txt"`. A `.deb` or `.rpm` also takes places of the system, such as the one for the manual in the last line. What goes to `/etc` keeps the changes of the user when a new version comes.

Files of the user do not belong there, because the program may not write beside itself after an installation for all. Save them in the folder of the user.

## Files and links that it opens

With `[opens]` a double click on a file starts your program:

```text
[opens]
".note" = ["Note", "text/x-note"]
".txt" = "text/plain"
links = ["my-notes"]
```

- A kind of file of your own has an ending, a name and a type. One that every system knows, such as `.txt`, needs only the type.
- `links` stands for addresses such as `my-notes://today`, in a mail or on a page.
- The program starts with the path or the link as its first argument, `arg(0)`.
- On Windows a program that has opened such files so far stays the usual one. A ZIP tells the system none of this.

When the program runs already, [firstStart](/docs/libraries/window) hands the file over to the window that is open.

**Everybody can write a link.** It comes from a page or a message of a stranger. Look at it like at any other input, and never do something that cannot be undone because a link says so. On Windows a link with a quotation mark can even become several arguments.

## What it does not do

- The files have no signature. Windows warns about such a program before the first start. Debian and Fedora install the file when the user asks for it, but only trust a signed source of packages by themselves.
- There is no updater. A new version is a new file, which replaces the old one.
- There are no packages for macOS.
