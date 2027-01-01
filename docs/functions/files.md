---
title: Files and folders
group: Data
summary: Read, write, list, rename and delete files and folders.
from: Files
guide: Your own data files
---

A function that works with files says so in its head with the permission `files`. A `main` that also prints writes `uses files, console`.

| You want | Use |
| --- | --- |
| The text of a file | `readText("notes.txt")?` |
| Save a text | `writeFile("notes.txt", text)?` |
| Add a line at the end | `appendFile("log.txt", line + "\n")?` |
| Ask whether a file exists | `fileInfo("notes.txt").isOk()` |

A path such as `notes.txt` starts in the folder in which the program was started. Files can always fail: the file is missing, or the disk is full. That is why every call needs a `?`, which passes the error on, or a `match`.

A picture or a page that belongs to your program can stand inside of it. See [`embed`](/docs/functions/bytes#embed).

## Read a file

### readText
Read a whole file as a Text.
Words: read file, open file, load text, file to string, fopen, fread, ifstream, read lines

```duoryn
fn main() uses files, console {
    writeFile("shopping.txt", "milk\nbread\ntea\n")?
    let text = readText("shopping.txt")?
    for line in text.lines() { print("buy " + line) }
}
```

```output
buy milk
buy bread
buy tea
```

A missing file is an error. With `match` the program can go on, and with `getOr` it takes another text instead.

```duoryn
fn main() uses files, console {
    match readText("settings.txt") {
        Ok(text) { print(text) }
        Err(reason) { print(reason) }
    }
    print(readText("settings.txt").getOr("color=green"))
}
```

```output
no such file or folder: settings.txt
color=green
```

A file that is no text, such as a picture, is an error too. Use `readFile` for it. A second argument sets the largest size in bytes that you accept, which is wise for files from strangers.

```edges
uses files, console
> readText("missing.txt")
= Err("no such file or folder: missing.txt")
> writeFile("a.txt", "")?
  readText("a.txt")
# An empty file is fine.
= Ok("")
> writeFile("a.txt", "tea\r\nmilk\n")?
  readText("a.txt")
# Nothing is changed, also not the line ends of Windows.
= Ok("tea\r\nmilk\n")
> writeFile("a.txt", bytes(3, 200))?
  readText("a.txt")
= Err("invalid UTF-8 at byte 0: a.txt")
> writeFile("a.txt", "12345")?
  readText("a.txt", 5)
= Ok("12345")
> writeFile("a.txt", "12345")?
  readText("a.txt", 4)
= Err("longer than the limit of 4 bytes: a.txt")
> createDir("photos")?
  readText("photos")
= Err("expected a file, found a folder: photos")
> readText("")
= Err("invalid file name: ")
> readText("~/notes.txt")
# The sign `~` has no special meaning.
= Err("no such file or folder: ~/notes.txt")
> writeFile("a.txt", "7\n")?
  parseInt(readText("a.txt")?)
# The line end belongs to the text. Use `trim()` first.
= Err("expected an Int, found \"7\\n\"")
> writeFile("a.txt", "x")?
  readText("a.txt") + "y"
x E206  type mismatch: expected Text, got Result<Text>, a ? behind the call passes its failure on, getOr(value) replaces it and match handles it
```

### readFile
Read a whole file as Bytes, for pictures and other data.
Words: read binary, load image, read bytes, fopen, fread, open file

Bytes are the plain numbers from 0 to 255 in the file. For text, `readText` is easier.

```duoryn
fn main() uses files, console {
    writeFile("photo.bin", bytes(3, 200))?
    let data = readFile("photo.bin")?
    print(data.len)
    print(data[0])
    print(readFile("photo.bin", 2).isErr())
}
```

```output
3
200
true
```

```edges
uses files, console
> readFile("missing.bin")?.len
! no such file or folder: missing.bin
> writeFile("a.bin", "")?
  readFile("a.bin")?.len
= 0
> writeFile("a.txt", "ä")?
  readFile("a.txt")?.len
# One letter can have several bytes.
= 2
> writeFile("a.txt", "tea")?
  readFile("a.txt", 3)?.asText()
= "tea"
> writeFile("a.txt", "tea")?
  readFile("a.txt", 2)?.len
! longer than the limit of 2 bytes: a.txt
> writeFile("a.txt", "tea")?
  readFile("a.txt", 0)?.len
! longer than the limit of 0 bytes: a.txt
> createDir("photos")?
  readFile("photos")?.len
! expected a file, found a folder: photos
```

### readRange
Read only a part of a file, from a position and so many bytes.
Words: seek, fseek, partial read, offset, read chunk, header of a file, large file

This keeps the memory small for large files. Positions count from 0. At the end of the file you get fewer bytes, and behind it none.

```duoryn
fn main() uses files, console {
    writeFile("alphabet.txt", "abcdefghijklmnopqrstuvwxyz")?
    print(readRange("alphabet.txt", 2, 3)?.asText())
    print(readRange("alphabet.txt", 24, 10)?.asText())
}
```

```output
cde
yz
```

```edges
uses files, console
> writeFile("a.txt", "abcdef")?
  readRange("a.txt", 0, 1)?.asText()
= "a"
> writeFile("a.txt", "abcdef")?
  readRange("a.txt", 4, 10)?.asText()
= "ef"
> writeFile("a.txt", "abcdef")?
  readRange("a.txt", 6, 1)?.len
# Behind the end there is nothing, and that is no error.
= 0
> writeFile("a.txt", "abcdef")?
  readRange("a.txt", 100, 1)?.len
= 0
> writeFile("a.txt", "abcdef")?
  readRange("a.txt", 0, 0)?.len
= 0
> writeFile("a.txt", "abcdef")?
  readRange("a.txt", -1, 1)?.len
! expected a start from 0 and a length of 0 to 1 GiB for a.txt
> writeFile("a.txt", "abcdef")?
  readRange("a.txt", 0, -1)?.len
! expected a start from 0 and a length of 0 to 1 GiB for a.txt
> readRange("missing.txt", 0, 1)?.len
! no such file or folder: missing.txt
```

### readRangeInto
Read a part of a file again and again into the same memory.
Words: read buffer, chunks, loop over large file, reuse buffer, fread, read in blocks

The size of the buffer says how much to read. The result is shorter at the end of the file and empty behind it. Hand the result back as the next buffer only while it has its full size.

```duoryn
fn main() uses files, console {
    writeFile("data.txt", "one two three four five")?
    var buffer = bytes(10)
    var at = 0
    while buffer.len == 10 {
        buffer = readRangeInto("data.txt", at, buffer)?
        at += buffer.len
        print(buffer.asText())
    }
}
```

```output
one two th
ree four f
ive
```

```edges
uses files, console
> writeFile("a.txt", "abcdef")?
  readRangeInto("a.txt", 0, bytes(4))?.asText()
= "abcd"
> writeFile("a.txt", "abcdef")?
  readRangeInto("a.txt", 4, bytes(4))?.len
= 2
> writeFile("a.txt", "abcdef")?
  readRangeInto("a.txt", 6, bytes(4))?.len
= 0
> writeFile("a.txt", "abcdef")?
  readRangeInto("a.txt", 0, bytes(0))?.len
# An empty buffer reads nothing, so a loop with it never ends.
= 0
> writeFile("a.txt", "abcdef")?
  var buffer = bytes(4)
  let _ = readRangeInto("a.txt", 0, buffer)?
  buffer[0]
# Only the result has the new bytes.
= 0
> readRangeInto("missing.txt", 0, bytes(4))?.len
! no such file or folder: missing.txt
> writeFile("a.txt", "abcdef")?
  readRangeInto("a.txt", -1, bytes(4))?.len
! expected a start from 0 and a length of 0 to 1 GiB for a.txt
```

### fileBytes
Get the bytes of a file without loading them yet.
Words: mmap, sendfile, download, serve file, stream file, large file, lazy

The bytes stay on the disk until something reads them. This is made for servers: as the `body` of a `Response`, even a very large file goes to the client without filling the memory.

```duoryn
fn main() uses files, console {
    writeFile("video.bin", bytes(5000000, 7))?
    let video = fileBytes("video.bin")?
    print(video.len)
    print(fileBytes("video.bin", 1000, 50)?.len)
}
```

```output
5000000
50
```

```edges
uses files, console
> fileBytes("missing.bin")?.len
! no such file or folder: missing.bin
> writeFile("a.txt", "")?
  fileBytes("a.txt")?.len
= 0
> writeFile("a.txt", "abcdef")?
  fileBytes("a.txt", 2, 3)?.asText()
= "cde"
> writeFile("a.txt", "abcdef")?
  fileBytes("a.txt", 4, 10)?.len
= 2
> writeFile("a.txt", "abcdef")?
  fileBytes("a.txt", 6, 1)?.len
= 0
> writeFile("a.txt", "abcdef")?
  fileBytes("a.txt", -1, 1)?.len
! expected a start and a length from 0 for a.txt
> writeFile("a.txt", "old")?
  let data = fileBytes("a.txt")?
  writeFile("a.txt", "new")?
  data.asText()
# `writeFile` puts a new file in the place of the old one.
= "old"
> writeFile("a.txt", bytes(100000, 65))?
  let data = fileBytes("a.txt")?
  let file = openFile("a.txt", true)?
  resizeFile(file, 0)?
  data[50000]
! the file became shorter while it was read: a.txt
> writeFile("a.txt", "old")?
  let data = fileBytes("a.txt")?
  let file = openFile("a.txt", true)?
  writeAt(file, 0, "NEW")?
  data.asText()
# The bytes are still on the disk, so a change inside of the file shows.
= "NEW"
```

## Write a file

### writeFile
Save a text or bytes in a file, and replace what was there.
Words: save file, create file, write text, overwrite, fopen, fwrite, ofstream, string to file

The old contents are lost. Use `appendFile` to add something. After a crash you find either the old or the new contents, never half of them. The folder has to exist already, see `createDir`. Only you can read a new file, other users of the computer cannot.

```duoryn
fn main() uses files, console {
    writeFile("note.txt", "first")?
    writeFile("note.txt", "second")?
    print(readText("note.txt")?)
}
```

```output
second
```

A line on its own needs the `?`. Without it nobody would learn that the disk is full, so the compiler refuses the program with the error `E502`. Here the `?` ends the program, because the folder is missing:

```duoryn stops
fn main() uses files {
    writeFile("letters/ada.txt", "Dear Ada")?
}
```

```output
main.duo:2: its folder does not exist: letters/ada.txt
```

```edges
uses files, console
> writeFile("a.txt", "tea")
= Ok(true)
> writeFile("no/such/folder/a.txt", "x")
# Make the folder with `createDir` first.
= Err("its folder does not exist: no/such/folder/a.txt")
> createDir("photos")?
  writeFile("photos", "x")
= Err("expected a file, found a folder: photos")
> writeFile("", "x")
= Err("invalid file name: ")
> writeFile("a\u0000b", "x")
= Err("invalid file name: a\u0000b")
> writeFile("a.txt", "a longer text")?
  writeFile("a.txt", "x")?
  readText("a.txt")
= Ok("x")
> writeFile("a.txt", 7)
# Use `intText(7)`.
x E205  wrong arguments to writeFile: got (Text, Int), write writeFile(path: Text, data: Bytes) -> Result<Bool> uses files
> writeFile("a.txt", ["tea", "milk"])
# Join the items with `join("\n")` first.
x E205  wrong arguments to writeFile: got (Text, List<Text>), write writeFile(path: Text, data: Bytes) -> Result<Bool> uses files
> writeFile("a.txt", "x")
  readText("a.txt")
# The first line needs a `?`.
x E502  nothing looks at this Result, so a failure would go unnoticed, use match, or ? to pass it on, or let _ = to ignore it
> writeFile("ä 😀.txt", "x")?
  listDir(".")
= Ok(["ä 😀.txt","main.duo"])
```

### appendFile
Add something to the end of a file.
Words: append, log file, add line, open for append, write line, a+

A missing file is created. The line end `\n` is up to you.

```duoryn
fn main() uses files, console {
    appendFile("log.txt", "started\n")?
    appendFile("log.txt", "finished\n")?
    print(readText("log.txt")?.lines().len)
}
```

```output
2
```

```edges
uses files, console
> appendFile("log.txt", "a")?
  appendFile("log.txt", "b")?
  readText("log.txt")
# There is no line end between them. Write `"a\n"`.
= Ok("ab")
> appendFile("log.txt", "")?
  fileInfo("log.txt")?[0]
# An empty text creates the file as well.
= 0
> appendFile("no/log.txt", "a")
= Err("its folder does not exist: no/log.txt")
> createDir("logs")?
  appendFile("logs", "a")
= Err("expected a file, found a folder: logs")
> appendFile("log.txt", bytes(2, 65))?
  readText("log.txt")
= Ok("AA")
```

### createFile
Create a file, but never replace one that exists.
Words: new file, exclusive create, O_EXCL, do not overwrite, touch

```duoryn
fn main() uses files, console {
    print(createFile("invoice-1.txt", "12.50 EUR").isOk())
    print(createFile("invoice-1.txt", "99.00 EUR").isOk())
    print(readText("invoice-1.txt")?)
}
```

```output
true
false
12.50 EUR
```

```edges
uses files, console
> createFile("a.txt", "tea")
= Ok(true)
> createFile("a.txt", "tea")?
  createFile("a.txt", "milk")
= Err("it exists already: a.txt")
> createDir("a")?
  createFile("a", "tea")
= Err("it exists already: a")
> createFile("no/a.txt", "tea")
= Err("its folder does not exist: no/a.txt")
> createFile("a.txt", "")?
  readText("a.txt")
= Ok("")
> createFile("a.txt")
x E205  wrong arguments to createFile: got (Text), write createFile(path: Text, data: Bytes) -> Result<Bool> uses files
```

## Look, rename and delete

### fileInfo
Get the size of a file, the time of its last change, its owner, and whether it is a folder.
Words: file size, exists, file exists, stat, modified time, is directory, is file, owner, uid

The result is a list of four numbers: the size in bytes, the time in milliseconds since 1970, the kind, which is 0 for a file, 1 for a folder and 2 for anything else, and the number of the user who owns it. The owner is 0 on Windows and in a browser.

Everybody can make files in `/tmp` and `/dev/shm`. So a program that finds its folder there can look at the owner first, and refuse one that another user has made.

It also takes what [`fileBytes`](#fileBytes) has opened. Then the time and the content belong to the same file, even when somebody replaces it at that moment.

```duoryn
fn main() uses files, console {
    writeFile("note.txt", "hello")?
    let info = fileInfo("note.txt")?
    print("size:", info[0])
    print("is a folder: " + if info[2] == 1 { "yes" } else { "no" })
    print(fileInfo("missing.txt").isOk())
}
```

```output
size: 5
is a folder: no
false
```

```edges
uses files, console
> fileInfo("missing.txt")
= Err("no such file or folder: missing.txt")
> writeFile("a.txt", "ä")?
  fileInfo("a.txt")?[0]
# The size counts bytes, not letters.
= 2
> fileInfo(".")?[2]
= 1
> writeFile("b.txt", "tea")?
  fileInfo(fileBytes("b.txt")?)?[0]
= 3
> writeFile("b.txt", "tea")?
  createDir("own")?
  fileInfo("b.txt")?[3] == fileInfo("own")?[3]
# Both belong to the user who runs the program.
= true
> fileInfo("tea".asBytes())
# These bytes come from no file.
= Err("these bytes do not stand in a file that fileBytes has opened")
> fileInfo("/dev/null")?[2]
= 2
> writeFile("a.txt", "x")?
  fileInfo("a.txt/")
# Only a folder can have a slash at its end.
= Err("a file stands where a folder should be: a.txt/")
> writeFile("a.txt", "x")?
  fileInfo("A.txt").isOk()
# Upper and lower case count.
= false
> fileInfo("")
= Err("invalid file name: ")
```

### renameFile
Give a file or a folder another name, or move it to another folder.
Words: move file, mv, rename folder, change name

A file that already has the new name is replaced without a question. Both places have to be on the same disk partition.

```duoryn
fn main() uses files, console {
    writeFile("draft.txt", "Dear Ada")?
    createDir("sent")?
    renameFile("draft.txt", "sent/letter.txt")?
    print(readText("sent/letter.txt")?)
    print(fileInfo("draft.txt").isOk())
}
```

```output
Dear Ada
false
```

```edges
uses files, console
> renameFile("missing.txt", "b.txt")
= Err("no such file or folder: missing.txt")
> writeFile("a.txt", "new")?
  writeFile("b.txt", "old")?
  renameFile("a.txt", "b.txt")?
  readText("b.txt")
# The old file with this name is lost.
= Ok("new")
> writeFile("a.txt", "x")?
  createDir("sent")?
  renameFile("a.txt", "sent")
# Name the file as well: `sent/a.txt`.
= Err("expected a file, found a folder: a.txt to sent")
> writeFile("a.txt", "x")?
  renameFile("a.txt", "no/a.txt")
= Err("its folder does not exist: a.txt to no/a.txt")
> createDir("a/b")?
  renameFile("a", "a/b/c")
= Err("a cannot move into itself: a/b/c")
```

### deleteFile
Delete a file.
Words: remove file, rm, unlink, erase, clean up

There is no bin to get it back from. A missing file is an error. Write `let _ = deleteFile(path)` when you do not mind.

```duoryn
fn main() uses files, console {
    writeFile("old.txt", "nobody needs this")?
    deleteFile("old.txt")?
    print(fileInfo("old.txt").isOk())
    let _ = deleteFile("old.txt")
}
```

```output
false
```

```edges
uses files, console
> deleteFile("missing.txt")
= Err("no such file or folder: missing.txt")
> writeFile("a.txt", "x")?
  deleteFile("a.txt")
= Ok(true)
> createDir("photos")?
  deleteFile("photos")
# Folders need `deleteDir`.
= Err("expected a file, found a folder: photos")
> writeFile("a.txt", "x")?
  deleteFile("*.txt")
# The sign `*` has no special meaning.
= Err("no such file or folder: *.txt")
> deleteFile("")
= Err("invalid file name: ")
```

### createLink
Make a symbolic link, a name that leads to another file or folder.
Words: symlink, ln -s, soft link, alias, shortcut, os.symlink

The first value is the new name and the second one is what it says. Nobody checks whether the target is there. A target without `/` in front counts from the folder of the link. An existing file is never replaced.

```duoryn
fn main() uses files, console {
    writeFile("shop-2.txt", "version 2")?
    createLink("current.txt", "shop-2.txt")?
    print(readText("current.txt")?)
}
```

```output
version 2
```

Windows and browsers refuse this.

```edges
uses files, console
> createLink("a", "missing.txt")
= Ok(true)
> createLink("a", "missing.txt")?
  readText("a")
= Err("no such file or folder: a")
> writeFile("a", "x")?
  createLink("a", "b")
= Err("it exists already: a")
> createLink("no/a", "b")
= Err("no such file or folder: no/a")
> createLink("", "b")
= Err("invalid file name: ")
```

### linkTarget
Find out whether a name is a symbolic link, and where it leads.
Words: readlink, islink, lstat, is symlink, realpath, follow links, zip slip

The functions that read, write and list follow a link without telling you. A program that unpacks files of strangers or clears a folder should ask first, or a link leads it out of its folder. `deleteFile` takes only the link away, and its target stays.

```duoryn
fn main() uses files, console {
    writeFile("list.txt", "tea")?
    createLink("other.txt", "list.txt")?
    for name in ["list.txt", "other.txt"] {
        match linkTarget(name)? {
            Some(target) { print(name, "leads to", target) }
            None { print(name, "is no link") }
        }
    }
}
```

```output
list.txt is no link
other.txt leads to list.txt
```

On Windows the result is the whole path.

```edges
uses files, console
> linkTarget("missing.txt")
= Err("no such file or folder: missing.txt")
> createDir("photos")?
  linkTarget("photos")
= Ok(None)
> createLink("a", "missing.txt")?
  linkTarget("a")
= Ok(Some("missing.txt"))
> linkTarget("")
= Err("invalid file name: ")
```

## Folders

### listDir
Get the names of everything in a folder.
Words: ls, dir, list files, readdir, directory contents, files in folder, walk

The names come in no special order, so sort them. They are names only: put the folder in front to open such a file.

```duoryn
fn main() uses files, console {
    createDir("photos/summer")?
    writeFile("photos/cat.jpg", "a cat")?
    writeFile("photos/bird.jpg", "a bird")?
    for name in listDir("photos")?.sorted() {
        let isFolder = fileInfo("photos/" + name)?[2] == 1
        print(name + if isFolder { " (folder)" } else { "" })
    }
}
```

```output
bird.jpg
cat.jpg
summer (folder)
```

```edges
uses files, console
> createDir("empty")?
  listDir("empty")
= Ok([])
> listDir("missing")
= Err("no such file or folder: missing")
> writeFile("a.txt", "x")?
  listDir("a.txt")
= Err("a file stands where a folder should be: a.txt")
> createDir("a/b")?
  writeFile("a/b/c.txt", "x")?
  listDir("a")
# What lies in the folders below is not in the list.
= Ok(["b"])
> createDir("a")?
  writeFile("a/.hidden", "x")?
  listDir("a")
= Ok([".hidden"])
> createDir("a")?
  listDir("a/*.txt")
= Err("no such file or folder: a/*.txt")
> createDir("a")?
  for name in ["b", "B", "10", "9", "ä"] { writeFile("a/" + name, "")? }
  listDir("a")?.sorted()
# Upper case stands before lower case, and 10 before 9.
= ["10","9","B","b","ä"]
```

### createDir
Create a folder, together with the folders above it.
Words: mkdir, new folder, make directory, mkdir -p, create folder

It is no error when the folder is there already. The result is `false` then.

```duoryn
fn main() uses files, console {
    print(createDir("reports/2026/december")?)
    print(createDir("reports/2026/december")?)
    writeFile("reports/2026/december/sales.txt", "120")?
}
```

```output
true
false
```

```edges
uses files, console
> createDir("a")
= Ok(true)
> createDir("a")?
  createDir("a")
# It is there already.
= Ok(false)
> createDir("a/b/c")?
  fileInfo("a/b")?[2]
= 1
> writeFile("a", "x")?
  createDir("a")
= Err("it exists already: a")
> writeFile("a", "x")?
  createDir("a/b")
= Err("a file stands where a folder should be: a/b")
> createDir("a/")
= Ok(true)
> createDir("")
= Err("invalid file name: ")
```

### deleteDir
Delete an empty folder.
Words: rmdir, remove directory, delete folder, rm -r

A folder with something in it is an error. Delete its files first.

```duoryn
fn main() uses files, console {
    createDir("temp")?
    writeFile("temp/a.txt", "a")?
    print(deleteDir("temp").isOk())
    for name in listDir("temp")? { deleteFile("temp/" + name)? }
    print(deleteDir("temp").isOk())
}
```

```output
false
true
```

```edges
uses files, console
> createDir("a")?
  deleteDir("a")
= Ok(true)
> deleteDir("missing")
= Err("no such file or folder: missing")
> createDir("a/b")?
  deleteDir("a")
# Delete what is in it first.
= Err("the folder is not empty: a")
> writeFile("a.txt", "x")?
  deleteDir("a.txt")
= Err("a file stands where a folder should be: a.txt")
> createDir("a/b")?
  deleteDir("a/b")?
  listDir("a")
# The folder above it stays.
= Ok([])
```

### workingDirectory
Get the folder in which the program was started.
Words: current directory, cwd, pwd, getcwd, where am i, absolute path

The text ends with a slash, so you can put a name behind it to get a full path.

```duoryn
fn main() uses files, console {
    let folder = workingDirectory()
    writeFile("note.txt", "hello")?
    print(folder.endsWith("/"))
    print(readText(folder + "note.txt")?)
}
```

```output
true
hello
```

```edges
uses files, console
> workingDirectory().startsWith("/")
= true
> workingDirectory().endsWith("/")
= true
> workingDirectory() == appDirectory()
# The program lies in another folder here than the one in which it was started.
= false
> writeFile("a.txt", "x")?
  fileInfo(workingDirectory() + "a.txt")?[0]
= 1
```

### appDirectory
Get the folder in which the program itself lies.
Words: executable path, program folder, argv 0, own location, resources

Use it for files that you deliver together with the program. Somebody may start the program from any other folder, so a path such as `data.txt` would not find them.

```duoryn
fn main() uses files, console {
    let page = appDirectory() + "page.html"
    print(page.endsWith("/page.html"))
}
```

```output
true
```

```edges
uses files, console
> appDirectory().startsWith("/")
= true
> appDirectory().endsWith("/")
# Put only the name behind it, without a slash.
= true
> readText(appDirectory() + "missing.txt").isErr()
= true
```

## Share a file with other programs

When two programs read a file, change something and write it back at the same time, one of the changes gets lost. A lock prevents this: only one program at a time gets it. A lock works only between programs that all ask for it.

### lockFile, unlockFile
Wait until nobody else uses a file, and give it free again.
Words: file lock, flock, mutex, exclusive access, race condition, wait

Lock the file that you want to change, before you read it. `true` means that you want to write. With `false`, several programs can read at the same time. A program holds one lock at a time and gives it back at its end by itself.

```duoryn
fn main() uses files, console {
    writeFile("counter.txt", "41")?
    lockFile("counter.txt", true)?
    let count = parseInt(readText("counter.txt")?)? + 1
    writeFile("counter.txt", intText(count))?
    unlockFile()
    print(count)
}
```

```output
42
```

```edges
uses files, console
> lockFile("missing.txt", true)
= Ok(true)
> writeFile("a.txt", "x")?
  lockFile("a.txt", true)?
  lockFile("a.txt", true)
= Err("this process holds a lock already, so it cannot lock a.txt")
> writeFile("a.txt", "x")?
  writeFile("b.txt", "x")?
  lockFile("a.txt", true)?
  lockFile("b.txt", true)
= Err("this process holds a lock already, so it cannot lock b.txt")
> unlockFile()
  true
# Without a lock nothing happens.
= true
> writeFile("a.txt", "x")?
  lockFile("a.txt", true)?
  unlockFile()
  unlockFile()
  tryLockFile("a.txt", true)
= Ok(true)
> writeFile("a.txt", "x")?
  lockFile("a.txt", true)?
  writeFile("a.txt", "y")?
  readText("a.txt")
= Ok("y")
> lockFile("no/a.txt", true)
= Err("its folder does not exist: no/a.txt")
```

### tryLockFile
Ask for a lock without waiting.
Words: already running, single instance, file in use, flock nonblocking, only one copy

The result is `false` while another program has the lock. This is a good way to make sure that a program runs only once.

```duoryn
fn main() uses files, console {
    if !tryLockFile("app.lock", true)? {
        print("the program is running already")
        return
    }
    print("started")
}
```

```output
started
```

```edges
uses files, console
> tryLockFile("app.lock", true)
# It creates a missing file.
= Ok(true)
> tryLockFile("app.lock", false)
= Ok(true)
> tryLockFile("app.lock", true)?
  tryLockFile("app.lock", true)
= Err("this process holds a lock already, so it cannot lock app.lock")
> tryLockFile("a.lock", true)?
  tryLockFile("b.lock", true)
= Err("this process holds a lock already, so it cannot lock b.lock")
> tryLockFile("no/app.lock", true)
= Err("its folder does not exist: no/app.lock")
> tryLockFile(".", true)
= Err("expected a file, found a folder: .")
```

## Keep a file open

For most programs `readFile` and `writeFile` are enough. These functions are for large files in which you change small parts again and again, as a database does.

### openFile
Open a file and keep it open for many small reads and writes.
Words: file handle, file descriptor, fopen, open, random access, database file

The result is a number that stands for the file. Give it to the functions below. `true` as the second argument allows writing and creates a missing file.

```duoryn
fn main() uses files, console {
    let file = openFile("scores.data", true)?
    writeAt(file, 0, "Ada 12")?
    print(readAt(file, 4, 2)?.asText())
    closeFile(file)?
}
```

```output
12
```

```edges
uses files, console
> openFile("missing.data", false)
= Err("no such file or folder: missing.data")
> openFile("a.data", true)? >= 0
= true
> openFile("a.data", true)? == openFile("a.data", true)?
# Every call opens it once more, with a number of its own.
= false
> openFile("no/a.data", true)
= Err("its folder does not exist: no/a.data")
> openFile(".", true)
= Err("expected a file, found a folder: .")
> openFile("/etc/passwd", true)
= Err("permission denied: /etc/passwd")
> for _ in 0..32 { let _ = openFile("a.data", true)? }
  openFile("a.data", true)
= Err("32 files are open already, close one before a.data")
```

### closeFile
Close a file that openFile has opened.
Words: fclose, close, close handle, release file

At the end of the program this happens by itself. A program can have 32 files open, so close them when you work through many.

```duoryn
fn main() uses files, console {
    let file = openFile("scores.data", true)?
    closeFile(file)?
    print(openSize(file).isOk())
}
```

```output
false
```

```edges
uses files, console
> let file = openFile("a.data", true)?
  closeFile(file)
= Ok(true)
> let file = openFile("a.data", true)?
  closeFile(file)?
  closeFile(file)
= Err("no file is open with the number 1")
> closeFile(-1)
= Err("no file is open with the number -1")
> closeFile(99)
= Err("no file is open with the number 99")
> let file = openFile("a.data", true)?
  closeFile(file)?
  readAt(file, 0, 1)?.len
! no file is open with the number 1
```

### readAt, writeAt
Read or write a part of an open file at a position.
Words: seek, pread, pwrite, fseek, random access, update in place, offset

If each entry has the same size, its place is easy to work out. Here an entry has 8 bytes.

```duoryn
fn main() uses files, console {
    let file = openFile("names.data", true)?
    let names = ["Ada", "Bo", "Cy"]
    for i in 0..names.len { writeAt(file, 8 * i, names[i].padEnd(8, " "))? }
    writeAt(file, 8, "Bea     ")?
    print(readAt(file, 8, 8)?.asText().trim())
    print(readAt(file, 16, 8)?.asText().trim())
}
```

```output
Bea
Cy
```

```edges
uses files, console
> let file = openFile("a.data", true)?
  readAt(file, 0, 10)?.len
# A new file is empty.
= 0
> let file = openFile("a.data", true)?
  writeAt(file, 0, "abc")?
  readAt(file, 1, 10)?.asText()
= "bc"
> let file = openFile("a.data", true)?
  writeAt(file, 3, "x")?
  readAt(file, 0, 4)?[0]
# A gap in front is filled with zeros.
= 0
> let file = openFile("a.data", true)?
  writeAt(file, 0, "abc")?
  writeAt(file, 1, "XYZ")?
  readAt(file, 0, 10)?.asText()
# It writes over what is there and moves nothing on.
= "aXYZ"
> let file = openFile("a.data", true)?
  readAt(file, -1, 1)?.len
! expected a start from 0 and a length of 0 to 1 GiB
> let file = openFile("a.data", true)?
  writeAt(file, -1, "x")
= Err("expected a place from 0")
> writeFile("a.data", "abc")?
  let file = openFile("a.data", false)?
  writeAt(file, 0, "x")
# The second argument of `openFile` has to be `true`.
= Err("this file is open for reading only, number 1")
> writeAt(7, 0, "x")
= Err("no file is open with the number 7")
```

### syncFile
Wait until everything that you wrote to an open file is safe on the disk.
Words: fsync, flush, durable, power failure, save to disk

The system keeps new data in memory for a while. If the power fails before `syncFile` has returned, the data can be lost. `writeFile` and the store do this by themselves.

```duoryn
fn main() uses files, console {
    let file = openFile("orders.data", true)?
    writeAt(file, 0, "2 x tea")?
    syncFile(file)?
    print("the order is safe")
}
```

```output
the order is safe
```

```edges
uses files, console
> let file = openFile("a.data", true)?
  syncFile(file)
= Ok(true)
> let file = openFile("a.data", true)?
  syncFile(file)?
  syncFile(file)
= Ok(true)
> let file = openFile("a.data", true)?
  closeFile(file)?
  syncFile(file)
= Err("no file is open with the number 1")
> syncFile(-1)
= Err("no file is open with the number -1")
```

### openSize, resizeFile
Get the size of an open file, or change it.
Words: file length, truncate, ftruncate, shrink file, grow file, cut off

What you cut off is lost. What you add reads as zeros.

```duoryn
fn main() uses files, console {
    let file = openFile("notes.data", true)?
    writeAt(file, 0, "keep this, not that")?
    print(openSize(file)?)
    resizeFile(file, 9)?
    print(readText("notes.data")?)
}
```

```output
19
keep this
```

```edges
uses files, console
> let file = openFile("a.data", true)?
  openSize(file)
= Ok(0)
> let file = openFile("a.data", true)?
  resizeFile(file, 3)?
  readAt(file, 0, 9)?.len
= 3
> let file = openFile("a.data", true)?
  writeAt(file, 0, "abc")?
  resizeFile(file, 0)?
  openSize(file)
= Ok(0)
> let file = openFile("a.data", true)?
  resizeFile(file, -1)
= Err("expected a size from 0")
> writeFile("a.data", "abc")?
  let file = openFile("a.data", false)?
  resizeFile(file, 1)
= Err("this file is open for reading only, number 1")
> openSize(7)
= Err("no file is open with the number 7")
```

### reserveFile
Take the space for an open file on the disk before you write.
Words: fallocate, preallocate, disk full, reserve space

A later write into this part cannot fail because the disk is full. New space reads as zeros.

```duoryn
fn main() uses files, console {
    let file = openFile("log.data", true)?
    reserveFile(file, 1048576)?
    print(openSize(file)?)
}
```

```output
1048576
```

```edges
uses files, console
> let file = openFile("a.data", true)?
  reserveFile(file, 0)
= Err("expected a size from 1")
> let file = openFile("a.data", true)?
  reserveFile(file, 1)?
  openSize(file)
= Ok(1)
> let file = openFile("a.data", true)?
  writeAt(file, 0, "abcdef")?
  reserveFile(file, 3)?
  openSize(file)
# A file never gets smaller here.
= Ok(6)
> let file = openFile("a.data", true)?
  reserveFile(file, -1)
= Err("expected a size from 1")
> let file = openFile("a.data", true)?
  reserveFile(file, 9223372036854775807)
= Err("no space left on the disk: open file 1")
> writeFile("a.data", "abc")?
  let file = openFile("a.data", false)?
  reserveFile(file, 10)
= Err("this file is open for reading only, number 1")
```

## Look at the disk and the rights

### diskSpace
See how large a disk is and how much of it is free.
Words: df, free space, disk full, statvfs, capacity

The list has two numbers, the size and what this program can still use, both in bytes.

```duoryn
fn main() uses files, console {
    let space = diskSpace("/tmp")?
    print(space[0] >= space[1], space.len)
}
```

```output
true 2
```

```edges
uses files
> diskSpace("/no/such/folder")?.len
! no such file or folder: /no/such/folder
```

### setFileMode
Set who may read, change and start a file.
Words: chmod, permissions, executable, 755, 600, rights

The three usual numbers are 493 (`755`) for a program that everybody can start, 420 (`644`) for a file that only its owner changes, and 384 (`600`) for one that only its owner reads.

```duoryn
fn main() uses files, console {
    writeFile("/tmp/duoryn-key.txt", "secret")?
    print(setFileMode("/tmp/duoryn-key.txt", 384)?)
}
```

```output
true
```

```edges
uses files
> setFileMode("/no/such/file", 384)?
! no such file or folder: /no/such/file
> writeFile("/tmp/duoryn-mode.txt", "tea")?
  setFileMode("/tmp/duoryn-mode.txt", 99999)?
! expected the rights of a file from 0 to 4095, such as 493 for a program that everybody can run
```

### writeOutputTo
Send everything that this program prints to a file.
Words: log file, redirect, stdout, stderr, daemon, nohup

The programs that it starts afterwards write there too.

```duoryn
fn main() uses files, console {
    let _ = deleteFile("/tmp/duoryn-log.txt")
    print("on the screen")
    writeOutputTo("/tmp/duoryn-log.txt")?
    print("in the file")
}
```

```output
on the screen
```

```edges
uses console, files
> writeOutputTo("/no/such/folder/log.txt")?
! its folder does not exist: /no/such/folder/log.txt
```
