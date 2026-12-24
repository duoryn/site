## A day under load

**This test found a fault in 0.5.0.** It started on 24 December 2026 at 07:16 UTC with the compiler of this release and should take 24 hours. The server with killed workers was stopped after 2 hours and 34 minutes, because its processes held 5.0 MiB of memory at rest where 4.4 MiB are allowed. The other server is still running.

| State on 24 December | Without interference, after 2:37 hours | With killed workers, after 2:34 hours |
| --- | ---: | ---: |
| Requests answered | 11,206,010 | 11,102,192 |
| Workers killed on purpose | 0 | 52,957 |
| Confirmed writes to the store | 314,162 | 307,207 |
| Wrong answers and lost writes | 0 | 0 |
| Too much memory at rest | No | **Yes** |

**What happens:** a worker gives free memory back to the system when it has nothing to do. If a request releases large blocks as its very last step, the worker can overlook them. It then keeps up to 64 MiB until a later request makes it look again. Answers and stored data stay right, and the memory does not grow without end. Until the repair is released, plan 64 MiB more for each worker of a service that works with large blocks.

Two servers with eight workers each get valid, damaged, slow and aborted requests, uploads, streams and WebSocket messages. Every answer is compared with the expected one. In the second server workers are killed at random moments. A client may then lose its request, but no confirmed write may be lost and nobody may wait for nothing. A third program kills servers that work on background jobs and checks that every job is done exactly once.

