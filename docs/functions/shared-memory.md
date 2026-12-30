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

```edges
uses workspace, console
> workGet(0)
= 0
> workSet(0, -5)
  workGet(0)
= -5
> workSet(8388607, 1)
  workGet(8388607)
# The last cell.
= 1
> workGet(8388608)
# A program with the permission `executable` has more cells.
! workspace index 8388608 outside range, the workspace has 8388608 cells
> workGet(-1)
! workspace index -1 outside range, the workspace has 8388608 cells
> workSet(0, "tea")
  workGet(0)
x E205  wrong arguments to workSet: got (Int, Text), write workSet(i: Int, value: Int) uses workspace, parseInt(text) reads a number
> workSet(0, 1) == 1
x E206  workSet gives no value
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

```edges
uses workspace, executable, console
> shareWork(0, 512)
  workGet(0)
= 0
> workSet(0, 7)
  shareWork(0, 512)
  workGet(0)
# Sharing sets the cells back to 0, so share before you write.
= 0
> shareWork(0, 100)
  workGet(0)
! expected a multiple of 512 as the number of cells, found 100
> shareWork(100, 512)
  workGet(0)
! expected a multiple of 512 as the first cell, found 100
> shareWork(0, 0)
  workGet(0)
! expected a multiple of 512 as the number of cells, found 0
> shareWork(0, 512)
  if forkWait() == 0 { workAdd(0, 1) return }
  workAdd(0, 1)
= 2
> if forkWait() == 0 { workAdd(0, 1) return }
  workAdd(0, 1)
# Without `shareWork` the copy has cells of its own.
= 1
```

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

```edges
uses workspace, console
> workAdd(0, 0)
# Adding 0 only reads.
= 0
> workAdd(0, -3)
= -3
> workSet(0, 9223372036854775807)
  workAdd(0, 1)
! integer overflow, the result needs more than 64 bits
> workAdd(8388608, 1)
! workspace index 8388608 outside range, the workspace has 8388608 cells
> workAdd(0, 1.5)
x E205  wrong arguments to workAdd: got (Int, Float), write workAdd(i: Int, n: Int) -> Int uses workspace, toFloat(n) turns the Int into a Float, x.toInt() drops the decimals of the Float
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

```edges
uses workspace, console
> workSwap(0, 0, 0)
# The same number again counts as a success.
= true
> workSwap(0, 5, 6)
# The cell is 0 and not 5, so it stays as it is.
= false
> let first = workSwap(0, 0, 1)
  let second = workSwap(0, 0, 2)
  [first, second]
# Only the first one gets it.
= [true,false]
> workSwap(-1, 0, 1)
! workspace index -1 outside range, the workspace has 8388608 cells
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

```edges
uses workspace, console
> workWait(0, 5, 1000)
# The cell is not 5, so there is nothing to wait for.
= true
> workWait(0, 0, 0)
= false
> workWait(0, 0, -1)
! expected 0 to 86400000 milliseconds to wait, found -1
> workWait(0, 0, 10)
= false
> workWait(-1, 0, 10)
! workspace index -1 outside range, the workspace has 8388608 cells
> workWake(0)
  true
# It does not matter when nobody sleeps.
= true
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

```edges
uses workspace, console
> workBytes(0, 0).len
= 0
> workBytes(0, 3)[2]
# A new cell is 0, and so are its bytes.
= 0
> workStore(0, "")
  workGet(0)
= 0
> workStore(0, "A")
  workGet(0)
# The first byte is the lowest part of the number.
= 65
> workStore(0, "ABCDEFGH")
  workStore(0, "x")
  workBytes(0, 8).asText()
# The other bytes of the cell stay.
= "xBCDEFGH"
> workStore(0, "ä")
  workBytes(0, 2).asText()
# One letter can take several bytes.
= "ä"
> workBytes(0, -1).len
! expected a number of bytes from 0, found -1
> workBytes(8388607, 9).len
! workspace index 8388608 outside range, the workspace has 8388608 cells
> workStore(8388607, "nine bytes")
  1
! workspace index 8388608 outside range, the workspace has 8388608 cells
```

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

