---
title: Kafka
group: Databases and storage
summary: Send records to Kafka and share the work on them between several programs.
module: kafka
guide: Kafka
---

Kafka is a server, or a group of servers, that keeps long lists of records. A list is called a topic, such as `orders`. Programs add records at the end, and others read them in the same order, now or days later. A record stays there after it was read, so several programs can do different things with it.

A topic consists of parts, called partitions. Records with the same key go to the same partition and stay in their order. Programs with the same group name share the partitions, so the work gets done faster.

Every example needs a running server.

## Send

### kafkaSend
Send records and wait until they are safe.
Words: producer, produce, publish, topic, partition, event, stream, message queue

It comes back when every server that keeps a copy has the records. The result has them again, now with `partition` and `offset`, their place in the topic.

```duoryn check
use kafka

fn main() uses connect, files, clock, random, console {
    let server = Kafka { servers: "127.0.0.1:9092" }
    let order = KafkaRecord { topic: "orders", key: Some("ada"), value: "2 x tea" }
    let sent = kafkaSend(server, [order])?
    print(sent[0].partition, sent[0].offset)
}
```

An error says how many of the records are stored. After a time-out nobody knows about the others, and the module does not send them again by itself.

```edges
uses connect, files, clock, random
let nobody = Kafka { servers: "127.0.0.1:1", timeoutMillis: 2000 }
let order = KafkaRecord { topic: "orders", value: "2 x tea" }
> kafkaSend(nobody, []).isOk()
= true
> kafkaSend(nobody, [order]).isOk()
# No server answers at this address.
= false
> kafkaSend(Kafka { servers: "" }, [order]).isOk()
= false
> kafkaSend(nobody, [KafkaRecord { topic: "" }]).isOk()
= false
> kafkaSend(nobody, order)
x E206  wrong arguments to kafkaSend: got (Kafka, KafkaRecord), it is declared as fn kafkaSend(server: Kafka, records: List<KafkaRecord>) -> Result<List<KafkaRecord>>
```

## Read

### kafkaListen, kafkaNext
Join a group and read the records of its topics.
Words: consumer, consume, subscribe, poll, consumer group, commit, offset

Start the same program several times, and each one gets a share of the partitions. When one ends, the others take over its share. With `""` as the group a program reads everything for itself.

```duoryn check
use kafka

fn main() uses connect, files, clock, random, console {
    var reader = kafkaListen(Kafka { servers: "127.0.0.1:9092" }, "billing", ["orders"])?
    while true {
        reader = kafkaNext(reader, 1000)?
        for order in reader.records { print(tryText(order.value)?, order.partition, order.offset) }
    }
}
```

`kafkaNext` waits up to so many milliseconds, and then `records` may be empty. The records of the call before count as done now. When a program ends in the middle, another one gets these records again, so **a record can come twice, but none is left out**. Work that must not happen twice needs a mark, for example a table with a unique column.

Go on with the reader that comes back, and call it again within `awayMillis`, which are 45 seconds. Otherwise the group gives the share to others.

```edges
uses connect, files, clock, random
let nobody = Kafka { servers: "127.0.0.1:1", timeoutMillis: 2000 }
> kafkaListen(nobody, "billing", ["orders"]).isOk()
= false
> kafkaListen(nobody, "billing", []).isOk()
= false
> kafkaListen(nobody, "billing", "orders")
x E206  wrong arguments to kafkaListen: got (Kafka, Text, Text), it is declared as fn kafkaListen(server: Kafka, group: Text, topics: List<Text>) -> Result<KafkaReader>
> kafkaNext("reader", 1000)
x E206  wrong arguments to kafkaNext: got (Text, Int), it is declared as fn kafkaNext(reader: KafkaReader, millis: Int) -> Result<KafkaReader>
```

### kafkaFrom
Go on at another record.
Words: seek, offset, rewind, replay, exactly once

This is for a program that writes down its place itself, for example in the same database transaction as its results. Then each record counts exactly once there.

```duoryn check
use kafka

fn main() uses connect, files, clock, random, console {
    var reader = kafkaListen(Kafka { servers: "127.0.0.1:9092" }, "", ["orders"])?
    reader = kafkaFrom(reader, "orders", 0, 1200)?
    reader = kafkaNext(reader, 1000)?
    for order in reader.records { print(order.offset) }
}
```

```edges
> kafkaFrom("reader", "orders", 0, 1200)
x E206  wrong arguments to kafkaFrom: got (Text, Text, Int, Int), it is declared as fn kafkaFrom(reader: KafkaReader, topic: Text, partition: Int, offset: Int) -> Result<KafkaReader>
```

### kafkaClose
Leave the group.
Words: close, leave group, shutdown

The last records count as done, and the others of the group get the share at once. Without this call they wait until `awayMillis` is over.

```duoryn check
use kafka

fn main() uses connect, files, clock, random {
    var reader = kafkaListen(Kafka { servers: "127.0.0.1:9092" }, "billing", ["orders"])?
    reader = kafkaNext(reader, 1000)?
    kafkaClose(reader)?
}
```

```edges
> kafkaClose("reader")
x E206  wrong arguments to kafkaClose: got (Text), it is declared as fn kafkaClose(reader: KafkaReader) -> Result<Bool>
```
