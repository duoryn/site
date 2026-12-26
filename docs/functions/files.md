---
title: Files and folders
group: Programs
summary: Read, write, list, rename and delete files and folders.
from: Files
---

A function that works with files says so in its head with the permission `files`. A `main` that also prints writes `uses files, console`.

| You want | Use |
| --- | --- |
| The text of a file | `readText("notes.txt")?` |
| Save a text | `writeFile("notes.txt", text)?` |
| Add a line at the end | `appendFile("log.txt", line + "\n")?` |
| Ask whether a file exists | `fileInfo("notes.txt").isOk()` |

A path such as `notes.txt` starts in the folder in which the program was started. Files can always fail: the file is missing, or the disk is full. That is why every call needs a `?`, which passes the error on, or a `match`.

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

## Look, rename and delete

### fileInfo
Get the size of a file, the time of its last change, and whether it is a folder.
Words: file size, exists, file exists, stat, modified time, is directory, is file

The result is a list of three numbers: the size in bytes, the time in milliseconds since 1970, and the kind, which is 0 for a file, 1 for a folder and 2 for anything else.

```duoryn
fn main() uses files, console {
    writeFile("note.txt", "hello")?
    let info = fileInfo("note.txt")?
    print("size: " + intText(info[0]))
    print("is a folder: " + if info[2] == 1 { "yes" } else { "no" })
    print(fileInfo("missing.txt").isOk())
}
```

```output
size: 5
is a folder: no
false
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
