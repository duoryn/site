## A day under load

Two servers with eight workers each get valid, damaged, slow and aborted requests, uploads, streams and WebSocket messages for 24 hours. Every answer is compared with the expected one. In the second server workers are killed at random moments. A client may then lose its request, but no confirmed write may be lost and nobody may wait for nothing. A third program kills servers that work on background jobs and checks that every job is done exactly once.

**The server of 0.5.1 with killed workers passed the whole day.** It answered 113 million requests and lost 492,776 workers, without a wrong answer or a lost write. The background jobs passed too: their programs were killed 1.6 million times, and no job was lost or done in a wrong way.

**The server where nobody is killed stopped after 5 hours and 33 minutes.** One slow WebSocket client lost its connection without a close frame, and the test allows no such case. Every answer was right and no confirmed write was lost. Version 0.6.0 repairs this.

**0.6.0 is in the same test now.** Its two servers started on 25 December 2026. After 9 hours they had answered 89 million requests, and 193,823 workers had been killed, without a problem. The calm server has passed the point where 0.5.1 stopped. The test goes on until both have run for 24 hours.

**0.7.0 runs beside it.** One of its servers speaks TLS, the other one listens on a local socket and loses workers all the time. The second one started on 25 December 2026 at 16:34 UTC. The one with TLS started again at 17:55 UTC, because the tester had thrown away an answer that it had received. Both run for 24 hours. Their compiler differs from the released one only in the permissions of built programs and in how a server takes its port.

**0.8.0 joined them** on 25 December 2026 at 21:05 UTC, with the released compiler. In one server nobody is killed, and the other one speaks TLS and loses workers all the time.

| 0.5.1 | Nobody killed, 5:33 hours | Workers killed, 24 hours |
| --- | ---: | ---: |
| Requests answered | 24,208,369 | 113,379,106 |
| Workers killed on purpose | 0 | 492,776 |
| Confirmed writes to the store | 676,514 | 3,146,109 |
| Wrong answers and lost writes | 0 | 0 |

0.5.2 repairs faults of memory and ran under the same load for minutes, not for a day.

**The same test found two faults in 0.5.0, and 0.5.1 repairs both.** The server with killed workers was stopped after 2 hours and 34 minutes, because its processes held 5.0 MiB of memory at rest where 4.4 MiB are allowed. Answers and stored data stayed right. We recommend 0.8.0 for every server.

- **The supervisor lost memory when a worker died.** It wrote a line that says why the worker ended and did not release the text of this line. The memory of a server whose workers crash or are killed again and again grew until its next start.
- **An idle worker could keep free memory.** If a request released large blocks as its very last step, the worker could overlook them and keep up to 64 MiB until a later request made it look again.