```edges
uses workspace, console
> shareMemory(1)
= Ok(true)
> shareMemory(0)
! expected 1 to 70368744177664 bytes of shared memory, found 0
> shareMemory(-1)
! expected 1 to 70368744177664 bytes of shared memory, found -1
> shareMemory(1099511627776)
# 1 TiB is the most. It takes real memory only where you write.
= Ok(true)
> shareMemory(70368744177665)
! expected 1 to 70368744177664 bytes of shared memory, found 70368744177665
> shareMemory(4096)?
  shareMemory(4096)
= Err("this program has its shared memory already")
> shareMemory(100)?
  setSharedInt(96, 1)
  sharedInt(96)
# From 96 on, only 4 of the 8 bytes are left.
! 8 bytes of shared memory from 96 outside range, it has 100 bytes
> sharedInt(0)
! call shareMemory first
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

```edges
uses workspace, console
> shareMemory(16)?
  sharedInt(0)
= 0
> shareMemory(16)?
  setSharedInt(8, -1)
  sharedInt(8)
= -1
> shareMemory(16)?
  sharedInt(9)
# An Int needs 8 bytes, and only 7 are left.
! 8 bytes of shared memory from 9 outside range, it has 16 bytes
> shareMemory(16)?
  sharedInt(-1)
! 8 bytes of shared memory from -1 outside range, it has 16 bytes
> shareMemory(16)?
  setSharedInt(0, 256)
  sharedInt(1)
# Places count bytes. The next Int starts at 8, not at 1.
= 1
> setSharedInt(0, 1)
  1
! call shareMemory first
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

```edges
uses workspace, console
> shareMemory(16)?
  setSharedNumber(0, 1, 255)
  sharedNumber(0, 1)
= 255
> shareMemory(16)?
  setSharedNumber(0, 1, 256)
  1
! 256 does not fit into 1 byte without a sign
> shareMemory(16)?
  setSharedNumber(0, 1, -1)
  1
# There is no sign. Use `setSharedInt` for negative numbers.
! -1 does not fit into 1 byte without a sign
> shareMemory(16)?
  sharedNumber(0, 0)
! expected 1 to 7 bytes for a number, sharedInt reads 8, found 0
> shareMemory(16)?
  sharedNumber(0, 8)
# Use `sharedInt` for 8 bytes.
! expected 1 to 7 bytes for a number, sharedInt reads 8, found 8
> shareMemory(16)?
  sharedNumber(15, 2)
! 2 bytes of shared memory from 15 outside range, it has 16 bytes
> shareMemory(16)?
  setSharedNumber(0, 7, 72057594037927935)
  sharedNumber(0, 7)
= 72057594037927935
```

### sharedAdd, sharedSwap
Change a number in steps that no other process can divide.
Words: atomic, fetch add, compare and swap, cas, counter, lock, interlocked

`sharedAdd` gives the new number. `sharedSwap(at, old, new)` stores `new` only when `old` is still there, and tells whether it did.

```duoryn
fn main() uses workspace, console {
    shareMemory(16)?
    print(sharedAdd(0, 5), sharedAdd(0, -2))
    print(sharedSwap(8, 0, 7), sharedSwap(8, 0, 9), sharedInt(8))
}
```

```output
5 3
true false 7
```

```edges
uses workspace
> shareMemory(16)?
  sharedAdd(4, 1)
# The place is a multiple of 8.
! expected a multiple of 8 as the place, found 4
> shareMemory(16)?
  sharedSwap(16, 0, 1)
! 8 bytes of shared memory from 16 outside range, it has 16 bytes
```

### sharedWait, sharedWake
Sleep until another process has changed a number.
Words: futex, condition variable, notify, signal, event, block, wait

