---
title: Shared memory and compiler tools
group: Programs
summary: Numbers and bytes that several processes share, and tools for programs that write programs.
from: Tools for compilers
hidden: testImage, launchBuild
---

Most programs never need this page. For values use variables, for data that has to last use files or the store, and for heavy calculations use `parallelMap`.

These functions are for compilers, databases and servers whose processes have to share data without files. A process is a running program with its own memory. A Duoryn server consists of several, called workers. Changes to a variable in one of them stay there, so they need a common place for data that all of them see.

| You want | Use |
| --- | --- |
| Some counters for all workers | `shareWork`, then `workAdd` |
| A large common area of bytes | `shareMemory`, then `setSharedBytes` and `sharedBytes` |

The examples use `forkWait` to start a second process. It is described at the end.

## Cells: a large table of numbers

Every program has 8,388,608 cells, each with an Int that starts as 0. They need the permission `workspace`. Without `shareWork` they belong to one process alone.

### workGet, workSet
Read or write one of the cells.
Words: global variable, array, global state, table, arena

A cell is the closest thing to a changing global variable. A wrong number of a cell stops the program.

```duoryn
fn main() uses workspace, console {
    workSet(3, 42)
    print(workGet(3))
    print(workGet(4))
}
```

```output
42
0
```

### shareWork
Make a range of cells common to this process and all that it starts later.
Words: shared memory, shm, mmap, global counter, workers, share state between processes

The arguments are the first cell and how many. Both are multiples of 512. Call it once at the start, in a server before `serveHttp`.

```duoryn
fn main() uses workspace, executable, console {
    shareWork(0, 512)
    if forkWait() == 0 {
        workSet(0, 5)
        workSet(600, 5)
        return
    }
    print(workGet(0))
    print(workGet(600))
}
```

```output
5
0
```

The second process wrote to both cells, but only cell 0 is common.

### workAdd
Add to a cell so that no change of another process gets lost.
Words: atomic add, fetch_add, counter, atomic increment, visitors, statistics

The result is the new number. With `workSet(0, workGet(0) + 1)`, two processes could read the same old number, and one step would be missing.

```duoryn
fn main() uses workspace, console {
    print(workAdd(0, 1))
    print(workAdd(0, 1))
    print(workAdd(0, -2))
}
```

```output
1
2
0
```

### workSwap
Store a number only when the cell still has the number that you expect.
Words: compare and swap, compare_exchange, cas, atomic, claim, lock free

The arguments are the cell, the expected number and the new one. `false` means that somebody else was faster and nothing has changed.

```duoryn
fn main() uses workspace, console {
    print(workSwap(0, 0, 7))
    print(workSwap(0, 0, 8))
    print(workGet(0))
}
```

```output
true
false
7
```

### workWait, workWake
Sleep until another process changes a cell, and wake those who sleep.
Words: futex, condition variable, notify, signal, event, wait for change

`workWait(0, 5, 1000)` means: as long as cell 0 is 5, sleep, but at most 1000 milliseconds. It gives `false` when the time is over. Who changes the cell calls `workWake` afterwards.

```duoryn
fn main() uses workspace, executable, console {
    shareWork(0, 512)
    if forkWait() == 0 {
        workSet(0, 1)
        workWake(0)
        return
    }
    print(workWait(0, 0, 1000))
    print(workWait(0, 1, 20))
}
```

```output
true
false
```

### workBytes, workStore
Copy bytes into cells or out of them, eight for each cell.
Words: memcpy, pack bytes, bytes to int, buffer

```duoryn
fn main() uses workspace, console {
    workStore(100, "a short note")
    print(workBytes(100, 12).asText())
    print(workGet(102))
}
```

```output
a short note
0
```

A text of 12 bytes takes two cells, 100 and 101. Cell 102 is still 0.

## Shared bytes

`shareMemory` makes one large area of bytes for this process and all that it starts later. Places in it count from 0 in bytes, not in numbers. A place outside of the area stops the program.

