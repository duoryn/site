---
title: Talk to the Linux desktop
group: Desktop
summary: Ask services of a Linux desktop, hear what they tell, and let other programs call yours, over D-Bus.
module: dbus
---

```duoryn check
use dbus

fn main() uses clock, connect, console, env, files, workspace {
    let bus = openBus("")?
    let call = BusCall { to: "org.freedesktop.DBus", path: "/", of: "org.freedesktop.DBus", name: "ListNames" }
    let said = askBus(bus, call, 5000)?
    for name in busItemsOf(said[0]) { print(busTextOf(name)) }
    closeBus(bus)
}
```

D-Bus is how the programs and services of a Linux desktop talk to each other. A program connects to a bus and can then call every other one that is there. This one asks the bus itself who is connected, and prints their names.

There are two buses. That of the user has the programs of the desktop, such as the player for music. That of the system has services such as the battery and the network.

| You want | Use |
| --- | --- |
| The bus of the user | `openBus("")?` |
| The bus of the system | `openBus("system")?` |
| Call something and get its answer | `askBus(bus, BusCall { ... }, 5000)?` |
| Hear when something happens | `hearBus(bus, rule)?` and then `busNews(bus, 60000)?` |
| Be called by others | `nameOnBus(bus, "org.example.Notes")?` and then `busNews` |
| A text, a number or a list from a value | `busTextOf(value)`, `busNumberOf(value)`, `busItemsOf(value)` |

For some things you need no bus. `noticeOutside` of the module [ui](/docs/libraries/ui) shows a notice of the desktop, and `barIcon` puts a picture into its bar.

The module works on Linux only. Messages of more than 16 MiB are refused, and files cannot be handed over.

## Names on the bus

A call needs four names. This is how they belong together in a call for the charge of the battery:

| In `BusCall` | What it is | Here |
| --- | --- | --- |
| `to` | The program | `org.freedesktop.UPower` |
| `path` | A thing in this program | `/org/freedesktop/UPower/devices/DisplayDevice` |
| `of` | What this thing can do, a group of functions | `org.freedesktop.DBus.Properties` |
| `name` | The function | `Get` |

The documents of a service list its names. You can also look on your own computer. `busctl` belongs to systemd, which most systems have:

```text
$ busctl --user list
$ busctl tree org.freedesktop.UPower
$ busctl introspect org.freedesktop.UPower /org/freedesktop/UPower/devices/DisplayDevice
```

## Connect

### openBus
Connect to the bus of the user, to that of the system, or to one at an address.
Words: dbus, d-bus, session bus, system bus, sd_bus_open, dbus_bus_get, QDBusConnection, g_bus_get, zbus, connect

`""` is the bus of the user and `"system"` that of the whole computer. Everything else is an address, such as `"unix:path=/run/user/1000/bus"`. Where no desktop runs, as on many servers, there is no bus of the user, and the result is an error.

```duoryn check
use dbus

fn main() uses clock, connect, console, env, files, workspace {
    match openBus("") {
        Ok(bus) { print("connected as", bus.name) }
        Err(reason) { print(reason) }
    }
}
```

`bus.name` is the name that the bus has given to this program, such as `:1.42`. It is another one at every start.

```edges
uses clock, connect, env, files, workspace
> openBus("unix:path=/no/such/bus")?.name
! no bus at "unix:path=/no/such/bus": no socket at this path
> openBus("tcp:host=localhost")?.name
! expected the address of a bus such as unix:path=/run/user/1000/bus, found "tcp:host=localhost"
```

### joinBus, userNumber
Connect from a part of the program that may not read files.
Words: permissions, sandbox, uid, getuid, user id, bus address

`openBus` reads the address and the number of the user from the system, so it needs the permissions `env` and `files`. With `joinBus` you read both at the start of the program and hand them on.

```duoryn check
use dbus

fn greet(place: Text, user: Text) -> Result<Text> uses clock, connect, workspace {
    let bus = joinBus(place, user)?
    let name = bus.name
    closeBus(bus)
    return Ok(name)
}

fn main() uses clock, connect, console, env, files, workspace {
    print(greet(environment("DBUS_SESSION_BUS_ADDRESS")?, userNumber())?)
}
```

The address has to be complete. `""` and `"system"` work in `openBus` only.