`sharedWait(at, value, millis)` sleeps while `value` stands there. It gives `false` when the time is over first. Whoever changes the number calls `sharedWake`.

```duoryn
fn main() uses workspace, console {
    shareMemory(8)?
    // Nobody changes the number, so the time runs out.
    print(sharedWait(0, 0, 50))
    setSharedInt(0, 1)
    sharedWake(0)
    print(sharedWait(0, 0, 50))
}
```

```output
false
true
```

```edges
uses workspace
> shareMemory(16)?
  sharedWait(4, 0, 10)
! expected a multiple of 8 as the place, found 4
> shareMemory(16)?
  sharedWait(0, 0, 0)
= false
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

```edges
uses workspace, console
> shareMemory(16)?
  sharedBytes(0, 0).len
= 0
> shareMemory(16)?
  setSharedBytes(0, "")
  sharedInt(0)
= 0
> shareMemory(16)?
  setSharedBytes(0, "teacup")
  setSharedBytes(0, "TEA")
  sharedBytes(0, 6).asText()
# The rest of the old text stays.
= "TEAcup"
> shareMemory(16)?
  setSharedBytes(0, "tea")
  sharedBytes(0, 5).len
# You get what you ask for, here with two zeros at the end.
= 5
> shareMemory(16)?
  setSharedBytes(0, "tea")
  let copy = sharedBytes(0, 3)
  setSharedBytes(0, "XXX")
  copy.asText()
# The result is a copy.
= "tea"
> shareMemory(16)?
  sharedBytes(10, 7).len
! 7 bytes of shared memory from 10 outside range, it has 16 bytes
> shareMemory(16)?
  sharedBytes(0, -1).len
! expected a number of bytes from 0, found -1
> shareMemory(16)?
  setSharedBytes(10, "too long")
  1
! 8 bytes of shared memory from 10 outside range, it has 16 bytes
> shareMemory(16)?
  setSharedBytes(0, "ä")
  tryText(sharedBytes(0, 1))
# Half of a letter is no text.
= Err("invalid UTF-8 at byte 0")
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

```edges
uses workspace, console
> shareMemory(16)?
  setSharedBytes(0, "tea")
  compareShared(0, 3, "teacup")
# The shorter one sorts first when the rest is the same.
= -1
> shareMemory(16)?
  setSharedBytes(0, "tea")
  compareShared(0, 3, "TEA")
= 1
> shareMemory(16)?
  setSharedBytes(0, "tea")
  compareShared(0, 4, "tea")
# The fourth byte is a zero.
= 1
> shareMemory(16)?
  compareShared(0, 17, "tea")
! 17 bytes of shared memory from 0 outside range, it has 16 bytes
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

```edges
uses workspace, console
> shareMemory(16)?
  setSharedBytes(0, "abcdef")
  moveShared(0, 2, 4)
  sharedBytes(0, 6).asText()
# The old bytes stay where nothing is written.
= "ababcd"
> shareMemory(16)?
  setSharedBytes(0, "abcdef")
  moveShared(2, 0, 4)
  sharedBytes(0, 6).asText()
= "cdefef"
> shareMemory(16)?
  moveShared(0, 10, 7)
  1
! 7 bytes of shared memory from 10 outside range, it has 16 bytes
> shareMemory(16)?
  moveShared(0, 1, -1)
  1
! expected a number of bytes from 0, found -1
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

```edges
uses workspace, console
> shareMemory(16)?
  setSharedBytes(0, "abc")
  clearShared(1, 1)
  sharedBytes(0, 3) == "a\u0000c".asBytes()
= true
> shareMemory(16)?
  setSharedInt(0, 5)
  clearShared(0, 0)
  sharedInt(0)
= 5
> shareMemory(16)?
  clearShared(0, 17)
  1
! 17 bytes of shared memory from 0 outside range, it has 16 bytes
> shareMemory(16)?
  clearShared(0, -1)
  1
! expected a number of bytes from 0, found -1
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

```edges
uses workspace, console
> shareMemory(8192)?
  dropShared(0, 100)
  1
