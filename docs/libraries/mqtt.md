---
title: MQTT
group: Web and network
summary: Send and receive the messages of devices, sensors and other programs through a server for MQTT.
module: mqtt
guide: MQTT
---

With MQTT, small messages go through a server in the middle. Each message has a topic such as `house/kitchen/heat`. Whoever has asked for this topic gets it, and the sender does not need to know who that is. Sensors, machines and smart homes work this way.

You need a server for it, such as Mosquitto. Every example here expects one.

| You want | Use |
| --- | --- |
| Send a message now and then, for example from a web server | `mqttSend` |
| Receive messages | `mqttOpen`, `mqttListen`, then `mqttNext` again and again |
| Send very many messages | `mqttOpen`, then `mqttPublish` |

How sure do you want to be that a message arrives? That is its `quality`. With 0 it can get lost, with 1 it arrives at least once, and with 2 exactly once as long as the connection stands.

## Send a message

### mqttSend
Send messages without looking after a connection.
Words: publish, broker, iot, mosquitto, topic, qos, sensor

The connections stay open for the next call, and all workers of a server share them. The call comes back when the server has confirmed the messages with the quality 1 or 2.

```duoryn check
use mqtt

fn main() uses connect, files, clock, random, console {
    let server = MqttServer { url: "mqtt://127.0.0.1:1883" }
    mqttSend(server, [MqttMessage { topic: "house/door", data: "open", quality: 1 }])?
    print("the server has it")
}
```

With `retained: true` the server keeps the message, and everybody who asks for the topic later gets it at once. That is good for a state such as `open`.

```edges
uses connect, files, clock, random
let nobody = MqttServer { url: "mqtt://127.0.0.1:1", timeoutMillis: 2000 }
let door = MqttMessage { topic: "house/door", data: "open" }
> mqttSend(nobody, [door])
# No server answers at this address.
= Err("connection refused: 127.0.0.1:1")
> mqttSend(MqttServer { url: "http://127.0.0.1" }, [door])
= Err("expected a URL that starts with mqtt:// or mqtts://, found \"http:\"")
> mqttSend(nobody, [MqttMessage { topic: "house/+", data: "open" }])
# `+` and `#` are only for listening.
= Err("expected the topic of a message without + and #, up to 65535 bytes, found \"house/+\"")
> mqttSend(nobody, [MqttMessage { topic: "", data: "open" }])
= Err("expected the topic of a message without + and #, up to 65535 bytes, found \"\"")
> mqttSend(nobody, [MqttMessage { topic: "house/door", data: "open", quality: 3 }])
x E501  nothing uses door, delete this line, or call it _door when only the work matters
> mqttSend(nobody, door)
x E206  wrong arguments to mqttSend: got (MqttServer, MqttMessage), it is declared as fn mqttSend(server: MqttServer, messages: List<MqttMessage>) -> Result<Bool>
```

## Listen

### mqttOpen, mqttListen, mqttLeave
Open a connection and say which topics you want to hear.
Words: connect, subscribe, unsubscribe, wildcard, client id, session

`+` stands for one part of a topic and `#` at the end for all the rest: `house/+/heat` is the heat of every room, `house/#` everything in the house. The last value of `mqttListen` is the best quality in which you want the messages.

```duoryn check
use mqtt

fn main() uses connect, files, clock, random, console {
    let server = MqttServer { url: "mqtt://127.0.0.1:1883", name: "heating", keepsSeconds: 3600 }
    var client = mqttListen(mqttOpen(server)?, ["house/+/heat"], 1)?
    client = mqttNext(client, 10000)?
    match client.message {
        Some(message) { print(message.topic, lossyText(message.data)) }
        None { print("nothing for ten seconds") }
    }
    client = mqttLeave(client, ["house/+/heat"])?
    mqttClose(client)?
}
```

Go on with the client that comes back from each call, as in `client = mqttListen(client, ...)?`. With `keepsSeconds` the server keeps the messages while a program with this `name` is away. Every program needs a name of its own.

```edges
uses connect, files, clock, random
> mqttOpen(MqttServer { url: "mqtt://127.0.0.1:1", timeoutMillis: 2000 }).isOk()
= false
> mqttOpen(MqttServer { url: "127.0.0.1:1883" }).isOk()
# The address starts with mqtt:// or mqtts://.
= false
> mqttOpen(MqttServer { url: "mqtt://127.0.0.1:1", version: 3 }).isOk()
= false
> mqttOpen(MqttServer { url: "mqtt://127.0.0.1:1", timeoutMillis: 0 }).isOk()
= false
```

### mqttNext
Wait for the next message.
Words: receive, on message, subscribe, poll, loop

The message stands in `message`, or `None` when the time is over. A message counts as received when you ask for the next one. If your program ends before that, the server sends it again to the same name.

```duoryn check
use mqtt

fn main() uses connect, files, clock, random, console {
    var client = mqttListen(mqttOpen(MqttServer { url: "mqtt://127.0.0.1:1883" })?, ["house/#"], 1)?
    while true {
        client = mqttNext(client, 10000)?
        match client.message {
            Some(message) { print(message.topic, lossyText(message.data)) }
            None {}
        }
    }
}
```

Call it more often than every `alive` seconds, which are 60, because it also tells the server that your program is still there. An error means that the connection has ended. Then open a new one, as the example at the end of this page does.

```edges
> mqttNext("client", 1000)
# It takes the client that mqttOpen has given.
x E206  wrong arguments to mqttNext: got (Text, Int), it is declared as fn mqttNext(client: MqttClient, millis: Int) -> Result<MqttClient>
```

### mqttPublish
Send many messages over an open connection.
Words: publish, batch, fast, qos

They arrive in their order. After an error nobody knows which of them have arrived.

```duoryn check
use mqtt

fn main() uses connect, files, clock, random, console {
    var client = mqttOpen(MqttServer { url: "mqtt://127.0.0.1:1883" })?
    var values = emptyList<MqttMessage>()
    for n in 0..100 { values.push(MqttMessage { topic: "sensor/7", data: intText(n), quality: 1 }) }
    client = mqttPublish(client, values)?
    mqttClose(client)?
    print("all sent")
}
```

```edges
> mqttPublish("client", [])
x E206  wrong arguments to mqttPublish: got (Text, List<MqttMessage>), it is declared as fn mqttPublish(client: MqttClient, messages: List<MqttMessage>) -> Result<MqttClient>
```

### mqttClose
Say goodbye and close the connection.
Words: disconnect, farewell, last will

The last message then counts as received. When a program ends without this call, the server publishes the `farewell` that stands in its `MqttServer`, so others learn that it is gone.

```duoryn check
use mqtt

fn main() uses connect, files, clock, random {
    let gone = MqttMessage { topic: "state/heating", data: "gone", retained: true }
    let client = mqttOpen(MqttServer { url: "mqtt://127.0.0.1:1883", farewell: Some(gone) })?
    mqttClose(client)?
}
```

```edges
> mqttClose("client")
x E206  wrong arguments to mqttClose: got (Text), it is declared as fn mqttClose(client: MqttClient) -> Result<Bool>
```