```edges
uses clock, connect, workspace
> joinBus("", "1000")?.name
! expected the address of a bus such as unix:path=/run/user/1000/bus, found ""
> joinBus("system", "1000")?.name
! expected the address of a bus such as unix:path=/run/user/1000/bus, found "system"
```

### closeBus
End the connection. The names of this program on the bus are free again.
Words: disconnect, dbus_connection_close, sd_bus_unref, quit

The end of the program does the same. The function gives `false` when the connection was closed before.

```duoryn check
use dbus

fn main() uses clock, connect, console, env, files, workspace {
    let bus = openBus("")?
    print(closeBus(bus), closeBus(bus))
}
```

## Call others

### askBus
Call a function of another program and wait for its answer.
Words: method call, dbus-send, gdbus call, busctl call, QDBusInterface, sd_bus_call_method, g_dbus_connection_call, rpc, battery, upower

The last value is how many milliseconds to wait at most. The answer is a list, because a function can give several values. When the other program says no, or does not exist, its reason is the error.

```duoryn check
use dbus

fn main() uses clock, connect, console, env, files, workspace {
    let bus = openBus("system")?
    let said = askBus(bus, BusCall {
        to: "org.freedesktop.UPower",
        path: "/org/freedesktop/UPower/devices/DisplayDevice",
        of: "org.freedesktop.DBus.Properties",
        name: "Get",
        values: [busText("org.freedesktop.UPower.Device"), busText("Percentage")]
    }, 5000)?
    print("charged to", realOf(said[0]), "percent")
}

fn realOf(value: BusValue) -> Float {
    return match value {
        Real(x) { x }
        Any(inner) { realOf(inner) }
        else { 0.0 }
    }
}
```

