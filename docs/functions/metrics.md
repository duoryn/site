---
title: Logs and metrics
group: Web and network
summary: See what your server does: requests, times, errors and your own totals.
module: metrics
---

A log has one line for each request. Metrics are totals, such as the number of requests and how long they took. A monitoring program fetches them every few seconds and draws charts or warns you.

`started` in these functions is always a value of `monotonicNanos()`, taken when the work began.

## Count requests

### observeRequest
Count a request and how long it took.
Words: request metrics, latency, duration, http_requests_total, monitoring

Call it at the end of your handler. The second value names the kind of page, such as `"/orders/:id"`, and not the real path: every new name takes memory until the server ends.

```duoryn
use http
use metrics

fn handle(req: Request) -> Response uses clock, net {
    let started = monotonicNanos()
    let answer = Response { body: "order " + req.path.slice(8) }
    observeRequest(req.method, "/orders/:id", answer.status, started)
    return answer
}

fn main() uses clock, net, console {
    print(handle(Request { path: "/orders/17" }).body.asText())
    print(handle(Request { path: "/orders/18" }).body.asText())
    for line in readCounters() { if line.startsWith("http_requests_total") { print(line) } }
}
```

```output
order 17
order 18
http_requests_total{method="GET",route="/orders/:id",status="200"} 2
```

### observe
Measure how long a part of your program takes, such as a query.
Words: histogram, timer, measure, stopwatch, latency, duration

The result is a histogram: it says how many calls took up to 1 ms, up to 5 ms and so on. End the name with `_seconds`. The second value holds labels, which tell similar times apart, or is empty.

```duoryn
use http
use metrics

fn main() uses clock, net, console {
    for table in ["orders", "orders", "cups"] {
        let started = monotonicNanos()
        observe("query_seconds", "table=" + metricLabel(table), started)
    }
    for line in metricsText().split("\n") { if line.startsWith("query_seconds_count") { print(line) } }
}
```

```output
query_seconds_count{table="cups"} 1
query_seconds_count{table="orders"} 2
```

### metricLabel
Put a text between quotes, so that it can be the value of a label.
Words: escape label, quotes, label value, tag

```duoryn
use http
use metrics

fn main() uses net, console {
    addCounter("sold_total{item=" + metricLabel("cup \"Ada\"") + "}", 3)
    print(readCounters()[0])
}
```

```output
sold_total{item="cup \"Ada\""} 3
```

## Show the numbers

### metricsText, metricsType
Answer a monitoring program with all totals.
Words: prometheus, grafana, /metrics, scrape, export, monitoring, openmetrics

`metricsText` is the page and `metricsType` its content type. It has your totals from `addCounter`, the times from `observe` and the state of the server.

```duoryn
use http
use metrics

fn handle(req: Request) -> Response uses net {
    if req.path == "/metrics" { return Response { contentType: metricsType(), body: metricsText() } }
    addCounter("visits_total", 1)
    return Response { body: "Welcome" }
}

fn main() uses net, console {
    print(handle(Request { path: "/" }).body.asText())
    let page = handle(Request { path: "/metrics" })
    print(page.contentType)
    print(page.body.asText())
}
```

```output
Welcome
text/plain; version=0.0.4; charset=utf-8
# TYPE visits_total counter
visits_total 1

```

Everybody who can open this page sees your numbers, so do not make it public.

## Write a log

### logRequest
Write one line about a request, with the time, the client, the path and the status.
Words: access log, logging, json log, request log, stderr

The line goes to standard error, not to the answer. The last value is `true` when a proxy stands in front of your server. The client then comes from the header that the proxy adds. Without a proxy leave it `false`, because everybody can send this header.

```duoryn check
use http
use metrics

fn handle(req: Request) -> Response uses clock, net, console {
    let started = monotonicNanos()
    let answer = Response { body: "Welcome\n" }
    logRequest(req, answer.status, started, false)
    return answer
}

fn main() uses clock, net, console {
    listen(8080)?
    serveHttp(handle, 4)
}
```

```text
$ curl http://localhost:8080/tea
Welcome
```

The terminal of the server then shows a line such as this one:

```text
{"time":"2026-12-25T23:28:09.926Z","client":"127.0.0.1","method":"GET","path":"/tea","status":200,"millis":0.008}
```

What stands behind the `?` of an address is left out, because it can hold secrets.
