## A day under load

**This test is still running.** It started on 24 December 2026 at 07:16 UTC with the compiler of this release and takes 24 hours. The result will stand here.

| State after 40 minutes | Without interference | With killed workers |
| --- | ---: | ---: |
| Requests answered | 2,705,171 | 2,712,876 |
| Workers killed on purpose | 0 | 13,832 |
| Confirmed writes to the store | 75,756 | 74,606 |
| Wrong answers, lost writes and other problems | 0 | 0 |

Two servers with eight workers each get valid, damaged, slow and aborted requests, uploads, streams and WebSocket messages. Every answer is compared with the expected one. In the second server workers are killed at random moments. A client may then lose its request, but no confirmed write may be lost and nobody may wait for nothing. A third program kills servers that work on background jobs and checks that every job is done exactly once.

