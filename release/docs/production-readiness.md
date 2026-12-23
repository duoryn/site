# Production readiness of 0.4.1

Checked on 23 December 2026 with the compiler of the release, SHA-256 `fd622bca54ae8d35851f6599dad8b222dc2eb30d3eebf384556cb070210f97bf`, on Linux x86-64 with 4 KiB pages.

## Decision

**Duoryn 0.4.1 is ready for real trials with internal services and tools. It is not ready for payments, personal data or programs of strangers.** All faults that we know of are fixed, and the tests below find no new ones. What is missing is a review by somebody outside of the project and experience from real operation. Tests cannot replace either.

| Use | With 0.4.1 |
| --- | --- |
| Command-line tools and jobs on Linux x86-64 | Yes |
| Internal services behind a proxy, with a backup of their data | Yes, as a trial that somebody watches |
| The target of another compiler, or programs that an assistant writes and a person checks | Yes, for the same kinds of programs |
| Payments, personal data, or a server that is open to the internet without a proxy | Not yet |
| Programs of people that you do not trust | No. The compiler checks permissions, but they are no sandbox. |
| Native programs for ARM64, macOS or Windows | No. The portable edition runs console programs there. |

## What has been tested

| Question | How it was tested | What it does not show |
| --- | --- | --- |
| Does the compiler reproduce itself? | Three builds in a row starting with the archived 0.4.0 give the same bytes as the file in the repository. GitHub repeats this for every change. | Whether the first compiler can be trusted |
| Does it translate correctly? | 148 application tests, and twelve random testers that compare whole programs with a model in Python. More than 520,000 random programs gave no wrong result. The testers found all 15 faults that we built into the compiler on purpose. | Programs unlike those that the testers write |
| Does it refuse what it should? | Fifteen typical mistakes, see [the comparison](comparison.md#what-happens-to-a-mistake). Testers damage real programs at random and compare all commands and the language server with each other. | Wrong formulas, endless loops and lists that grow forever |
| Does a server keep answering? | Two servers under load run for 24 hours, one of them with workers that are killed all the time. After 4 hours they had answered 57 million requests and lost 93,699 workers without a problem. [Open points](../PENDING.md) says how far they are. Every answer is checked. Requests are split, damaged, slow or broken off, and workers are killed at random. | A public network, and services with real users |
| Does a store keep what it has confirmed? | 20,077 confirmed writes from workers of which 213 were killed, none lost. The cleaning of a store was interrupted or failed at each of 54 system calls, 149 times in all. 28,000 random stores were compared with a model after every step. | A power failure, and disks that report errors |
| Do jobs run, and run again after a crash? | Processes, whole servers and PostgreSQL were killed at random. A log proves that no job was lost, came back after its end or ran twice at the same time. | Several machines with clocks that differ |
| Is the connection to other servers safe? | Published vectors for every cipher and curve, 50,733 random inputs compared with Python and OpenSSL, altered handshakes, records and certificates, and trials with OpenSSL, nginx and PostgreSQL 18. | Nobody outside of the project has reviewed the TLS client and its machine code. |
| Is it fast enough? | [The comparison](comparison.md) with C, C++, Rust and Zig on one machine | Other processors, and your program |
| Does the portable edition work? | GitHub runs it on Linux, macOS and Windows, each on x86-64 and ARM64. | Anything but console programs |

The testers are in `tests/` and run with new random numbers for every change on GitHub. [Tests under load](server-trials.md#tests-under-load) says how to run them.

## Before you run a service

1. Put a proxy such as nginx in front, for TLS and for limits on clients. [Services on Linux](server-trials.md) has files for nginx, systemd and a container.
2. Give the service a user of its own, a folder of its own, and limits for memory and processes.
3. Copy its store regularly with `duoryn db backup`, and check the copy with `duoryn db verify`. Keep a copy on another machine.
4. Answer a health check, publish `metricsText()` on a path that only the collector can reach, and write a log line for each request.
5. Keep the compiler that built the program, and its SHA-256, together with the program.
6. Handlers must tolerate a repeated request. A worker can die after its work and before its answer.
7. Run `duoryn test` and `duoryn lint` before each delivery.

## Limits

- Native programs need Linux on x86-64 with 4 KiB pages. They are loaded at fixed addresses.
- A worker handles one request at a time in a process of its own. Workers share a store, counters and connections, but no memory.
- Incoming TLS, TLS 1.2, client certificates and the check for revoked certificates need a gateway.
- A store holds up to 256 MiB of current data on a local file system. Larger data and several machines need PostgreSQL.
- The memory of a program is what the compiler can prove plus what the program keeps. Shared parts and unpredictable indexes can hold a whole buffer. Set a limit in the operating system as well.
- `peak` limits the memory that the program requests, not its code, its stack and the buffers of the kernel.
- The compiler, its proofs and the runtime have no formal verification.

[Open points](../PENDING.md) lists what is missing and when it is done. The [audit of the internal version 0.4.1-rc.1](https://github.com/duoryn/duoryn/blob/0d6e6e799a862a08bac05779dde23263db2ebd80/docs/production-readiness.md) with all its findings stays in the history of the repository.
