## A day under load

**This test found two faults in 0.5.0.** It started on 24 December 2026 at 07:16 UTC with the compiler of this release and should take 24 hours. The server with killed workers was stopped after 2 hours and 34 minutes, because its processes held 5.0 MiB of memory at rest where 4.4 MiB are allowed. The other server ran without a problem until we ended it to work on the repair.

| State on 24 December | Without interference, after 2:53 hours | With killed workers, after 2:34 hours |
| --- | ---: | ---: |
| Requests answered | 12,327,446 | 11,102,192 |
| Workers killed on purpose | 0 | 52,957 |
| Confirmed writes to the store | 345,626 | 307,207 |
| Wrong answers and lost writes | 0 | 0 |
| Too much memory at rest | No | **Yes** |

**The supervisor loses memory when a worker dies.** It writes a line that says why the worker ended and does not release the text of this line, which costs about 170 bytes each time. This is what stopped the test. A server whose workers never crash and are never killed is not affected. Otherwise the memory grows until the server is started again.

**An idle worker can keep free memory.** If a request releases large blocks as its very last step, the worker can overlook them. It then keeps up to 64 MiB until a later request makes it look again. Until the repair is released, plan 64 MiB more for each worker of a service that works with large blocks.

Answers and stored data stay right in both cases. On this page we first named only the second fault and said that the memory does not grow without end. That was wrong for the first one.

Two servers with eight workers each get valid, damaged, slow and aborted requests, uploads, streams and WebSocket messages. Every answer is compared with the expected one. In the second server workers are killed at random moments. A client may then lose its request, but no confirmed write may be lost and nobody may wait for nothing. A third program kills servers that work on background jobs and checks that every job is done exactly once.

