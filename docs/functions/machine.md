---
title: The machine itself
group: Systems
summary: Write a kernel, or a program that runs without an operating system: ports, devices, interrupts and users.
from: The machine itself
---

A program can run directly on a computer, with no Linux and no Windows under it. That is how you write a kernel of your own, or a machine that does one single thing. This program tells which keys go down:

```duoryn check
fn main() uses console, machine {
    print("Press a key")
    interruptLine(1, true)
    while true {
        if nextInterrupt(1000) == 1 {
            let key = portRead(0x60, 1)
            if key < 128 { print("key", key) }
        }
    }
}
```

Build it for the target `kernel` and start it in the emulator QEMU:

```text
$ duoryn build keys.duo -o keys --target kernel
$ qemu-system-x86_64 -kernel keys -serial stdio
```

`print` goes to the serial port and to the screen. With `-serial stdio` you see the serial port in your terminal.

## Start from a disk

The end of the name after `-o` says what the build makes:

| Name | What it is |
| --- | --- |
| `app` | A kernel for `qemu-system-x86_64 -kernel` and other loaders of PVH kernels |
| `app.img` | A whole disk, from which a computer with UEFI or a virtual machine starts |
| `app.efi` | The program alone for UEFI. On a stick with FAT32 it has to be `EFI/BOOT/BOOTX64.EFI` |

```text
$ duoryn build keys.duo -o keys.img --target kernel
$ cp /usr/share/OVMF/OVMF_VARS_4M.fd vars.fd
$ qemu-system-x86_64 -m 512 -serial stdio \
    -drive if=pflash,format=raw,readonly=on,file=/usr/share/OVMF/OVMF_CODE_4M.fd \
    -drive if=pflash,format=raw,file=vars.fd \
    -drive format=raw,file=keys.img
```

The first two drives are the firmware with UEFI. It is the package `ovmf` in Debian and Ubuntu. For a real computer copy `keys.img` onto a USB stick with a program that writes images. This replaces everything on the stick.

Switch Secure Boot off in the settings of the computer, because the program has no signature.

## What works without a system

Lists, maps, texts, numbers, `together`, `togetherMap`, the clock, `sleepMillis` and random numbers work as always. When something goes wrong, such as an index outside of a list, the program prints the message with the line and ends. Then the machine stands still.

Files, connections, arguments, the environment and other processes belong to a system. A program that uses them does not build for this target, and the message E416 names the place. `parallelMap` needs processes too.

A few more limits:

- It is for processors of Intel and AMD with 64 bits, and it uses one of them.
- It runs in QEMU. Nobody has tried it on a real computer yet.
- The functions for the keyboard here are for one at the old plug, which QEMU has. Most computers have theirs at USB, which needs a driver. `usb.duo` in the folder of the example below is one, for keyboards and mice.

All functions on this page need the permission `machine`. A program with it cannot run under Linux or Windows, and `duoryn run` says so with E417. `duoryn check` and `duoryn lint` work as usual.

No function of your program is ever interrupted in the middle. An interrupt waits until the program asks for it with `nextInterrupt`, so you need no locks. For several tasks use `togetherMap`: they take turns where they wait.