### shareMemory
Make the common area, once for each program.
Words: shm_open, mmap, shared memory, allocate, large buffer, cache for workers

The size is in bytes and can be up to 1 TiB. The area starts with zeros and needs real memory only where something is written.

```duoryn
fn main() uses workspace, console {
    shareMemory(1048576)?
    setSharedInt(0, 99)
    print(sharedInt(0))
    print(shareMemory(4096).isErr())
}
```

```output
99
true
```

### sharedInt, setSharedInt
Read or write an Int of 8 bytes at any place of the shared area.
Words: read int64, load, store, atomic load, peek, poke

An Int takes 8 bytes, so the next one stands 8 places further.

```duoryn
fn main() uses workspace, console {
    shareMemory(4096)?
    for i in 0..5 { setSharedInt(8 * i, 100 + i) }
    print(sharedInt(16))
}
```

```output
102
```

### sharedNumber, setSharedNumber
Read or write a small number that takes only 1 to 7 bytes.
Words: uint8, uint16, uint32, byte, little endian, compact, u32

The second argument is the number of bytes. The numbers have no sign, and one that does not fit stops the program. The lowest byte stands first.

```duoryn
fn main() uses workspace, console {
    shareMemory(4096)?
    setSharedNumber(0, 2, 513)
    print(sharedNumber(0, 2))
    print(sharedNumber(0, 1))
    print(sharedNumber(1, 1))
}
```

```output
513
1
2
```

### sharedBytes, setSharedBytes
Copy bytes or a text into the shared area or out of it.
Words: memcpy, write buffer, read buffer, store text, share string

Remember the length, because the area does not know where your text ends.

```duoryn
fn main() uses workspace, executable, console {
    shareMemory(4096)?
    if forkWait() == 0 {
        let note = "written by the second process"
        setSharedInt(0, note.len)
        setSharedBytes(8, note)
        return
    }
    print(sharedBytes(8, sharedInt(0)).asText())
}
```

```output
written by the second process
```

### compareShared
Compare bytes of the shared area with other bytes, without a copy.
Words: memcmp, compare keys, binary search, sort order, index

The result is -1 when the shared bytes sort first, 0 when both are the same, and 1 otherwise.

```duoryn
fn main() uses workspace, console {
    shareMemory(4096)?
    setSharedBytes(0, "berlin")
    print(compareShared(0, 6, "berlin"))
    print(compareShared(0, 6, "rome"))
    print(compareShared(0, 6, "amsterdam"))
}
```

```output
0
-1
1
```

### moveShared
Copy bytes from one place of the shared area to another.
Words: memmove, memcpy, shift, insert, overlap

The arguments are the old place, the new place and the number of bytes. Both parts may overlap.

```duoryn
fn main() uses workspace, console {
    shareMemory(4096)?
    setSharedBytes(0, "teacake")
    moveShared(0, 4, 7)
    setSharedBytes(0, "hot ")
    print(sharedBytes(0, 11).asText())
}
```

```output
hot teacake
```

### clearShared
Set a part of the shared area to zeros.
Words: memset, zero, bzero, wipe, reset

```duoryn
fn main() uses workspace, console {
    shareMemory(4096)?
    setSharedInt(0, 5)
    setSharedInt(8, 6)
    clearShared(8, 8)
    print(sharedInt(0))
    print(sharedInt(8))
}
```

```output
5
0
```

### dropShared
Set whole pages to zeros and give their memory back to the system.
Words: madvise, free memory, release pages, dontneed

A page has 4096 bytes. Both arguments are multiples of that. Use `clearShared` for smaller parts.

```duoryn
fn main() uses workspace, console {
    shareMemory(8192)?
    setSharedInt(0, 5)
    setSharedInt(4096, 6)
    dropShared(4096, 4096)
    print(sharedInt(0))
    print(sharedInt(4096))
}
```

```output
5
0
```

### sharedCrc32c
Work out a checksum of a part of the shared area.
Words: crc, checksum, integrity, damaged page, castagnoli

