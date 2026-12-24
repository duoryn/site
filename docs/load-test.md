## A day under load

Two servers with eight workers each get valid, damaged, slow and aborted requests, uploads, streams and WebSocket messages for 24 hours. Every answer is compared with the expected one. In the second server workers are killed at random moments. A client may then lose its request, but no confirmed write may be lost and nobody may wait for nothing. A third program kills servers that work on background jobs and checks that every job is done exactly once.

**The test of 0.5.1 is still running.** It started on 24 December 2026 at 10:59 UTC and ends on 25 December. This page then shows the result of the whole day. The table has the state at 13:37 UTC.

| State on 24 December | Nobody killed, 2:00 hours | Workers killed, 2:36 hours |
| --- | ---: | ---: |
| Requests answered | 8,744,100 | 11,095,434 |
| Workers killed on purpose | 0 | 53,609 |
| Confirmed writes to the store | 244,744 | 307,468 |
| Wrong answers and lost writes | 0 | 0 |
| Too much memory at rest | No | No |

**The same test found two faults in 0.5.0, and 0.5.1 repairs both.** The server with killed workers was stopped after 2 hours and 34 minutes, because its processes held 5.0 MiB of memory at rest where 4.4 MiB are allowed. Answers and stored data stayed right. We recommend 0.5.1 for every server.

- **The supervisor lost memory when a worker died.** It wrote a line that says why the worker ended and did not release the text of this line. The memory of a server whose workers crash or are killed again and again grew until its next start.
- **An idle worker could keep free memory.** If a request released large blocks as its very last step, the worker could overlook them and keep up to 64 MiB until a later request made it look again.