The folder [examples/kernel](https://github.com/duoryn/duoryn/tree/main/examples/kernel) of the sources has a small kernel with a keyboard, a command line and programs that take turns. Copy `usb.duo` and `pci.duo` from there beside your program when you need a keyboard at USB.

## Interrupts

An interrupt is how a device says that something has happened. Each device has a line: 1 is the keyboard and 4 the first serial port.

### interruptLine, nextInterrupt
Say which devices may report something, and wait until one does.
Words: irq, isr, interrupt handler, idt, pic, hlt, wait for interrupt, sti

`interruptLine` switches a line on or off. At first all are off. Lines go from 1 to 15 without 2. `nextInterrupt` gives the line of the next interrupt, or -1 when none comes in so many milliseconds.

```duoryn check
fn main() uses console, machine {
    interruptLine(4, true)
    // The serial port shall report each byte that comes.
    portWrite(0x3F9, 1, 1)
    while true {
        if nextInterrupt(60000) == 4 { while portRead(0x3FD, 1) % 2 == 1 { print("byte", portRead(0x3F8, 1)) } }
    }
}
```

The same line stays silent until you call `nextInterrupt` again. So look after the device first. In a function of `togetherMap` the other functions go on while this one waits.

## Ports and devices

### portRead, portWrite
Read or write a port of the processor.
Words: inb, outb, inw, outl, io port, in out, serial, pci config

The values are the port from 0 to 65535, its size of 1, 2 or 4 bytes, and for writing the number. This program reads the seconds from the clock of the board:

```duoryn check
fn main() uses console, machine {
    portWrite(0x70, 1, 0)
    let seconds = portRead(0x71, 1)
    print(seconds / 16 * 10 + seconds % 16)
}
```

In QEMU `portWrite(0x604, 2, 0x2000)` switches the machine off.

### deviceRead, deviceWrite
Read or write a number in the memory of a device, in one step.
Words: mmio, memory mapped io, volatile, readl, writel, vga, framebuffer, register

The address is that of the machine, and the size is 1, 2, 4 or 8 bytes. After a start with `-kernel` the screen for text begins at `0xB8000`. Each character has two bytes there: the letter and its colors. [`screenWrite`](#screenWrite) does this for you, and it also works after a start from a disk.

```duoryn check
const SCREEN = 0xB8000

fn main() uses machine {
    let text = "Hello from the kernel".asBytes()
    // 0x1F is white on blue.
    for i in 0..text.len { deviceWrite(SCREEN + 2 * i, 2, 0x1F00 + text[i]) }
}
```

The values of your program stand in the normal memory of the machine. To write there stops the program, so a wrong address cannot damage them.

### deviceBytes, devicePut
Read or write many bytes of a device at once.
Words: memcpy, mmio, framebuffer, blit, dma buffer, copy from device

```duoryn check
fn main() uses console, machine {
    // Move all lines of the text screen up by one.
    let rows = deviceBytes(0xB8000 + 160, 24 * 160)
    devicePut(0xB8000, rows)
    print(rows.len, "bytes moved")
}
```

### deviceMemory
Get memory that a device reads and writes by itself.
Words: dma, dma_alloc_coherent, physical memory, ring buffer, descriptor, xhci, nvme, network card, driver, contiguous

Disks, network cards and USB do not hand over each byte. They want the address of a part of the memory and work there alone. You get such an address. The bytes stand behind each other and are zeros, and it is a multiple of 4,096.

```duoryn check
fn main() uses console, machine {
    let ring = deviceMemory(4096)?
    // The program reads and writes it in the same way as the device.
    deviceWrite(ring, 8, 0x1234)
    print(deviceRead(ring, 8) == 0x1234, ring % 4096)
}
```

It stays until the machine stops. So ask for it once at the start, and not for each transfer.

## The screen

### screenWrite
Write a text at any place of the screen, in 16 colors.
Words: vga text mode, console colors, cursor position, status line, gotoxy, setcolor, 0xB8000, framebuffer console

The screen has 25 rows with 80 columns, counted from 0. It also works where the letters are drawn from points, as after a start from a disk. The color is the number for the letters plus 16 times the one for the ground:

| Number | Color |
| --- | --- |
| 0 | Black |
| 1, 2, 4 | Blue, green, red |
| 3, 5, 6, 7 | Sums of these: cyan, purple, brown, light gray |
| 8 to 15 | The same, but brighter. 15 is white |

```duoryn check
fn main() uses clock, console, machine {
    print("The line at the top counts the seconds.")
    for second in 0..60 {
        // White on blue
        screenWrite(0, 0, (" Running for " + intText(second) + " s").padEnd(80, " "), 15 + 16 * 1)
        sleepMillis(1000)
    }
}
```

What does not fit into the row is left out. Letters that are not in ASCII become a question mark. A place outside of the screen stops the program. `print` goes on at its own place.

### bootScreen
Get the address and the size of the screen, to draw with points.
Words: framebuffer, gop, graphics output protocol, uefi screen, linear framebuffer, pixels, resolution, draw, vesa

The list has the address of the first point, the width, the height, and how many points the memory has for one row, which can be more than the width. Each point has four bytes: blue, green, red and one that does not count.

```duoryn check
fn main() uses console, machine {
    let screen = bootScreen()
    if screen.len == 0 {
        print("This screen shows letters only")
        return
    }
    var red = bytes(4 * 200)
    for i in 0..200 { red.putNumber(4 * i, 4, 0xDC2828) }
    for y in 100..200 { devicePut(screen[0] + 4 * (y * screen[3] + 100), red) }
    print(screen[1], "x", screen[2], "points")
}
```

The list is empty when the screen shows letters itself, as in QEMU with `-kernel`. The module [draw](/docs/libraries/draw) makes whole pictures with texts in the same form. Put its pixels there row by row.

## The processor

### processorFacts
Ask what the processor is and what it can do.
Words: cpuid, cpu features, vendor, sse, avx

The value is the number of the question, as in the manual of the processor. The list has the answers in EAX, EBX, ECX and EDX.

```duoryn check
fn main() uses console, machine {
    let facts = processorFacts(0)
    let name = bytes(12).putNumber(0, 4, facts[1]).putNumber(4, 4, facts[3]).putNumber(8, 4, facts[2])
    print(name.asText())
}
```

### controlRegister, setControlRegister
Read or change a control register of the processor.
Words: cr0, cr3, cr4, mov cr, paging, protected mode

You can read 0, 3 and 4 and change 0 and 4. The bits that the program needs itself stay set.

```duoryn check
fn main() uses console, machine {
    let features = controlRegister(4)
    print("CR4 is", features)
    setControlRegister(4, features)
}
```

### modelRegister, setModelRegister
Read or change a register that only some processors have.
Words: msr, rdmsr, wrmsr, apic base, efer, model specific register

A number that this processor does not have stops the program. So do changes of a register that the program needs itself.

```duoryn check
fn main() uses console, machine {
    // Where the interrupt controller of the processor is
    print("the address is", modelRegister(0x1B) / 4096 * 4096)
}
```

### machineMemory
Ask how much memory the machine has and how much is free.
Words: ram, free memory, e820, memory map, meminfo

```duoryn check
fn main() uses console, machine {
    let memory = machineMemory()
    print(memory[1] / 1048576, "of", memory[0] / 1048576, "MiB are free")
}
```

## What the loader gives

### bootLine, bootFiles, bootFile
Read the line of text and the files that came with the start.
Words: kernel command line, initrd, initramfs, append, multiboot modules, cmdline

There are no files on a machine without a system. Instead the loader can put some into memory. In QEMU `-append "quiet"` gives the line and `-initrd words.txt` a file.

```duoryn check
fn main() uses console, machine {
    print("started with", bootLine()?)
    for i in 0..bootFiles() { print("file", i, "has", bootFile(i).len, "bytes") }
}
```

A file that is not there is empty. For many files take one archive, such as a `.tar`, and read it yourself. The example in the sources does that.

## Programs of users

A user is a program in machine code that the kernel does not trust. It has a memory of its own and can neither see nor change that of the kernel or of other users. The clock interrupts it, so it cannot keep the processor.

### userOpen, userClose, userRun
Make a user, let it work for a while, and take it away again.
Words: process, ring 3, user mode, syscall, scheduler, context switch, sandbox, sysret

```duoryn check
use crypto

fn main() uses console, machine {
    let user = userOpen()?
    // mov eax, 7; syscall
    let code = fromHex("b8070000000f05")?
    userMap(user, 0x10000, code.len, 2)?
    userWrite(user, 0x10000, code)?
    setUserRegister(user, 16, 0x10000)
    let event = userRun(user, 10)
    print("it stopped for reason", event[0], "with", event[1])
    userClose(user)
}
```

`userRun` lets the user go on for at most so many milliseconds, and then tells why it has stopped, in three numbers:

| The numbers | Why |
| --- | --- |
| `[1, number, 0]` | It asks the kernel for something with the instruction SYSCALL. The number stood in RAX. |
| `[2, fault, detail]` | It has made a mistake. 14 is an address without memory, and then the detail is this address. 0 is a division by zero, 6 an unknown instruction and 13 something that only a kernel may do. |
| `[0, 0, 0]` | The time is over, or an interrupt waits for you. |

The next call goes on at the same place. What the user asks for is only a number. Your program looks at it, does something or not, and gives the answer in a register. `userClose` gives all memory of the user back.

### userMap, userUnmap
Give a user memory, and take it away.
Words: mmap, munmap, page table, virtual memory, protection, paging, mprotect

The values are the user, the address in its memory, the size and what it may do there: 0 only read, 1 also write, 2 run code and 3 both. Memory comes in whole pages of 4,096 bytes and is full of zeros. Addresses go from 4,096 up to `0x7F8000000000`.

```duoryn check
fn main() uses console, machine {
    let user = userOpen()?
    // A stack at the upper end of its memory
    userMap(user, 0x700000000000 - 65536, 65536, 1)?
    setUserRegister(user, 7, 0x700000000000 - 256)
    userUnmap(user, 0x700000000000 - 65536, 65536)
    print(userRead(user, 0x700000000000 - 65536, 8).isErr())
    userClose(user)
}
```

### userRead, userWrite
Copy bytes out of the memory of a user or into it.
Words: copy_from_user, copy_to_user, ptrace, load program, elf loader, read process memory

The kernel can also write where the user may only read, for example its code. Where the user has no memory, the result is an error. So an address that a user gives you cannot harm the kernel.

```duoryn check
fn main() uses console, machine {
    let user = userOpen()?
    userMap(user, 0x20000, 4096, 0)?
    userWrite(user, 0x20000, "hello")?
    print(userRead(user, 0x20000, 5)?.asText())
    match userRead(user, 0x900000, 5) {
        Ok(data) { print(data.len) }
        Err(reason) { print(reason) }
    }
    userClose(user)
}
```

### userRegister, setUserRegister
Read or change the registers of a user.
Words: pt_regs, rax, rip, rsp, syscall arguments, return value, context

| Number | Register |
| --- | --- |
| 0 to 7 | RAX, RBX, RCX, RDX, RSI, RDI, RBP, RSP |
| 8 to 15 | R8 to R15 |
| 16 | The address of the next instruction |
| 17 | The flags |

After a call of the system the arguments stand in these registers, and the kernel puts its answer into RAX.

```duoryn check
fn answer(user: Int) uses clock, console, machine {
    // 1 is the number that Linux has for write: the address in RSI and the size in RDX.
    if userRegister(user, 0) == 1 {
        let size = min(userRegister(user, 3), 4096)
        match userRead(user, userRegister(user, 4), size) {
            Ok(data) {
                writeBytes(data)
                setUserRegister(user, 0, data.len)
            }
            Err(_) { setUserRegister(user, 0, -14) }
        }
    }
}

fn main() uses clock, console, machine {
    let user = userOpen()?
    let event = userRun(user, 10)
    if event[0] == 1 { answer(user) }
    userClose(user)
}
```
