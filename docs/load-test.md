## A day under load

Two servers with eight workers each get valid, damaged, slow and aborted requests, uploads, streams and WebSocket messages for 24 hours. Every answer is compared with the expected one. In the second server workers are killed at random moments. A client may then lose its request, but no confirmed write may be lost and nobody may wait for nothing. A third program kills servers that work on background jobs and checks that every job is done exactly once.

**0.6.0 passed the whole day, with both servers.** Together they answered 195 million requests, and 506,002 workers were killed. There was no wrong answer, no confirmed write was lost, and nobody waited for nothing. The test ended on 26 December 2026.

| 0.6.0 | Nobody killed, 24 hours | Workers killed, 24 hours |
| --- | ---: | ---: |
| Requests answered | 97,616,453 | 97,444,811 |
| WebSocket messages | 48,710,265 | 48,570,852 |
| Workers killed on purpose | 0 | 506,002 |
| Confirmed writes to the store | 2,739,980 | 2,704,612 |
| Wrong answers and lost writes | 0 | 0 |

**0.7.0 passed the day with killed workers.** The server on a local socket answered 109,727,355 requests, lost 495,378 workers and confirmed 3,067,436 writes, without a wrong answer or a lost write. The test ended on 26 December 2026 at 16:34 UTC. It ran a build from shortly before the release. The published 0.7.0 differs from it in the start of a server, which waits up to a second for a port or socket that is still in use, and in one check for sandboxes. The code that answers requests is the same.

**0.8.0 passed the whole day, with both servers.** Here the server with killed workers spoke TLS. The two answered 104 million requests, and 471,608 workers were killed. There was no wrong answer, and no confirmed write was lost. The test ended on 26 December 2026 at 21:05 UTC and ran the compiler as it was published.

| 0.8.0 | Nobody killed, 24 hours | Workers killed, with TLS, 24 hours |
| --- | ---: | ---: |
| Requests answered | 89,087,678 | 15,123,526 |
| WebSocket messages | 44,420,247 | 7,544,028 |
| Workers killed on purpose | 0 | 471,608 |
| Confirmed writes to the store | 2,499,532 | 418,287 |
| Wrong answers and lost writes | 0 | 0 |

**0.9.0 passed the whole day, with both servers.** The server with killed workers spoke TLS again. The two answered 129 million requests, and 496,014 workers were killed. There was no wrong answer, and no confirmed write was lost. The test ended on 27 December 2026 at 02:14 UTC and ran the compiler as it was published.

| 0.9.0 | Nobody killed, 24 hours | Workers killed, with TLS, 24 hours |
| --- | ---: | ---: |
| Requests answered | 94,148,825 | 35,411,580 |
| WebSocket messages | 46,908,234 | 17,644,860 |
| Workers killed on purpose | 0 | 496,014 |
| Confirmed writes to the store | 2,638,814 | 977,099 |
| Wrong answers and lost writes | 0 | 0 |

**0.10.0 passed the whole day, with both servers.** The server with killed workers spoke TLS. The two answered 128 million requests, and 496,103 workers were killed. There was no wrong answer, and no confirmed write was lost. The test ended on 27 December 2026 at 11:18 UTC and ran the compiler as it was published.

| 0.10.0 | Nobody killed, 24 hours | Workers killed, with TLS, 24 hours |
| --- | ---: | ---: |
| Requests answered | 92,981,354 | 34,873,622 |
| WebSocket messages | 46,361,137 | 17,390,851 |
| Workers killed on purpose | 0 | 496,103 |
| Confirmed writes to the store | 2,607,534 | 960,867 |
| Wrong answers and lost writes | 0 | 0 |

**0.11.1 passed the whole day, with both servers.** The server with killed workers spoke TLS. The two answered 112 million requests, and 492,420 workers were killed. There was no wrong answer, no confirmed write was lost, and at the end no file or connection of a killed worker was still open. The test ended on 27 December 2026 at 23:37 UTC and ran the compiler as it was published.

| 0.11.1 | Nobody killed, 24 hours | Workers killed, with TLS, 24 hours |
| --- | ---: | ---: |
| Requests answered | 81,784,934 | 30,110,891 |
| WebSocket messages | 40,707,045 | 15,003,732 |
| Workers killed on purpose | 0 | 492,420 |
| Confirmed writes to the store | 2,290,559 | 827,331 |
| Wrong answers and lost writes | 0 | 0 |

**0.12.0 passed the whole day, with both servers.** The server with killed workers spoke TLS. The two answered 105 million requests, and 490,446 workers were killed. There was no wrong answer, and no confirmed write was lost. The test ended on 28 December 2026 at 04:27 UTC and ran the compiler as it was published.

| 0.12.0 | Nobody killed, 24 hours | Workers killed, with TLS, 24 hours |
| --- | ---: | ---: |
| Requests answered | 76,849,908 | 27,994,665 |
| WebSocket messages | 38,326,668 | 13,965,909 |
| Workers killed on purpose | 0 | 490,446 |
| Confirmed writes to the store | 2,154,169 | 766,418 |
| Wrong answers and lost writes | 0 | 0 |

**0.13.0 passed the whole day, with both servers.** The server with killed workers spoke TLS. The two answered 104 million requests, and 490,164 workers were killed. There was no wrong answer, and no confirmed write was lost. The test ended on 28 December 2026 at 07:23 UTC and ran the compiler as it was published.

