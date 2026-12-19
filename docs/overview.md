# How Duoryn works

Imagine checking a 64 MiB packet for errors. You read every byte once. Later, you only need its length and its first and last bytes. **Can the program release the rest while you still use the original indexes?**

In Duoryn, the compiler can prove which positions a program will read next. The runtime keeps those positions and their values in a small table. Once the last reader of the full buffer finishes, it can release the original storage.

## One packet, four possible endings

Each program below runs the same checksum. Only the read after the checksum changes.

{{reads}}

In the two-byte case, `packet.len` is still 67,108,864. The table maps index 0 to 65 and index 67,108,863 to 65. Your code still uses `packet`. After the last read, the remaining payload drops to zero.

[Change the next read](/#reads) or [open the complete program](/playground?example=future). The [four runs](/data/examples.json) report live payload. The process also needs memory for the table, allocator and executable code.

## Make a memory limit part of the program

Here is the key sequence from [future.duo](/examples/future.duo). The assertion checks what happened **before** the optional contract.

{{example}}

The compiler already reduced the buffer automatically. Adding `retains packet <= 2B` asks it to reject later edits if it can no longer prove that limit at this point. A function can also promise a limit on its result with [a return contract](/playground?example=retention).

In the fourth program, `i` is a function parameter. The compiler cannot determine which byte `packet[i]` will read, so all 64 MiB stay available. Add `retains packet <= 2B` after the checksum in that program and the compiler reports `E304` because it cannot prove the requested limit.

Other readers, future writes and calls that keep a reference can require the original storage. The current compiler tracks up to 64 distinct positions and skips automatic reduction for buffers up to 2,016 bytes. See [the memory guide](/docs#memory) for the full rules.

## What the operating system sees

The next packet arrives while the first packet's endpoints are still needed. We paused the same program at three points and measured resident set size (RSS), the memory the operating system counted as resident for each process.

{{resident}}

With the second buffer live, Duoryn 0.4 held 64 MiB plus two bytes of payload. The chart compares [versions of Duoryn](/data/evolution.json). The separate 2,048-object test uses a different program.

## What happens when data changes?

A snapshot preserves the bytes you saw when you made it. In [blocks.duo](/examples/blocks.duo), an aligned 32 MiB slice shares storage without copying any bytes. Moving the slice by one byte copies 4 KiB across its edges. Writing to a shared page then copies one more 4 KiB page.

{{snapshot}}

The diagram shows four pages from the shared range. At position 4,097 the original now reads 66 from its private page B′. Both snapshots still read 65 at the corresponding position on page B. The runtime counts readers of shared storage and releases ranges as their last readers finish. Repeated writes across many pages can increase copying. [Explore snapshots](/playground?example=blocks).

## How C, C++, Rust and Zig compare

In this **separate benchmark**, all five programs explicitly copy a 16-byte prefix, read one byte per 4 KiB page of a 64 MiB buffer and print the same sum. The buffer stays live throughout the loop. Each source link shows how that program releases it.

{{comparison}}

Programmers can save two endpoints explicitly in any of these languages. In the earlier checksum example, Duoryn derives the smaller representation while preserving the original indexing. The timings here measure the prefix program. They cannot tell you the speed of the two-byte optimization.

These are medians on one shared machine. Duoryn requested transparent huge pages for the fill. Allocator choices and compiler settings differ. [Compare the individual runs, arithmetic workload, peak memory and executable sizes](/benchmarks).

## From source to a native program

{{pipeline}}

Duoryn's compiler and runtime are written in Duoryn. Rebuilding the compiler requires a compatible starting executable. Ordinary builds use Duoryn's own code generator and linker. The application runs directly on the [supported operating system](/get-started#os-support) without a separate Duoryn installation, language VM or tracing garbage collector.

## Check the result yourself

Run these commands from the unpacked distribution. A developer or [AI assistant](/ai) can inspect the compiler's decisions before running the program.

```sh
./duoryn check examples/future.duo --json
./duoryn explain examples/future.duo --memory --json
./duoryn simulate examples/future.duo --json
```

Look for the automatic decision with positions `[0,-1]`. The compiler uses `-1` to describe the last position. In source code, write `packet[packet.len - 1]`. The simulation runs native code and reports {{released}} released payload bytes on standard error. Only run trusted programs.

The checksum's `noalloc` and `uses none` declarations let the compiler check allocation and effect restrictions. These checks cannot isolate an untrusted program. Duoryn is experimental. Review the [deployment limits](/docs#architecture-limits-and-deployment) before choosing a workload.
