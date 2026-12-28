---
title: Metrics and logs
group: Web and network
summary: See what your server does: requests, times, errors and your own totals.
module: metrics
---

```duoryn check
use http
use metrics

fn handle(request: Request) -> Response uses clock, net, console {
    if request.path == "/metrics" { return Response { contentType: metricsType(), body: metricsText() } }
    let started = monotonicNanos()
    let answer = Response { body: "hello" }
    observeRequest(request.method, "/hello", answer.status, started)
    logRequest(request, answer.status, started, false)
    return answer
}

fn main() uses clock, net, console {
    listen(8080)?
    serveHttp(handle, 4)
}
```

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

```edges
uses clock, net, console
let started = monotonicNanos()
> observeRequest("GET", "/tea", 200, started)
  readCounters()[0]
= "http_requests_total{method=\"GET\",route=\"/tea\",status=\"200\"} 1"
> observeRequest("BREW", "/tea", 200, started)
  readCounters()[0]
# An unknown method counts as `other`, so strangers cannot fill the memory with new names.
= "http_requests_total{method=\"other\",route=\"/tea\",status=\"200\"} 1"
> observeRequest("get", "/tea", 200, started)
  readCounters()[0]
# Methods have capital letters.
= "http_requests_total{method=\"other\",route=\"/tea\",status=\"200\"} 1"
> observeRequest("GET", "", 0, started)
  readCounters()[0]
# Nobody checks the route and the status.
= "http_requests_total{method=\"GET\",route=\"\",status=\"0\"} 1"
> observeRequest("GET", "/tea", 200, started)
  observeRequest("GET", "/tea", 404, started)
  readCounters().filter(line => line.startsWith("http_requests_total")).len
# Every status has a line of its own.
= 2
> observeRequest("GET", "/tea", "200", started)
x E206  wrong arguments to observeRequest: got (Text, Text, Text, Int), it is declared as fn observeRequest(method: Text, route: Text, status: Int, started: Int), parseInt(text) reads a number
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

```edges
uses clock, net, console
let started = monotonicNanos()
> observe("query_seconds", "", started)
  metricsText().lines().filter(line => line.contains("_count"))
= ["query_seconds_count 1"]
> observe("query-seconds", "", started)
  metricsText().lines().filter(line => line.contains("_count"))
# Characters that a name cannot have become `_`.
= ["query_seconds_count 1"]
> observe("query_seconds", "", started + 9000000000)
  metricsText().lines().filter(line => line.contains("_sum"))
# A start in the future counts as no time at all.
= ["query_seconds_sum 0.000000000"]
> observe("query_seconds", "", 0)
  metricsText().lines().filter(line => line.contains("le=\"10\""))
# With 0 as the start, the time since the start of the computer counts.
= ["query_seconds_bucket{le=\"10\"} 0"]
> observe("x".repeat(300), "", started)
  readCounters().len
# A name that is too long is left out without an error.
= 0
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

```edges
> metricLabel("tea")
= "\"tea\""
> metricLabel("")
= "\"\""
> metricLabel("a\"b")
= "\"a\\\"b\""
> metricLabel("a\\b")
= "\"a\\\\b\""
> metricLabel("a\nb")
# A line end becomes a blank.
= "\"a b\""
> metricLabel("ä 😀")
= "\"ä 😀\""
> metricLabel(7)
x E206  wrong arguments to metricLabel: got (Int), it is declared as fn metricLabel(value: Text) -> Text, intText(n) makes a Text
> "size=" + metricLabel(intText(7))
= "size=\"7\""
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

```edges
uses net, console
> metricsText()
# Outside of a server and without totals there is nothing to show.
= ""
> addCounter("visits_total", 0)
  metricsText()
= "# TYPE visits_total counter\nvisits_total 0\n"
> addCounter("visits_total", 2)
  addCounter("visits_total", -5)
  metricsText()
# A total can go down, but a name with `_total` should not.
= "# TYPE visits_total counter\nvisits_total -3\n"
> addCounter("open_tables", 3)
  metricsText()
# A name without `_total` at its end becomes a `gauge`.
= "# TYPE open_tables gauge\nopen_tables 3\n"
> addCounter("tea-sold", 3)
  metricsText()
= "# TYPE tea_sold gauge\ntea_sold 3\n"
> addCounter("1st", 3)
  metricsText()
= "# TYPE _st gauge\n_st 3\n"
> addCounter("", 3)
  metricsText()
= ""
> metricsType()
= "text/plain; version=0.0.4; charset=utf-8"
```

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

With `true` and several addresses in the header, the last one counts, since your own proxy has added it. If the header is missing, the address of the connection stands in the line. Outside of a server, as in a test, the client is empty.