| 0.13.0 | Nobody killed, 24 hours | Workers killed, with TLS, 24 hours |
| --- | ---: | ---: |
| Requests answered | 75,972,599 | 27,779,818 |
| WebSocket messages | 37,884,939 | 13,825,090 |
| Workers killed on purpose | 0 | 490,164 |
| Confirmed writes to the store | 2,129,657 | 761,454 |
| Wrong answers and lost writes | 0 | 0 |

**0.15.0 passed the whole day, with both servers.** All requests to the first server went through a second Duoryn server, and both servers spoke TLS. They answered 58 million requests, and 477,503 workers were killed. There was no wrong answer, and no confirmed write was lost. The test ended on 28 December 2026 at 17:23 UTC and ran the compiler as it was published.

| 0.15.0 | Behind a second server, 24 hours | Workers killed, 24 hours |
| --- | ---: | ---: |
| Requests answered | 28,796,907 | 29,358,435 |
| WebSocket messages | 14,335,841 | 14,645,116 |
| Workers killed on purpose | 0 | 477,503 |
| Confirmed writes to the store | 816,545 | 678,798 |
| Wrong answers and lost writes | 0 | 0 |

**0.16.0 passed the whole day, with both servers.** All requests to the first server went through a second Duoryn server, and both servers spoke TLS. They answered 64 million requests, and 479,567 workers were killed. There was no wrong answer, and no confirmed write was lost. The test ended on 28 December 2026 at 23:08 UTC and ran the compiler as it was published.

| 0.16.0 | Behind a second server, 24 hours | Workers killed, 24 hours |
| --- | ---: | ---: |
| Requests answered | 31,729,798 | 32,344,030 |
| WebSocket messages | 15,783,566 | 16,120,094 |
| Workers killed on purpose | 0 | 479,567 |
| Confirmed writes to the store | 899,573 | 751,707 |
| Wrong answers and lost writes | 0 | 0 |

**0.17.0 passed the whole day, with both servers.** All requests to the first server went through a second Duoryn server, and both servers spoke TLS. They answered 75 million requests, and 482,248 workers were killed. There was no wrong answer, and no confirmed write was lost. The test ended on 29 December 2026 at 14:22 UTC and ran the compiler as it was published.

| 0.17.0 | Behind a second server, 24 hours | Workers killed, 24 hours |
| --- | ---: | ---: |
| Requests answered | 36,529,051 | 38,711,165 |
| WebSocket messages | 18,220,147 | 19,325,445 |
| Workers killed on purpose | 0 | 482,248 |
| Confirmed writes to the store | 1,036,670 | 908,143 |
| Wrong answers and lost writes | 0 | 0 |

**0.18.0 passed the whole day, with both servers.** All requests to the first server went through a second Duoryn server, and both servers spoke TLS. They answered 80 million requests, and 482,289 workers were killed. There was no wrong answer, and no confirmed write was lost. The test ended on 29 December 2026 at 19:38 UTC and ran the compiler as it was published.

| 0.18.0 | Behind a second server, 24 hours | Workers killed, 24 hours |
| --- | ---: | ---: |
| Requests answered | 38,540,688 | 41,366,900 |
| WebSocket messages | 19,154,390 | 20,620,673 |
| Workers killed on purpose | 0 | 482,289 |
| Confirmed writes to the store | 1,089,600 | 973,430 |
| Wrong answers and lost writes | 0 | 0 |

A server behind a second one answers fewer requests, because each passes through two servers and TLS twice.

**The test of 0.14.0 does not count.** It was stopped after 23 minutes, because one client got no answer for 10 seconds and the server then ended the connection. The cause was the tester. It sent more than a megabyte of further requests while the server was still sending a large answer. Linux can then throw away the message that the client has room again, and both sides wait for ever. The same happens with plain connections without Duoryn. Browsers do not send like this. The tester now holds further requests back, and 20 repetitions of this case have passed.

**0.11.1 repairs what these tests showed about open files.** About once in 4,000 kills, a worker died at the very moment in which it opened or closed a file or a pipe, and that stayed open until the next start of the server. The test allowed that up to now. It allows nothing of this kind any more.

Two other servers of 0.7.0, in which nobody is killed, were stopped by mistakes of the tester: it threw away an answer that it had received, and on the busy machine it stood still for up to 3.3 seconds and then missed answers. The second one, with TLS, had run for 5 hours and 54 minutes until then. We count neither of them as passed. The tester is repaired since 0.9.0.

**In 0.5.1 only the server with killed workers passed the whole day.** It answered 113 million requests and lost 492,776 workers, without a wrong answer or a lost write. The background jobs passed too: their programs were killed 1.6 million times, and no job was lost or done in a wrong way. The server where nobody is killed stopped after 5 hours and 33 minutes. One slow WebSocket client lost its connection without a close frame, and the test allows no such case. Every answer was right and no confirmed write was lost. Version 0.6.0 repairs this.

0.5.2 repairs faults of memory and ran under the same load for minutes, not for a day.

**The same test found two faults in 0.5.0, and 0.5.1 repairs both.** The server with killed workers was stopped after 2 hours and 34 minutes, because its processes held 5.0 MiB of memory at rest where 4.4 MiB are allowed. Answers and stored data stayed right. We recommend the newest version for every server.

- **The supervisor lost memory when a worker died.** It wrote a line that says why the worker ended and did not release the text of this line. The memory of a server whose workers crash or are killed again and again grew until its next start.
- **An idle worker could keep free memory.** If a request released large blocks as its very last step, the worker could overlook them and keep up to 64 MiB until a later request made it look again.

