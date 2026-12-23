# Duoryn, C, C++, Rust and Zig

This page helps you decide whether Duoryn is worth your time. It compares the same small programs in five languages that compile to machine code and need no garbage collector, and says where another language is the better choice.

| Language | Strengths | Often used for |
| --- | --- | --- |
| C | A small language, tiny programs and a compiler for every processor | Operating systems, firmware, drivers, databases |
| C++ | The control of C with classes, templates and a library for nearly everything | Game engines, browsers, trading, graphics |
| Rust | Memory safety that the compiler proves | Parts of operating systems, web infrastructure, command line tools |
| Zig | A modern C without hidden steps, with code that runs while compiling | Embedded systems, building C and C++ for other systems, games |
| Duoryn | Memory safety without lifetimes in the source, visible permissions and builds in 0.02 seconds | Small services and tools on Linux |

**Duoryn is for small services and tools on Linux that should be safe, small and easy to check.** A JSON service written in it answers about as many requests as one in C++ with Drogon, needs 4.8 MiB of memory for 1,000 waiting clients and is built again in 0.02 seconds. None of fifteen typical mistakes goes on with a wrong result. In Zig four of them do, in Rust seven, in C++ twelve and in C thirteen.

**Choose another language** for native programs on ARM64, macOS or Windows, for heavy arithmetic, for programs that need many libraries of others, and where years of proven operation count.

| What matters most | Choose |
| --- | --- |
| Any processor, direct access to hardware, the last bit of speed | C, C++, Rust or Zig |
| A large program with many threads, for many years | Rust |
| Existing C or C++ code, or a library for everything | C++ |
| Many small services on one machine, with little memory and a quick start | Duoryn |
| Programs that an AI assistant writes and a person has to check | Duoryn |