`values` are what the function wants, in its order and with exactly its types. See [Values](#about-values) for them. Most services keep their facts in the same way: `Get` of `org.freedesktop.DBus.Properties` with two texts gives one of them, and `GetAll` with one text gives all.

What others send while you wait is not lost. `busNews` has it.

### tellBus
Call a function of another program without waiting for it.
Words: fire and forget, no reply, NO_REPLY_EXPECTED, asynchronous call, play pause, mpris, media player

Nobody tells you whether it has worked. Use it for things like this one, which stops the music or lets it go on:

```duoryn check
use dbus

fn main() uses clock, connect, console, env, files, workspace {
    let bus = openBus("")?
    let all = askBus(bus, BusCall { to: "org.freedesktop.DBus", path: "/", of: "org.freedesktop.DBus", name: "ListNames" }, 5000)?
    for one in busItemsOf(all[0]) {
        let player = busTextOf(one)
        if player.startsWith("org.mpris.MediaPlayer2.") {
            print(player)
            tellBus(bus, BusCall { to: player, path: "/org/mpris/MediaPlayer2", of: "org.mpris.MediaPlayer2.Player", name: "PlayPause" })?
        }
    }
}
```

## Hear what happens

### hearBus
Say which signals you want to hear.
Words: signal, subscribe, AddMatch, match rule, listen, event, QDBusConnection connect, sd_bus_match_signal, suspend, sleep

A signal tells everybody that something has happened. Without `hearBus` none of them comes. The rule is a text with a name and a value for each thing that has to fit:

| In the rule | What has to fit |
| --- | --- |
| `type='signal'` | It is a signal |
| `sender='org.freedesktop.login1'` | Who sends it |
| `interface='org.freedesktop.login1.Manager'` | The group, as `of` in a call |
| `member='PrepareForSleep'` | Its name |
| `path='/org/freedesktop/login1'` | The thing it comes from |

This program tells when the computer goes to sleep and when it wakes up:

```duoryn check
use dbus

fn main() uses clock, connect, console, env, files, workspace {
    let bus = openBus("system")?
    hearBus(bus, "type='signal',interface='org.freedesktop.login1.Manager',member='PrepareForSleep'")?
    while true {
        for one in busNews(bus, 60000)? {
            if one.name == "PrepareForSleep" { print(if busNumberOf(one.values[0]) == 1 { "good night" } else { "good morning" }) }
        }
    }
}
```

You can call it several times, for several rules.

### busNews
Get the signals and calls that have come, or wait for the next one.
Words: event loop, dispatch, dbus_connection_dispatch, sd_bus_process, sd_bus_wait, receive, message loop, poll

Without any it waits up to so many milliseconds and then gives an empty list. With 0 it never waits. There is no number for as long as it takes, so call it again in a loop.

```duoryn check
use dbus

fn main() uses clock, connect, console, env, files, workspace {
    let bus = openBus("")?
    hearBus(bus, "type='signal',member='NameOwnerChanged'")?
    while true {
        for one in busNews(bus, 60000)? {
            match one.kind {
                // The name, who had it and who has it now
                Signal { if one.name == "NameOwnerChanged" { print(one.values.map(v => busTextOf(v)).join(" | ")) } }
                Call { answerBus(bus, one, Err("nothing to call here"))? }
                else {}
            }
        }
    }
}
```

Each one is a `BusMessage`: `kind` is a signal or a call, `name` what it is called, `of` and `path` where it belongs to, `from` who has sent it, and `values` what it brings. Look at `name` before you take something from `values`, because the bus sends signals of its own too.

When the bus closes the connection or sends something broken, the result is an error, and the connection is gone. Open a new one then.

A program with a window of its own waits for both at once with `waitBeside` of the module [window](/docs/libraries/window#waitBeside).

## Be called by others

### nameOnBus
Take a name, under which other programs can call this one.
Words: RequestName, own name, register service, well-known name, QDBusConnection registerService, sd_bus_request_name, export, server, single instance

It gives `false` when another program has this name already. A name has at least two parts with a dot between them. Begin with a domain that belongs to you, as in `org.example.Notes`.

```duoryn check
use dbus

fn main() uses clock, connect, console, env, files, workspace {
    let bus = openBus("")?
    if !nameOnBus(bus, "org.example.Notes")? {
        print("the program runs already")
        return
    }
    var notes = emptyList<Text>()
    while true {
        for one in busNews(bus, 60000)? {
            if one.kind != BusKind.Call { continue }
            match one.name {
                "Add" {
                    if one.values.len == 1 {
                        notes.push(busTextOf(one.values[0]))
                        answerBus(bus, one, Ok([busInt(notes.len)]))?
                    } else { answerBus(bus, one, Err("Add wants one text"))? }
                }
                "All" { answerBus(bus, one, Ok([BusValue.List("s", notes.map(n => busText(n)))]))? }
                else { answerBus(bus, one, Err("there is no " + one.name))? }
            }
        }
    }
}
```

Every other program can now call it:

```text
$ busctl --user call org.example.Notes / org.example.Notes Add s "buy tea"
i 1
$ busctl --user call org.example.Notes / org.example.Notes All
as 1 "buy tea"
```

On the bus of the system a program may take a name only when the files of the system allow it.

### answerBus
Give the answer to a call that came with `busNews`.
Words: reply, method return, return value, error reply, g_dbus_method_invocation_return_value, sd_bus_reply_method_return

`Ok` with the values is the answer, and `Ok([])` says that it is done. `Err` with a text tells the other side what is wrong. Answer every call, or the other program waits until its time is over. When it does not wait for an answer, this does nothing.

```duoryn check
use dbus
use time

fn main() uses clock, connect, console, env, files, workspace {
    let bus = openBus("")?
    print(nameOnBus(bus, "org.example.Clock")?)
    while true {
        for one in busNews(bus, 60000)? {
            if one.name == "Now" { answerBus(bus, one, Ok([busText(isoTime(unixMillis()))]))? } else { answerBus(bus, one, Err("only Now"))? }
        }
    }
}
```

Somebody can send anything to your program. Look at `one.values.len` before you take a value, and do not trust what stands in it.

### signalBus
Tell everybody who listens that something has happened.
Words: emit signal, broadcast, publish, g_dbus_connection_emit_signal, sd_bus_emit_signal, notify others

The values are the path of the thing, the group, the name of the signal and what it brings.

```duoryn check
use dbus

fn main() uses clock, connect, console, env, files, workspace {
    let bus = openBus("")?
    print(nameOnBus(bus, "org.example.Oven")?)
    for degrees in [50, 100, 150, 200] {
        signalBus(bus, "/org/example/Oven", "org.example.Oven", "Warm", [busInt(degrees)])?
        sleepMillis(1000)
    }
}
```

Others hear it with a rule such as `type='signal',interface='org.example.Oven'`.

## Values

Every value on the bus has an exact type, and a letter stands for it. `busctl introspect` shows these letters for each function:

| Letter | Type | In Duoryn |
| --- | --- | --- |
| `s` | A text | `busText("tea")` |
| `i`, `u` | A whole number with 32 bits, with and without a sign | `busInt(-5)`, `busWord(5)` |
| `y`, `n`, `q`, `x`, `t` | 8 bits, 16 with and without a sign, 64 with and without one | `BusValue.Number("y", 5)` |
| `d` | A number with a point | `BusValue.Real(0.5)` |
| `b` | Yes or no | `BusValue.Truth(true)` |
| `o`, `g` | The path of a thing, and a type | `BusValue.Words("o", "/org/example")` |
| `as` | A list, here of texts | `BusValue.List("s", [busText("a"), busText("b")])` |
| `(si)` | A group of different values | `BusValue.Group([busText("a"), busInt(1)])` |
| `a{sv}` | A table with names and values of any type | `BusValue.List("{sv}", [BusValue.Pair(busText("a"), BusValue.Any(busInt(1)))])` |
| `v` | A value that brings its type along | `BusValue.Any(busInt(1))` |

An empty list needs its type too: `BusValue.List("s", [])`.

### busText, busInt, busWord
Make a value for a call from a text or a whole number.
Words: string, int32, uint32, dbus types, GVariant, g_variant_new, QVariant, dbus_message_append_args

`busInt` has the type `i` and `busWord` the type `u`, which has no numbers below zero. Others refuse a number of the wrong type, so look at the letter that the function wants.

```duoryn
use dbus

fn main() {
    for value in [busText("tea"), busInt(-5), busWord(5)] { print(busType(value), busTextOf(value), busNumberOf(value)) }
}
```

```output
s tea 0
i  -5
u  5
```

```edges
> busType(busInt(5))
= "i"
> busType(busWord(5))
= "u"
> busInt(-5) == BusValue.Number("i", -5)
= true
```

A number that is too large for its type stops the program when it is sent.

### busType
Get the letters for the type of a value.
Words: signature, type string, g_variant_get_type_string, inspect, debug

```duoryn
use dbus

fn main() {
    let options = BusValue.List("{sv}", [BusValue.Pair(busText("loud"), BusValue.Any(BusValue.Truth(true)))])
    print(busType(options))
    print(busType(BusValue.Group([busText("a"), busInt(1)])))
}
```

```output
a{sv}
(si)
```

```edges
> busType(BusValue.Any(busText("a")))
= "v"
> busType(BusValue.List("s", []))
= "as"
> busType(BusValue.Real(1.5))
= "d"
> busType(BusValue.Group([]))
= "()"
```

### busTextOf, busNumberOf, busItemsOf
Get a text, a whole number or the items of a list out of a value.
Words: unpack, g_variant_get, QDBusReply, read value, variant, parse reply, dictionary

They also look into `Any`. Of a value of another kind you get `""`, 0 or an empty list, so a wrong answer does not stop the program. `busNumberOf` gives 1 and 0 for yes and no.

```duoryn
use dbus

fn main() {
    // As `GetAll` gives it: a table with names
    let facts = BusValue.List("{sv}", [BusValue.Pair(busText("Title"), BusValue.Any(busText("Mail"))), BusValue.Pair(busText("Unread"), BusValue.Any(busWord(3)))])
    for fact in busItemsOf(facts) {
        match fact {
            Pair(key, value) {
                match busTextOf(key) {
                    "Title" { print("title", busTextOf(value)) }
                    "Unread" { print("unread", busNumberOf(value)) }
                    else {}
                }
            }
            else {}
        }
    }
}
```

```output
title Mail
unread 3
```

For a number with a point write a `match` as in the example of `askBus`.

```edges
> busTextOf(BusValue.Any(busText("tea")))
= "tea"
> busTextOf(busInt(5))
= ""
> busNumberOf(BusValue.Truth(true))
= 1
> busNumberOf(BusValue.Real(2.5))
# Only whole numbers
= 0
> busNumberOf(busText("5"))
= 0
> busItemsOf(BusValue.Any(BusValue.List("i", [busInt(1), busInt(2)]))).len
= 2
> busItemsOf(busText("tea")).len
= 0
```