It is the same number that `crc32c` gives for these bytes. Use it to find out whether a page of a file has been damaged. For several parts, give the checksum of the parts before as the third argument.

```duoryn
fn main() uses workspace, console {
    shareMemory(4096)?
    setSharedBytes(0, "hello world")
    print(sharedCrc32c(0, 11) == crc32c("hello world"))
    print(sharedCrc32c(5, 6, sharedCrc32c(0, 5)) == sharedCrc32c(0, 11))
}
```

```output
true
true
```

### readShared, writeShared
Read from an open file into the shared area, or write from it into the file.
Words: pread, pwrite, load page, page cache, buffer pool, database page

The arguments are the file from `openFile`, the place in the file, the place in the shared area and the number of bytes. `readShared` tells how many bytes the file had.

```duoryn
fn main() uses workspace, files, console {
    shareMemory(8192)?
    let file = openFile("pages.data", true)?
    setSharedBytes(0, "first page")
    writeShared(file, 0, 0, 10)?
    print(readShared(file, 0, 4096, 100)?)
    print(sharedBytes(4096, 10).asText())
}
```

```output
10
first page
```

### sealMemory
Take the right to write to a part of the shared area away from this process.
Words: mprotect, read only, protect, immutable, safety

Nothing gives this right back, also not for the processes that are started later. So a mistake in a worker cannot damage data that it should only read. Both arguments are multiples of 4096.

```duoryn stops
fn main() uses workspace, console {
    shareMemory(8192)?
    setSharedInt(0, 5)
    sealMemory(0, 4096)
    print(sharedInt(0))
    setSharedInt(0, 6)
}
```

```output
5
main.duo:6: this process can only read the shared memory at 0
```

### largePages
Make reads at random places of a large area faster.
Words: huge pages, hugetlb, tlb, 2 mib, madvise, performance

Call it once after you have filled the area. It changes no data. The result is `false` when the system cannot do it, and the program works then as before.

```duoryn
fn main() uses workspace, console {
    shareMemory(8388608)?
    setSharedInt(5000000, 77)
    let faster = largePages(0, 8388608)
    if !faster { eprint("no large pages here") }
    print(sharedInt(5000000))
}
```

```output
77
```

## Tools for compilers and installers

These need the permission `executable`. A program with it can do whatever its user may do, so give it only to code that you trust.

### forkWait
Run the rest of the program in a second process first, and wait for its end.
Words: fork, waitpid, child process, copy of process, isolate

The call returns twice. In the second process, a copy of this one, the result is 0. In the first one it is 1 after the copy has ended well, and -1 when it failed. Values that the copy changes do not reach the first process.

```duoryn
fn main() uses executable, console {
    if forkWait() == 0 {
        print("in the copy")
        return
    }
    print("the copy has ended")
}
```

```output
in the copy
the copy has ended
```

### writeExecutable
Save bytes as a file that can be started as a program.
Words: chmod, executable bit, write binary, chmod +x, linker output

`writeFile` makes a file that nobody can start. This example writes a small script and runs it.

```duoryn
use process

fn main() uses executable, process, files, console {
    writeExecutable("greet", "#!/bin/sh\necho hello from a new program\n")?
    print(outputOf(workingDirectory() + "greet", [])?)
}
```

```output
hello from a new program
```

### activateSlot
Switch an installation from one version to another in one step.
Words: symlink, link, blue green, rollback, deploy, install, current version

The folder of the installation has one folder for each version, and a link with the name `current` that leads to one of them. This function changes the link. `duoryn install` and `duoryn rollback` use it.

```duoryn
fn main() uses files, console {
    for version in ["v1", "v2"] {
        createDir("app/" + version)?
        writeFile("app/" + version + "/name.txt", "this is " + version)?
    }
    activateSlot("app", "v1")?
    print(readText("app/current/name.txt")?)
    activateSlot("app", "v2")?
    print(readText("app/current/name.txt")?)
}
```

```output
this is v1
this is v2
```
