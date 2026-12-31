---
title: gRPC and Protocol Buffers
group: Web and network
summary: Call the functions of other services with gRPC, offer your own, and read and write their messages.
module: grpc, protobuf
guide: gRPC
---

```duoryn check
use grpc
use protobuf

fn main() uses connect, files, clock, random, console {
    let shop = GrpcService { url: "http://127.0.0.1:50051" }
    let item = grpcAsk(shop, "/shop.Shop/GetItem", protoInt(1, 7))?
    for field in protoFields(item)? { print(field.number, protoReadText(field)?) }
}
```

This asks the small server [further down](#grpcMessage) for item 7 and prints `1 tea`.

With gRPC one service calls the functions of another one over the network. A file that ends in `.proto` says which functions there are and what they send. Both sides use the same file, also when they are written in different languages.

`duoryn proto shop.proto` makes a module of this file, with a record for each message and a function for each call. With it you rarely need more than `grpcAnswer` and `grpcCode` of this page. The messages travel as few bytes in the format of Protocol Buffers.

| You want | Use |
| --- | --- |
| Call a function with one message | The function that `duoryn proto` has written, or `grpcAsk` |
| Make many calls at the same time | `grpcAskAll` |
| Send or receive a stream of messages | `grpcOpen`, `grpcSend`, `grpcNext` |
| Answer calls | `grpcMessage` and `grpcAnswer` in a server with [`useHttp2`](/docs/libraries/https) |

## Call a service

### grpcAsk, grpcAskAll
Call a function of a service and wait for its answer.
Words: rpc, unary call, client, stub, channel, remote procedure call

The path has the form `/package.Service/Function`. A message is a piece of bytes. `grpcAskAll` makes any number of calls over one connection, and its results have the order of the messages.

```duoryn
use grpc
use protobuf

fn main() uses connect, files, clock, random, console {
    let there = GrpcService { url: "http://127.0.0.1:1", timeoutMillis: 2000 }
    match grpcAsk(there, "/shop.Shop/GetItem", protoInt(1, 7)) {
        Ok(answer) { print(protoFields(answer)?.len, "fields") }
        Err(reason) { print(grpcCode(reason)) }
    }
}
```

```output
UNAVAILABLE
```

```edges
uses connect, files, clock, random
let nobody = GrpcService { url: "http://127.0.0.1:1", timeoutMillis: 2000 }
> grpcAsk(nobody, "/shop.Shop/GetItem", "").isOk()
# No server answers at this address.
= false
> grpcAskAll(nobody, "/shop.Shop/GetItem", []).len
= 0
> grpcAskAll(nobody, "/shop.Shop/GetItem", ["", ""]).map(answer => answer.isOk())
= [false,false]
> grpcAsk(GrpcService { url: "shop" }, "/shop.Shop/GetItem", "").isOk()
= false
> grpcAsk("http://127.0.0.1:1", "/shop.Shop/GetItem", "")
x E206  wrong arguments to grpcAsk: got (Text, Text, Bytes), it is declared as fn grpcAsk(service: GrpcService, path: Text, message: Bytes) -> Result<Bytes>
```

### grpcCode
Get the name of the error in front of a reason.
Words: status, status code, error, not found, unavailable

Every error of this module begins with a name of gRPC, such as `NOT_FOUND`, `INVALID_ARGUMENT` or `UNAVAILABLE`.

```duoryn
use grpc

fn main() {
    print(grpcCode("NOT_FOUND: there is no item 7"))
    print(grpcCode("the disk is full"))
}
```

```output
NOT_FOUND
UNKNOWN
```

```edges
> grpcCode("UNAVAILABLE: connection refused")
= "UNAVAILABLE"
> grpcCode("")
= "UNKNOWN"
> grpcCode("OK: all is well")
# This is no error.
= "UNKNOWN"
> grpcCode("not_found: there is no item 7")
= "UNKNOWN"
> grpcCode("NOT_FOUND")
# The colon belongs to it.
= "NOT_FOUND"
> grpcCode(5)
x E206  wrong arguments to grpcCode: got (Int), it is declared as fn grpcCode(reason: Text) -> Text, intText(n) makes a Text
```

### grpcOpen, grpcSend, grpcFinish, grpcNext, grpcCancel
Make a call with a stream of messages.
Words: streaming, server stream, client stream, bidirectional, cancel

Each function gives the call back, and you go on with that one. `grpcFinish` says that you send nothing more. `grpcNext` waits for the next message, and `over` tells that there is no more. `grpcCancel` gives the call up.

```duoryn check
use grpc
use protobuf

fn main() uses connect, files, clock, random, console {
    let there = GrpcService { url: "http://127.0.0.1:50051" }
    var call = grpcOpen(there, "/shop.Shop/Watch")?
    call = grpcFinish(grpcSend(call, protoInt(1, 7))?)?
    while true {
        call = grpcNext(call, 5000)?
        if call.over { break }
        match call.message {
            Some(data) { print(data.len, "bytes") }
            None { print("nothing for five seconds") }
        }
    }
}
```

`grpcSend` and `grpcNext` can take turns as you like, so both sides can talk at the same time.

```edges
uses connect, files, clock, random
> grpcOpen(GrpcService { url: "http://127.0.0.1:1", timeoutMillis: 2000 }, "/shop.Shop/Watch").isOk()
= false
> grpcSend("call", "")
x E206  wrong arguments to grpcSend: got (Text, Bytes), it is declared as fn grpcSend(call: GrpcCall, message: Bytes) -> Result<GrpcCall>
> grpcFinish("call")
x E206  wrong arguments to grpcFinish: got (Text), it is declared as fn grpcFinish(call: GrpcCall) -> Result<GrpcCall>
> grpcNext("call", 1000)
x E206  wrong arguments to grpcNext: got (Text, Int), it is declared as fn grpcNext(given: GrpcCall, millis: Int) -> Result<GrpcCall>
> grpcCancel("call")
x E206  wrong arguments to grpcCancel: got (Text), it is declared as fn grpcCancel(call: GrpcCall)
```

## Answer calls

### grpcMessage, grpcAnswer
Read the message of a call, and answer it with one message or an error.
Words: server, service, handler, status, implement

The server is a usual one with [`useHttp2`](/docs/libraries/https). `grpcAnswer` takes a `Result`, so an error of your function goes to the caller.

```duoryn check
use grpc
use http
use http2
use protobuf

fn itemFor(req: Request) -> Result<Bytes> uses net {
    let fields = protoFields(grpcMessage(req)?)?
    if fields.len == 0 { return Err("INVALID_ARGUMENT: which item?") }
    return Ok(protoText(1, "tea"))
}

fn handle(req: Request) -> Response uses net, console {
    if req.path == "/shop.Shop/GetItem" { return grpcAnswer(itemFor(req)) }
    return grpcAnswer(Err("UNIMPLEMENTED: " + req.path))
}

fn main() uses net, connect, clock, files, random, console {
    listen(50051)?
    useHttp2(2)
    serveHttp(handle, 8)
}
```

An error that begins with no name of gRPC may tell something about the inside of your server. The caller then only gets `UNKNOWN`, and the server prints the real reason for you.

```edges
> grpcMessage("tea")
x E206  wrong arguments to grpcMessage: got (Text), it is declared as fn grpcMessage(req: Request) -> Result<Bytes>
> grpcAnswer("tea")
# An answer is a Result: Ok(bytes) or Err(reason).
x E206  wrong arguments to grpcAnswer: got (Text), it is declared as fn grpcAnswer(result: Result<Bytes>) -> Response
```

### grpcStart, grpcReply, grpcEnd
Answer with a stream of messages.
Words: server streaming, stream response, push

`grpcReply` is `false` when the caller has gone. The handler returns what `grpcEnd` gives.

```duoryn check
use grpc
use http
use http2
use protobuf

fn handle(req: Request) -> Response uses net, console {
    if req.path != "/shop.Shop/Watch" { return grpcAnswer(Err("UNIMPLEMENTED: " + req.path)) }
    if grpcStart() {
        for name in ["tea", "coffee"] { if !grpcReply(protoText(2, name)) { break } }
    }
    return grpcEnd(Ok(true))
}

fn main() uses net, connect, clock, files, random, console {
    listen(50051)?
    useHttp2(2)
    serveHttp(handle, 8)
}
```

```edges
> grpcReply(5)
x E206  wrong arguments to grpcReply: got (Int), it is declared as fn grpcReply(message: Bytes) -> Bool
> grpcEnd(true)
x E206  wrong arguments to grpcEnd: got (Bool), it is declared as fn grpcEnd(result: Result<Bool>) -> Response, wrap the value in Ok(...)
```

### grpcReceive
Read a stream of messages from the caller.
Words: client streaming, stream request, upload

It gives `None` behind the last message. For these paths `bodyInParts` has to be true, so that the handler begins before all messages are there. The first value is how many bytes a message may have, the second one the longest time to wait.

```duoryn check
use grpc
use http
use http2
use protobuf

fn count() -> Result<Bytes> uses net {
    var n = 0
    while true {
        match grpcReceive(65536, 10000)? {
            Some(_message) { n += 1 }
            None { return Ok(protoInt(1, n)) }
        }
    }
}

fn handle(_req: Request) -> Response uses net, console { return grpcAnswer(count()) }

fn main() uses net, connect, clock, files, random, console {
    listen(50051)?
    bodyInParts(req => req.path == "/shop.Shop/Count")
    useHttp2(2)
    serveHttp(handle, 8)
}
```

```edges
> grpcReceive("65536", 10000)
x E206  wrong arguments to grpcReceive: got (Text, Int), it is declared as fn grpcReceive(most: Int, timeoutMillis: Int) -> Result<Option<Bytes>>, parseInt(text) reads a number
```

## Write a message by hand

You need this chapter only without `duoryn proto`. A message is a row of fields. Each one has a number from the `.proto` file and a value, and the name of the field is not sent at all.

### protoInt, protoBool, protoDouble, protoFloat, protoText, protoBytes, protoMessage
Write one field of a message.
Words: protobuf, protocol buffers, serialize, encode, varint, field

The first value is the number of the field. Join the fields with `+`. As the format says, nothing is written for 0, `false` and an empty text, because the reader takes these for a field that is missing.

```duoryn
use crypto
use protobuf

fn main() {
    let price = protoInt(1, 350) + protoText(2, "EUR")
    let item = protoInt(1, 7) + protoText(2, "tea") + protoMessage(3, price)
    print(hexText(item))
}
```

```output
080712037465611a0808de021203455552
```

```edges
use crypto
> hexText(protoInt(1, 150))
= "089601"
> protoInt(1, 0).len
= 0
> protoInt(1, -1).len
# A negative number takes ten bytes, sint64 with protoZigzag takes fewer.
= 11
> hexText(protoBool(3, true))
= "1801"
> protoBool(3, false).len
= 0
> protoText(2, "").len
= 0
> protoMessage(2, "").len
# A message is written also when it is empty.
= 2
> protoDouble(1, 2.5).len
= 9
> protoFloat(1, 2.5).len
= 5
> protoBytes(1, "tea") == protoText(1, "tea")
= true
> protoInt("1", 5)
x E206  wrong arguments to protoInt: got (Text, Int), it is declared as fn protoInt(number: Int, value: Int) -> Bytes, parseInt(text) reads a number
```

### protoKey, protoNumber, protoZigzag, protoFixed, protoSized
Write the pieces that a field consists of.
Words: tag, wire type, varint, zigzag, sint32, sint64, fixed32, fixed64, packed

`protoKey` is what stands in front of a value: the number of the field and its kind, which is 0 for a number, 1 for 8 bytes, 2 for data with a length and 5 for 4 bytes. This makes a packed list and a field with the type `sint64`.

```duoryn
use crypto
use protobuf

fn main() {
    var values = bytes(0)
    for n in [3, 270, 86942] { values += protoNumber(n) }
    print(hexText(protoKey(4, 2) + protoSized(values)))
    print(hexText(protoKey(5, 0) + protoNumber(protoZigzag(-2))))
}
```

```output
2206038e029ea705
2803
```

```edges
use crypto
> hexText(protoNumber(1))
= "01"
> hexText(protoNumber(300))
= "ac02"
> protoNumber(-1).len
= 10
> [0, -1, 1, -2].map(protoZigzag)
= [0,1,2,3]
> hexText(protoFixed(1, 4))
= "01000000"
> protoFixed(1, 8).len
= 8
> hexText(protoSized("tea"))
= "03746561"
> hexText(protoKey(1, 0))
= "08"
```

## Read a message by hand

### protoFields
Take a message apart into its fields.
Words: parse, decode, deserialize, unmarshal, unknown fields

Each field has its `number` and its `kind`. The functions `protoRead...` below give the value. Damaged data is an error.

```duoryn
use protobuf

fn main() {
    let item = protoInt(1, 7) + protoText(2, "tea") + protoText(3, "hot") + protoText(3, "green")
    for field in protoFields(item)? {
        match field.number {
            1 { print("id", protoReadInt(field)?) }
            2 { print("name", protoReadText(field)?) }
            else { print("tag", protoReadText(field)?) }
        }
    }
}
```

```output
id 7
name tea
tag hot
tag green
```

```edges
> protoFields("")?.len
= 0
> protoFields(protoInt(1, 7))?[0].number
= 1
> protoFields("tea").isOk()
= false
> protoFields(protoText(2, "tea").slice(0, 3)).isOk()
# The end is missing.
= false
> protoFields(5)
x E206  wrong arguments to protoFields: got (Int), it is declared as fn protoFields(data: Bytes) -> Result<List<ProtoField>>
```

### protoReadInt, protoReadInt32, protoReadUint32, protoReadSigned, protoReadBool
Read a field that holds a number.
Words: int32, int64, uint32, uint64, sint32, sint64, bool, enum, varint

Take the one for the type in the `.proto` file: `protoReadInt` for `int64`, `uint64` and an enum, `protoReadSigned` for `sint32` and `sint64`.

```duoryn
use protobuf

fn main() {
    let fields = protoFields(protoInt(1, 42) + protoInt(2, protoZigzag(-5)) + protoBool(3, true))?
    print(protoReadInt(fields[0])?)
    print(protoReadSigned(fields[1])?)
    print(protoReadBool(fields[2])?)
}
```

```output
42
-5
true
```

```edges
let number = protoFields(protoInt(1, 7))?[0]
let word = protoFields(protoText(1, "tea"))?[0]
> protoReadInt32(number)
= Ok(7)
> protoReadUint32(protoFields(protoInt(1, -1))?[0])
= Ok(4294967295)
> protoReadInt(protoFields(protoInt(1, -1))?[0])
= Ok(-1)
> protoReadInt(word)
= Err("the field 1 has another type")
> protoReadBool(number)
# Every number but 0 is true.
= Ok(true)
```

### protoReadFixed64, protoReadFixed32, protoReadSfixed32, protoReadDouble, protoReadFloat
Read a field with exactly four or eight bytes.
Words: fixed32, fixed64, sfixed32, sfixed64, double, float

`protoReadFixed64` is for `fixed64` and `sfixed64`.

```duoryn
use protobuf

fn main() {
    let fields = protoFields(protoDouble(1, 2.5) + protoKey(2, 5) + protoFixed(7, 4))?
    print(protoReadDouble(fields[0])?)
    print(protoReadFixed32(fields[1])?)
}
```

```output
2.5
7
```

```edges
let four = protoFields(protoKey(1, 5) + protoFixed(-1, 4))?[0]
let eight = protoFields(protoKey(1, 1) + protoFixed(-1, 8))?[0]
> protoReadFixed32(four)
= Ok(4294967295)
> protoReadSfixed32(four)
= Ok(-1)
> protoReadFixed64(eight)
= Ok(-1)
> protoReadFixed64(four)
= Err("the field 1 has another type")
> protoReadFloat(protoFields(protoFloat(1, 0.5))?[0])
= Ok(0.5)
> protoReadDouble(protoFields(protoInt(1, 5))?[0])
= Err("the field 1 has another type")
```

### protoReadText, protoReadBytes
Read a field that holds a text, bytes or another message.
Words: string, bytes, nested message, submessage

A message inside of a message is bytes. Give them to `protoFields` again.

```duoryn
use protobuf

fn main() {
    let item = protoText(2, "tea") + protoMessage(3, protoInt(1, 350))
    let fields = protoFields(item)?
    print(protoReadText(fields[0])?)
    let price = protoFields(protoReadBytes(fields[1])?)?
    print(protoReadInt(price[0])?)
}
```

```output
tea
350
```

```edges
use crypto
> protoReadText(protoFields(protoText(1, "tea"))?[0])
= Ok("tea")
> protoReadText(protoFields(protoInt(1, 7))?[0])
= Err("the field 1 has another type")
> protoReadText(protoFields(protoBytes(1, fromHex("ff")?))?[0]).isOk()
# These bytes are no text.
= false
> protoReadBytes(protoFields(protoInt(1, 7))?[0]).isOk()
= false
```

### protoUnpacked
Read a list of numbers that stands in one field.
Words: repeated, packed, list, array

Several texts with the same number are simply several fields. Numbers usually stand together in one. The second value is the kind of a single number: 0, 1 or 5.

```duoryn
use protobuf

fn main() {
    var values = bytes(0)
    for n in [3, 270, 86942] { values += protoNumber(n) }
    let field = protoFields(protoKey(4, 2) + protoSized(values))?[0]
    for one in protoUnpacked(field, 0)? { print(protoReadInt(one)?) }
}
```

```output
3
270
86942
```

```edges
> protoUnpacked(protoFields(protoInt(1, 7))?[0], 0)?.len
# A single number is a list with one item.
= 1
> protoUnpacked(protoFields(protoKey(1, 2) + protoSized(bytes(8)))?[0], 5)?.len
= 2
> protoUnpacked(protoFields(protoKey(1, 2) + protoSized(bytes(7)))?[0], 5).isOk()
= false
```