# Use `clearShared` for a part of a page.
! expected a multiple of 4096 as the number of bytes, found 100
> shareMemory(8192)?
  dropShared(100, 4096)
  1
! expected a multiple of 4096 as the start, found 100
> shareMemory(8192)?
  dropShared(4096, 8192)
  1
! 8192 bytes of shared memory from 4096 outside range, it has 8192 bytes
> shareMemory(8192)?
  dropShared(0, 4096)
  setSharedInt(0, 6)
  sharedInt(0)
# The page can be used again.
= 6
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

```edges
uses workspace, console
> shareMemory(16)?
  sharedCrc32c(0, 0)
= 0
> shareMemory(16)?
  sharedCrc32c(0, 4) == crc32c(bytes(4))
= true
> shareMemory(16)?
  setSharedBytes(0, "tea")
  let before = sharedCrc32c(0, 3)
  setSharedBytes(0, "Tea")
  sharedCrc32c(0, 3) == before
= false
> shareMemory(16)?
  sharedCrc32c(0, 17)
! 17 bytes of shared memory from 0 outside range, it has 16 bytes
> shareMemory(16)?
  sharedCrc32c(0, 4, -1)
! expected a CRC-32C of 0 to 4294967295, found -1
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

```edges
uses workspace, files, console
> shareMemory(16)?
  let file = openFile("a.data", true)?
  readShared(file, 0, 0, 10)
# A new file is empty.
= Ok(0)
> shareMemory(16)?
  writeFile("a.data", "tea")?
  let file = openFile("a.data", false)?
  readShared(file, 1, 0, 10)
= Ok(2)
> shareMemory(16)?
  let file = openFile("a.data", true)?
  writeShared(file, 0, 0, 4)?
  openSize(file)
= Ok(4)
> shareMemory(16)?
  let file = openFile("a.data", true)?
  writeShared(file, 0, 0, 17)
! 17 bytes of shared memory from 0 outside range, it has 16 bytes
> shareMemory(16)?
  let file = openFile("a.data", true)?
  readShared(file, -1, 0, 4)
= Err("expected a place from 0")
> shareMemory(16)?
  writeFile("a.data", "tea")?
  let file = openFile("a.data", false)?
  writeShared(file, 0, 0, 4)
= Err("this file is open for reading only, number 1")
> shareMemory(16)?
  readShared(7, 0, 0, 4)
= Err("no file is open with the number 7")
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

```edges
uses workspace, console
> shareMemory(8192)?
  sealMemory(0, 4096)
  setSharedInt(4096, 6)
  sharedInt(4096)
# The other pages can still change.
= 6
> shareMemory(8192)?
  sealMemory(0, 4096)
  clearShared(0, 8)
  sharedInt(0)
! this process can only read the shared memory at 0
> shareMemory(8192)?
  sealMemory(0, 100)
  1
! expected a multiple of 4096 as the number of bytes, found 100
> shareMemory(8192)?
  sealMemory(0, 12288)
  1
! 12288 bytes of shared memory from 0 outside range, it has 8192 bytes
> shareMemory(8192)?
  sealMemory(0, 4096)
  sealMemory(0, 4096)
  sharedInt(0)
= 0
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

```edges
uses workspace, console
> shareMemory(4096)?
  largePages(0, 4096)
# One small page is too little for a large one.
= false
> shareMemory(4096)?
  largePages(0, 8192)
! 8192 bytes of shared memory from 0 outside range, it has 4096 bytes
> shareMemory(4096)?
  largePages(-1, 100)