All numbers were measured on 23 December 2026 in a virtual machine with 16 processors of an AMD EPYC 7763: Duoryn 0.4.1, GCC 15.2 for C and C++, Rust 1.93.1 and Zig 0.17.1. The programs, the script and the raw results are in the folder `benchmarks/languages` of the [benchmark collection](https://github.com/duoryn/benchmarks).

## What happens to a mistake

Each program contains one mistake that people and assistants make. The C and C++ programs were built with all usual warnings and the Rust programs as a release. The Zig programs were built with `ReleaseSafe`, which keeps Zig's checks. `ReleaseFast` leaves them out.

| Mistake | Duoryn | C | C++ | Rust | Zig |
| --- | --- | --- | --- | --- | --- |
| A position outside of a list | stops | **goes on** | **goes on** | stops | stops |
| A sum too large for 64 bits | stops | **goes on** | **goes on** | **goes on** | stops |
| 300 stored in a byte | stops | **goes on** | **goes on** | **goes on** | stops |
| Memory used after it was given back | cannot happen | **goes on** | **goes on** | not built | **goes on** |
| The name of a user that does not exist | not built | crash | **goes on** | not built | not built |
| A new state that one place forgets | not built | **goes on**, warning | **goes on**, warning | not built | not built |
| A new field that one place forgets | not built | **goes on** | **goes on**, warning | not built | not built |
| A failed operation that nobody looks at | stops | **goes on** | stops | **goes on**, warning | not built |
| A change to a copy that also changes the original | cannot happen | **goes on** | does not happen | not built | **goes on** |
| Two threads that change one number | cannot happen | **goes on** | **goes on** | not built | **goes on** |
| A helper that quietly reads a file | not built | **goes on** | **goes on** | **goes on** | **goes on** |
| A function that calls itself forever | stops | crash, warning | crash, warning | stops, warning | stops |
| A second variable that hides the first | not built | **goes on** | **goes on** | **goes on** | not built |
| A comparison in place of an assignment | not built | **goes on**, warning | **goes on**, warning | **goes on**, warning | not built |
| A result that is calculated and never used | not built | **goes on**, warning | **goes on**, warning | **goes on**, warning | not built |

*Not built* means that the compiler refuses the program. *Stops* means that the program ends with a message before it uses a wrong value. Duoryn always names the file and the line, and in a server only the request ends. *Crash* means that the program ends without a word. *Goes on* means that it continues with a wrong result.

The failed operation of the test is `renameFile`, which stops the program. One that gives a `Result`, such as `dbPut`, is not even built when nothing looks at it. The copy in the test is a list that can grow. C++ copies its elements, while C and Zig copy only the pointer to them.

We chose the list, so it favors what Duoryn was made for. Rust can also stop at an overflow with a build option. Zig passes the access to files and network on as a parameter, which makes a hidden access unusual, but nothing enforces it. Sanitizers, linters and hardened libraries find more in all of them. In Duoryn these checks are always on. A wrong formula, an endless loop or a list that grows forever go unnoticed in all five.

## How the five work inside

| | Duoryn | C | C++ | Rust | Zig |
| --- | --- | --- | --- | --- | --- |
| Memory | The compiler releases a value after its last use and counts owners where it cannot know that | By hand, with `malloc` and `free` | An object releases what it owns at the end of its block. References can stay longer | One owner for each value, and lifetimes in the source prove that nothing outlives it | By hand through an allocator, often with `defer` |
| Values | Every variable holds its own value. Copies share their memory until one of them changes | Pointers to anything | Copies, and references or pointers to anything | Moved or borrowed, with one writer or many readers | Copies, and slices or pointers to anything |
| Several requests at once | Processes behind one port. They share a store and counters, but no memory | Threads or processes, as the program does it | Threads that share all memory | Tasks on threads, and the compiler checks what they share | Threads that share all memory |
| A mistake in a request | Ends this request with the status 500 and a line in the log. A new process takes over | Can end the server, or damage it without a sign | An exception ends the request. A bad pointer can end the server, or damage it without a sign | A panic ends the task | A check that fails ends the server with a message |
| An expected failure | A `Result`, which does not compile when nothing looks at it | A return code | An exception or a return code | A `Result`, with a warning when nothing looks at it | An error, which does not compile when nothing looks at it |
| What a function may do | Stands in its declaration, such as `uses files`, and is checked through all calls | Not visible | Not visible | Not visible | Often visible, because the parameter `io` gives access to files and network |
| Machine code | A generator of its own, in two passes over the source | GCC or LLVM with decades of optimizations | GCC or LLVM with decades of optimizations | LLVM | LLVM for releases, a generator of its own for tests |
| What you install | One file of 2.3 MB | A compiler, a linker, headers and libraries | A compiler, a linker, headers and libraries | rustc, Cargo, LLVM and a linker, more than 200 MB | One folder of about 410 MB, which also builds for other systems |
| The finished program | One file that calls the kernel directly | One file and usually the C library of the system | One file and the shared libraries it uses | One file and usually the C library of the system | One file that calls the kernel directly, or uses the C library if one of its libraries asks for it |

Each of these choices has a price:

- **Memory without a collector and without lifetimes.** The memory of a service stays small and nothing pauses it. In return the program counts owners when values move through lists and records, and such loops take two to three times as long as in C.
- **Processes in place of threads.** No request can damage the memory of another one, and there are no locks. In return a cache in memory exists once for each worker, and whatever requests share goes through the store, a counter or a database.
- **A generator of its own.** One small file builds a program in 0.02 seconds, on a machine without any other tool. In return it lacks many optimizations of GCC and LLVM, and there is native code for Linux x86-64 only.

## What comes with the toolchain

*Library* means that you choose, load and update a library of somebody else.

| | Duoryn | C and C++ | Rust | Zig |
| --- | --- | --- | --- | --- |
| HTTP server | yes | library | library | yes |
| WebSocket | yes | library | library | in the server |
| HTTP client | yes, with TLS 1.3 | library | library | yes, with TLS 1.2 and 1.3 |
| TLS for incoming connections | needs a proxy | library | library | library |
| JSON to and from records | yes | library | library | yes |
| PostgreSQL | yes | library | library | library |
| A store in one file | yes | library | library | library |
| Background jobs and schedules | yes | library | library | library |
| Metrics for Prometheus | yes | library | library | library |
| Regular expressions in linear time | yes | library | library | library |
| Formatter and tests | yes | separate programs | yes | yes |
| Language server | in the same file | a separate program | a separate program | a separate program |
| Debugger with variables | no | yes | yes | yes |
| Native programs for ARM64, macOS and Windows | no | yes | yes | yes, from any system |
| Libraries of others | hardly any | the largest collection | a large collection | a small collection, and all of C |

## Speed of small programs

Median of nine runs on one processor, in milliseconds. *Checked* means that the program also stops at an overflow, as Duoryn always does. Zig's checked programs also stop at a wrong position, which Duoryn and Rust always do. They use an allocator that looks for mistakes, which costs time in `trees`.

| Program | Duoryn | C, `-O2` | C++, `-O2` | Rust | Zig | Rust, checked | Zig, checked |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `fib`, calls | 122 | 74 | 74 | 110 | 130 | 218 | 218 |
| `sieve`, bytes | 85 | 67 | 68 | 84 | 70 | 79 | 76 |
| `collatz`, whole numbers | 248 | 166 | 176 | 142 | 145 | 219 | 222 |
| `mandel`, decimals | 50 | 47 | 48 | 48 | 47 | 48 | 48 |
| `trees`, many small objects | 54 | 82 | 95 | 103 | 52 | 103 | 260 |
| `nbody`, decimals in records | 453 | 155 | 153 | 104 | 98 | 104 | 98 |
| `spectral`, decimals in lists | 321 | 246 | 247 | 246 | 244 | 251 | 253 |
| `fannkuch`, whole numbers in lists | 475 | 223 | 222 | 247 | 275 | 242 | 386 |

On average (geometric mean) Duoryn takes 1.4 times as long as C, C++ and Rust, and 1.5 times as long as Zig. Compared with the checked programs it takes 1.2 times as long as Rust and as long as Zig. It is quick where a program builds many small objects. For arithmetic in lists and records, such as `nbody` and `fannkuch`, it takes two to three times as long as C, and in `nbody` more than four times as long as Rust and Zig.

## Work of a typical service

Median in milliseconds on one processor. C++ uses glaze, OpenSSL and zlib, Rust serde_json, sha2 and flate2, Zig its standard library.

| Work | Duoryn | C++ | Rust | Zig |
| --- | ---: | ---: | ---: | ---: |
| Write 10,000 records as JSON | 1.6 | 1.2 | 1.1 | 2.3 |
| Read 10,000 records from JSON | 5.3 | 2.1 | 2.7 | 5.4 |
| Count 200,000 words in a map | 16.4 | 7.8 | 6.4 | 4.6 |
| Sort 200,000 numbers | 2.8 | 12.7 | 3.1 | 13.2 |
| Sort 10,000 records by name | 0.6 | 2.9 | 1.6 | 7.9 |
| SHA-256 of 1 MiB | 0.7 | 0.7 | 0.7 | 4.4 |
| Compress 0.9 MiB of JSON with gzip | 29.9 | 10.3 | 15.2 | 11.8 |

The compressed results have 117,725 bytes in Duoryn, 121,751 in C++, 120,068 in Rust and 125,427 in Zig. Duoryn is the quickest at sorting. To count words and to compress it takes two to four times as long as the best of the others. Zig's SHA-256 is slow here because all programs have to run on every x86-64 processor. Built for this one it takes 0.8 ms.

## The same small web service

`GET /search?q=hello` answers with a JSON object of four fields. The server has four processors, the load generator eight others. 64 clients ask again as soon as they have their answer. Latency is in microseconds.

| Server | Requests/s, connections stay open | p50 / p99 / p99.9 | Requests/s, new connection each time | p50 / p99 / p99.9 |
| --- | ---: | ---: | ---: | ---: |
| Duoryn | 200,007 | 319 / 355 / 419 | 86,067 | 710 / 854 / 941 |
| C++, Drogon | 202,801 | 288 / 744 / 785 | 44,892 | 749 / 4,661 / 5,066 |
| Rust, axum | 182,595 | 350 / 605 / 697 | 55,702 | 1,008 / 2,487 / 4,303 |
| Zig, httpz | 204,014 | 289 / 726 / 1,030 | 41,644 | 1,403 / 3,479 / 4,559 |
| C, nginx | 227,036 | 281 / 369 / 427 | 80,398 | 662 / 1,990 / 2,383 |

Each server has four workers and otherwise the defaults of its library. Only httpz gets four threads for the handlers, because it was slower with its default of 32. nginx sends the answer from its configuration, so it shows what HTTP alone costs in C. A worker of Duoryn has its own memory and waits for no other worker, which keeps the slowest answers close to the usual ones.

Memory counts the data of the processes and what the kernel holds for them, without cached files.

| Server | Start in ms | MiB after 15,000 requests | MiB with 1,000 waiting clients | Processor time in 6 idle seconds |
| --- | ---: | ---: | ---: | ---: |
| Duoryn | 2 | 0.5 | 4.8 | 0 ms |
| C++, Drogon | 16 | 1.8 | 13.5 | 3 ms |
| Rust, axum | 4 | 0.5 | 17.7 | 0 ms |
| Zig, httpz | 6 | 8.2 | 21.4 | 0 ms |
| C, nginx | 14 | 9.4 | 13.7 | 0 ms |

## From a change to a finished program

One text in the service changes, then it is checked or built again.

| | Duoryn | C++ | Rust | Zig |
| --- | ---: | ---: | ---: | ---: |
| Errors only | 0.02 s | 5.3 s | 0.20 s | 0.68 s |
| Program for tests | 0.02 s | 6.1 s | 1.4 s | 0.84 s |
| Finished program | 0.02 s | 6.7 s | 1.8 s | 19.7 s |
| Size of the program | 0.12 MB | 0.15 MB | 0.87 MB | 0.58 MB |

Duoryn has one kind of build, so its finished program is also the one for tests. The Rust service of this page uses link-time optimization across all crates, which takes 21.4 s. C++ spends most of the time on the templates of its libraries. The sizes leave out debug information. The C++ program also loads 25 MB of shared libraries.

## What Duoryn does not have

- **Other systems.** Native programs run on Linux x86-64. Elsewhere the [portable edition](../portable/README.md) runs console programs.
- **Libraries of others.** The standard library has an HTTP server and client, TLS 1.3 for outgoing connections, PostgreSQL, JSON, CSV, background jobs, schedules, metrics, compression and cryptography. You would write everything else yourself or reach it over the network.
- **Threads with shared memory.** A server runs several processes. Data that requests share belongs in a store or a database.
- **Direct access to hardware and C libraries.** Duoryn has no pointers and no way to call C, so it cannot replace C, C++, Rust or Zig in firmware, drivers or games.
- **Functions as values, and a debugger with variables.**
- **A review from outside and years of operation.** Do not use it for payments or personal data before that. The [production review](production-readiness.md) lists what is open.

## Duoryn as the target of another compiler

A compiler for another language can write Duoryn source. These properties help:

- One file builds everything, offline and in milliseconds. The same source always gives the same bytes.
- `duoryn check program.duo --all --json` gives every error with a code, the file, the line and the column.
- The result is one file of 0.1 to 0.3 MB without dependencies.
- Permissions and memory limits hold for generated code as well.

These differences need care. Refuse what does not fit while translating, and name the place in the original source. A silent difference is worse than a missing feature.

- Values are copied. Two names never share an object that changes.
- `Int` has 64 bits and stops at an overflow. For a language with one kind of number use `Float`.
- `Text` is UTF-8 and `len` counts bytes. `chars()` gives characters.
- There are no exceptions. An expected failure is a `Result`, and any other failure ends the request or the program.
- A variable that nothing uses does not compile. Start generated names with an underscore, then the compiler does not mind.

## Repeat the measurements

You need Linux, GCC with the C++ libraries, Rust with Cargo, and Zig 0.17. nginx is optional. The [description of the programs](https://github.com/duoryn/benchmarks/blob/main/benchmarks/languages/README.md) says what to install.

```sh
cd benchmarks/benchmarks/languages
DUORYN=/path/to/duoryn python3 -B run.py mistakes speed work build server memory
```
