# How Duoryn works

Imagine checking a packet of 64 MiB for errors. You read every byte once. Later you only need its length, its first and its last byte. **Can the program release the rest while you still use the original positions?**

In Duoryn the compiler works out which positions a program will read next. The program keeps those positions with their values in a small table. After the last full read it gives the big buffer back.

## One packet, four possible endings

Each program below computes the same checksum. Only the read after the checksum differs.

{{reads}}

In the case with two bytes `packet.len` is still 67,108,864. The table knows that position 0 holds 65 and that position 67,108,863 holds 65. Your code goes on using `packet`. After the last read nothing of it is left.

[Change the next read](/#reads) or [open the complete program](/playground?example=future). The [recorded runs](/data/examples.json) count the data itself. The process also needs memory for the table, the allocator and its code.

## Make a memory limit part of the program

Here is the important part of [future.duo](/examples/future.duo). The assertion checks what happened **before** the limit.

{{example}}

The compiler had already reduced the buffer by itself. `retains packet <= 2B` asks it to refuse a later change of the program if it can no longer prove that limit at this point. A function can also promise a limit for its result with [a return contract](/playground?example=retention).

In the fourth program `i` is a parameter. The compiler cannot know which byte `packet[i]` will read, so all 64 MiB stay. Add `retains packet <= 2B` after the checksum in that program, and the compiler answers with `E304`, because it cannot prove the limit.

Other readers, later writes and calls that keep the value can need the whole buffer too. The compiler follows up to 64 different positions and leaves buffers of up to 2,016 bytes as they are. The [memory guide](/docs/memory) has all rules.

## What the operating system sees

The next packet arrives while the two bytes of the first one are still needed. We stopped the program at four points and asked Linux how much memory the process holds.

{{resident}}

## What happens when data changes?

Every variable has a value of its own, and copies share their memory until one of them changes. This is called **copy on write**. It holds for lists, maps, texts, records and Bytes. When nobody else reads a value any more, a change happens in place and copies nothing.

So a second variable keeps the value it got. In [blocks.duo](/examples/blocks.duo) a slice of 32 MiB shares its storage and copies nothing. The same slice moved by one byte copies the 4 KiB at its edges. Writing one byte of the original then copies one more page of 4 KiB.

{{snapshot}}

The figure shows four pages of the shared part. At position 4,097 the original now reads 66 from its own page B′. Both slices still read 65 from page B. The program counts the readers of shared storage and releases every part after its last reader. Writes to many pages copy more. [Try the snapshots](/playground?example=blocks).

## Who releases the buffer?

These five programs copy the first 16 bytes of a 64 MiB buffer, read one byte of every page and print the same sum.

{{comparison}}

You can keep two bytes and give the rest back in any of these languages, when you write it yourself. In Duoryn the compiler does it, and your code keeps the original positions. [Duoryn, C, C++, Rust and Zig](/compare) shows the other differences.

## From source to a native program

{{pipeline}}

The compiler, its code generator and the runtime are written in Duoryn. The compiler builds itself in less than a second, and the result is the same file, byte for byte. A program runs directly on [Linux, on x86-64 and ARM64](/get-started#os-support), without an installation, a virtual machine or a garbage collector.

## Check it yourself

You or an [AI assistant](/ai) can look at the decisions of the compiler before the program runs.

```sh
duoryn check examples/future.duo
duoryn explain examples/future.duo --memory
duoryn simulate examples/future.duo
```

`explain` shows the automatic decision with the positions `[0,-1]`, where `-1` stands for the last one. In the source you write `packet[packet.len - 1]`. `simulate` runs the program and reports {{released}} released bytes. Only run programs that you trust.

`noalloc` and `uses none` at the checksum let the compiler check that the function neither allocates memory nor touches files, network or console. These checks help you to understand a program. They do not lock up a hostile one. Duoryn is experimental. Read [what is tested and what is open](/docs/production) before you choose a task for it.