! 100 bytes of shared memory from -1 outside range, it has 4096 bytes
```

## Share memory with other programs

### mapShared, unmapShared
Put a file into the shared memory, so several programs have it in common.
Words: mmap, shared memory, shm, memory mapped file, interprocess, ipc

Every program that maps the same file sees at once what the others write. A file in `/dev/shm` stays in memory. All numbers are multiples of 4096.

```duoryn
fn main() uses files, workspace, console {
    let file = openFile("/dev/shm/duoryn-example", true)?
    resizeFile(file, 4096)?
    mapShared(file, 0, 0, 4096)?
    closeFile(file)?
    print(sharedSwap(0, 0, 1) || sharedInt(0) == 1)
    print(unmapShared(0, 4096)?)
    deleteFile("/dev/shm/duoryn-example")?
}
```

```output
true
true
```

Do not make the file shorter while a program uses it. The system ends whoever reads behind its end.

```edges
uses files, workspace
> mapShared(99, 0, 0, 4096)?
! no file is open with the number 99
> let file = openFile("/dev/shm/duoryn-edge", true)?
  mapShared(file, 0, 100, 4096)?
! expected a multiple of 4096 as the place, found 100
> unmapShared(0, 100)?
! expected a multiple of 4096 as the number of bytes, found 100
```

### dot32Shared, dot8Shared
Compare a vector with one in the shared memory, without a copy.
Words: vector index, embedding, similarity, zero copy

```duoryn
fn main() uses workspace, console {
    shareMemory(4096)?
    setSharedBytes(0, bytes32([1.0, 2.0]))
    setSharedBytes(16, bytes(4, 3))
    print(dot32Shared(0, bytes32([3.0, 4.0])))
    print(dot8Shared(16, bytes(4, 2)))
}
```

```output
11
24
```

```edges
uses workspace
> shareMemory(16)?
  dot8Shared(10, bytes(8))
! 8 bytes of shared memory from 10 outside range, it has 16 bytes
> shareMemory(16)?
  dot32Shared(0, bytes(6))
! dot32Shared requires numbers of 4 bytes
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

```edges
uses executable, console
> if forkWait() == 0 { return }
  1
= 1
> let result = forkWait()
  if result == 0 { assert(false, "the copy fails") }
  result
# The first process goes on.
= -1
> let result = forkWait()
  if result == 0 { exitProgram(3) }
  result
= -1
> var n = 1
  if forkWait() == 0 { n = 2 return }
  n
# The copy has changed its own `n`.
= 1
> if forkWait() == 0 { if forkWait() == 0 { return } return }
  1
= 1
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

```edges
uses executable, files, process, console
use process
> writeExecutable("greet", "#!/bin/sh\necho hello\n")
= Ok(true)
> writeExecutable("no/greet", "x")
= Err("its folder does not exist: no/greet")
> writeExecutable("greet", "old")?
  writeExecutable("greet", "new")
# It never replaces a file. Delete the old one first.
= Err("it exists already: greet")
> writeExecutable("greet", "tea")?
  outputOf("./greet", [])
= Err("cannot start ./greet: not a program for this system")
> writeFile("greet", "#!/bin/sh\necho hello\n")?
  outputOf("./greet", [])
# `writeFile` does not give the right to start it.
= Err("cannot start ./greet: permission denied")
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

```edges
uses files, console
> createDir("app/v1")?
  activateSlot("app", "v1")
= Ok(true)
> createDir("app/v1")?
  activateSlot("app", "v1")?
  activateSlot("app", "v1")
= Ok(true)
> createDir("app/v1")?
  activateSlot("app", "v9")
= Err("no such file or folder: app/v9")
> activateSlot("missing", "v1")
= Err("no such file or folder: missing/v1")
> createDir("app/v1")?
  activateSlot("app", "../v1")
= Err("expected a name of up to 64 bytes without a slash and without a dot at its start, found \"../v1\"")
> createDir("app/v1")?
  activateSlot("app", "")
= Err("expected a name of up to 64 bytes without a slash and without a dot at its start, found \"\"")
> createDir("app/current")?
  createDir("app/v1")?
  activateSlot("app", "v1")
= Err("expected the link of an installation, found something else: app/current")
```
