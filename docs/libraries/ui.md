---
title: Windows and layout
group: Desktop
summary: Make a program with a window for Linux and Windows, arrange what it shows, and test it without a screen.
module: ui
guide: Windows on the desktop
---

```duoryn check
use ui

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Share a bill", width: 360, height: 260 })?
    var bill = "48.60"
    var people = 3
    while picture()? {
        column(Look { pad: 20.0, gap: 12.0 })
        heading("Share a bill")
        bill = field("bill", bill, Entry { hint: "Amount" })
        row(Look {})
        if buttonWith("Fewer", Push { off: people == 1 }) { people -= 1 }
        label(intText(people) + " people")
        if button("More") { people += 1 }
        end()
        match parseFloat(bill) {
            Ok(amount) { label("Each pays " + fixed(amount / toFloat(people), 2)) }
            Err(_reason) { label("Write a number such as 48.60") }
        }
        end()
    }
}
```

`openUi` opens the window. Then the loop runs again and again, and each round describes the whole window from top to bottom. `picture()` shows what the last round has described and waits until the user does something. Then the next round begins. When the user closes the window, `picture()` gives `false` and the loop ends.

This way of making windows is called immediate mode. There are no objects for buttons and no functions that are called later. Your data stands in usual variables, and the next round shows what they hold now. A control tells at its own place what the user has done: `if button("More") { ... }` is true in the one round after the click, and `field` gives the text with the changes of the user.

| You want | Use |
| --- | --- |
| Things side by side | `row(Look {})` ... `end()` |
| Things below each other | `column(Look {})` ... `end()` |
| Names and fields in two columns | `grid([Track {}, Track { grow: 1.0 }], Look {})` ... `end()` |
| A part that takes the room that is left | `Look { grow: 1.0 }` |
| A part that scrolls | `scroll("name", Look { grow: 1.0 })` ... `end()` |
| A list with very many rows | `for i in rows("name", count, 32.0, Look { grow: 1.0 }) { ... }` and `end()` |
| A dark window | `useTheme(plainTheme(true))` |
| A new picture every second | `wakeAfter(1000)` |
| The size and place of last time | `WindowOptions { like: text }` and `windowMemory(uiWindow())?` |
| A notice of the desktop | `noticeOutside("Ready", Outside {})?` |
| A picture in the bar of the desktop | `barIcon(Some(BarIcon { picture: logo }))?` |
| A test | `openUnseen(Unseen {})?` and `act([Act.Click("Save")])` |

Five rules keep you out of trouble:

- Every `row`, `column`, `card`, `grid`, `scroll` and `rows` needs its own `end()`. When one is missing, the next `picture()` gives an error that says so.
- A `continue` or `return` must not jump over an `end()`. A `break` that leaves the whole loop of the window may do that.
- Sizes in a window are points and have the type Float, so write `20.0` and not `20`. Only the size in `WindowOptions` is an Int. On a fine screen one point has several pixels, and everything gets sharper by itself.
- `useTheme`, `focusField`, `selectIn` and `openPopup` change something once. When all is already as you ask for, they do nothing, so a call in every round does no harm.
- Long work inside the loop stops the window. [Work beside a window](#work-beside-a-window) shows how both run together.

`use ui` also brings the names that you need from the modules [`window`](/docs/libraries/window) and [`draw`](/docs/libraries/draw), such as `WindowOptions`, `Key`, `Shape` and `rgb`. Buttons, fields and menus stand on [their own page](/docs/libraries/controls), and [tables, sliders and file dialogs](/docs/libraries/tables-and-files) on a third one.

```text
$ duoryn run bill.duo
$ duoryn build bill.duo -o bill
$ duoryn build bill.duo -o bill.exe --target windows
```

The program draws everything itself and needs no library on the computer. On Linux it speaks X11, which desktops with Wayland understand through Xwayland. On Linux [screen readers](#about-screen-readers) read every window by themselves.

## The window and its loop

### openUi
Open the window of your program.
Words: create window, main window, gui, desktop app, application window, title, QMainWindow, electron, tkinter

`WindowOptions` has the title and the size in points. With `leastWidth` and `leastHeight` the user cannot make it too small. Call `openUi` once, before the first `picture()`. It fails when there is no display, for example on a server.

```duoryn check
use ui

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Notes", width: 700, height: 500, leastWidth: 400, leastHeight: 300 })?
    var text = ""
    while picture()? {
        column(Look { grow: 1.0, pad: 16.0 })
        text = field("text", text, Entry { hint: "Write something", lines: 10, grow: 1.0 })
        label(intText(text.len) + " bytes")
        end()
    }
}
```

### picture
Show what you have described, wait for the user and begin the next round.
Words: main loop, event loop, render loop, requestAnimationFrame, game loop, immediate mode, imgui, refresh, redraw

`false` means that the user wants to close the window. You can still say no: go on with the loop and ask first.

```duoryn check
use ui

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Letter" })?
    var text = ""
    var asks = false
    while true {
        if !picture()? {
            if text == "" { break }
            asks = true
        }
        column(Look { pad: 20.0 })
        text = field("text", text, Entry { lines: 6, hint: "Dear Ada" })
        end()
        if asks {
            dialog(Look { width: 320.0 })
            label("Close and lose this text?")
            row(Look {})
            if button("Keep writing") { asks = false }
            if buttonWith("Close", Push { danger: true }) { break }
            end()
            end()
        }
    }
}
```

Only the places that look different are drawn again. While nothing happens, the program sleeps and costs nothing.

### wakeAfter
Begin a new round after so many milliseconds, also when nobody does anything.
Words: timer, setInterval, setTimeout, clock, tick, refresh every second, poll, QTimer

Without it a window only changes after a key, a click or a movement of the pointer. Call it in every round in which you want another one.

```duoryn check
use time
use ui

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Clock", width: 300, height: 120 })?
    while picture()? {
        column(Look { pad: 20.0 })
        words(isoTime(unixMillis()).slice(11, 19), Type { size: 40.0, code: true })
        end()
        wakeAfter(1000)
    }
}
```

### uiMillis
The time of this round in milliseconds, to measure how long something takes.
Words: now, elapsed, stopwatch, performance.now, delta time, timestamp

It counts from the start of the computer and not from 1970, so only the difference of two such times says something. In a test it stands still until `Act.Wait`.

```duoryn check
use ui

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Stopwatch", width: 300, height: 160 })?
    var began = 0
    var shown = 0
    var runs = false
    while picture()? {
        if runs {
            shown = uiMillis() - began
            wakeAfter(100)
        }
        column(Look { pad: 20.0 })
        words(fixed(toFloat(shown) / 1000.0, 1) + " s", Type { size: 36.0, even: true })
        if button(if runs { "Stop" } else { "Start" }) {
            runs = !runs
            began = uiMillis()
        }
        end()
    }
}
```

### uiWindow
The window itself, for its title, its icon and the whole screen.
Words: window title, set title, document.title, icon, favicon, fullscreen, maximize, remember position

The functions that take it stand in the module [`window`](/docs/libraries/window): `setTitle`, `setIcon`, `setForm` for the whole screen, `windowMemory` for the place of last time, and `bringForward`. They need a real window and fail after `openUnseen`. `uiWindow().theme` is `dark` when the user has chosen a dark desktop.

```duoryn check
use ui

fn main() uses clock, connect, env, files, random, workspace {
    openUi(WindowOptions { title: "Password" })?
    useTheme(plainTheme(uiWindow().theme == "dark"))
    let password = hexText(randomBytes(8)?)
    while picture()? {
        column(Look { pad: 20.0 })
        words(password, Type { code: true, size: 20.0 })
        if button("Copy") {
            setClipboard(password)?
            setTitle(uiWindow(), "Password, copied")?
        }
        end()
    }
}
```

### setClipboard
Give a text to the clipboard, for a button such as Copy.
Words: clipboard, copy to clipboard, navigator.clipboard, writeText, QClipboard, copy button

The user can then put it into any other program. Under Linux it is there as long as your program runs. In a test `clipboardText()` shows it.

```duoryn
use ui

fn main() uses clock, connect, console, env, files, workspace {
    openUnseen(Unseen { width: 300, height: 100 })?
    act([Act.Click("Copy")])
    while picture()? { if button("Copy") { setClipboard("https://example.org/invite")? } }
    print(clipboardText())
}
```

```output
https://example.org/invite
```

### uiSize
The size of the window in points, to arrange it in another way when it is small.
Words: window.innerWidth, resize, responsive, media query, viewport, window width

```duoryn check
use ui

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Shop", width: 700, height: 400 })?
    while picture()? {
        // Side by side in a wide window, and below each other in a narrow one.
        if uiSize().width > 500.0 { row(Look { pad: 20.0 }) } else { column(Look { pad: 20.0 }) }
        for name in ["Cups", "Plates", "Bowls"] {
            card(Look { grow: 1.0 })
            label(name)
            end()
        }
        end()
    }
}
```

### otherWindow
Show a second window of the same program, such as one for settings.
Words: multiple windows, second window, settings window, new window, window.open, child window, QDialog

What follows up to `end()` stands in the other window. It is there as long as you describe it in every round. `false` says that the user has closed it, and then there is no `end()`. Both windows use the same variables.

```duoryn check
use ui

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Timer" })?
    var settings = false
    var minutes = 25
    while picture()? {
        column(Look { pad: 20.0 })
        label(intText(minutes) + " minutes")
        if button("Settings") { settings = true }
        end()
        if settings {
            if otherWindow("settings", WindowOptions { title: "Settings", width: 300, height: 140 })? {
                row(Look { pad: 20.0 })
                if button("25") { minutes = 25 }
                if button("50") { minutes = 50 }
                end()
                end()
            } else { settings = false }
        }
    }
}
```

### uiEvent
What has happened in this round, for everything that has no function of its own.
Words: event listener, addEventListener, focus, blur, resize, mouse move, raw input, onevent

You rarely need it. It gives an `Event` of the module `window`, such as `Resize`, `Focus`, `Wheel` or `Finger`, or `None` when a round began without one. For keys take `pressed`. Places in an event are pixels and not points.

```duoryn check
use ui

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Player" })?
    var front = true
    while picture()? {
        match uiEvent() {
            Some(event) {
                match event {
                    Focus(on) { front = on }
                    else {}
                }
            }
            None {}
        }
        label(if front { "Plays" } else { "Waits until you come back" })
    }
}
```

## Notices and the bar of the desktop

These parts stand outside of your window, so the user also sees them while it is hidden or another program is in front.

### noticeOutside
Show a notice of the desktop, outside of the window.
Words: notification, system notification, desktop notification, new Notification, notify-send, libnotify, QSystemTrayIcon showMessage, toast, balloon, alert

The first value is the title, and `Outside` has the rest. Call it once, when something has happened. It gives `false` when this desktop shows no notices.

```duoryn check
use ui

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Tea", width: 300, height: 140 })?
    var end = 0
    while picture()? {
        column(Look { pad: 20.0 })
        if button("Three minutes") { end = uiMillis() + 180000 }
        if end > 0 {
            let left = end - uiMillis()
            label(intText(max(0, left) / 1000) + " seconds")
            if left <= 0 {
                end = 0
                noticeOutside("The tea is ready", Outside { name: "tea", text: "Take out the bag.", buttons: ["One more"] })?
            } else { wakeAfter(1000) }
        }
        if outsideUsed("tea") == "One more" { end = uiMillis() + 180000 }
        end()
    }
}
```

| In `Outside` | What it does |
| --- | --- |
| `name` | For `outsideUsed`. A new notice with the same name takes the place of the old one |
| `text` | More words below the title |
| `buttons` | Up to a few words that the user can press |
| `urgent: true` | It stays until the user has seen it |

Windows shows no buttons, so do not make them the only way to something. After `openUnseen` nothing appears, and the result is `false`. For a message inside of the window take [`notice`](/docs/libraries/controls#notice).

### outsideUsed
What the user has just done with a notice of the desktop.
Words: notification click, notification action, onclick, notificationclick, ActionInvoked, reply

It gives the text of the button, or `"open"` for a click on the notice itself. Otherwise it is empty. Ask in every round.

```duoryn check
use ui

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Mail", width: 340, height: 160 })?
    var shown = "Nothing new"
    while picture()? {
        column(Look { pad: 20.0 })
        label(shown)
        if button("Look for mail") { noticeOutside("New mail", Outside { name: "mail", text: "From Ann" })? }
        end()
        if outsideUsed("mail") == "open" {
            shown = "Ann: See you at six."
            bringForward(uiWindow())?
        }
    }
}
```

### isInFront
Whether the user works with this window now.
Words: document.hasFocus, visibilitychange, window active, isActiveWindow, foreground, focus, background

Somebody who looks at the window needs no notice. With several windows it counts for the main one.

```duoryn check
use ui

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Backup", width: 300, height: 120 })?
    var end = 0
    while picture()? {
        if button("Begin") { end = uiMillis() + 10000 }
        if end > 0 && uiMillis() >= end {
            end = 0
            if isInFront() { notice("All is copied") } else { noticeOutside("All is copied", Outside {})? }
        }
        if end > 0 { wakeAfter(500) }
    }
}
```

### barIcon
Show a picture in the bar of the desktop, with a menu.
Words: tray icon, system tray, notification area, status bar, menu bar extra, QSystemTrayIcon, Tray, NotifyIcon, Shell_NotifyIcon, appindicator, StatusNotifierItem, background program

With it a program goes on when its window is closed, for example one for music or messages. `None` takes the picture away, and another call changes it.

```duoryn check
use ui

fn dot(color: Int) -> Result<Image> uses workspace {
    let painter = paint(Painter { width: 64, height: 64, back: 0 }, [Shape { x: 4.0, y: 4.0, width: 56.0, height: 56.0, radius: 28.0, color: color }])
    return imageOf(64, 64, painter.pixels)
}

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Radio", width: 300, height: 140 })?
    let hasBar = barIcon(Some(BarIcon { picture: dot(rgb(30, 140, 90))?, hint: "Radio", choices: ["Open", "", "Quit"] }))?
    while true {
        if !picture()? {
            // Without a place in the bar nobody could bring the window back.
            if !hasBar { break }
            setForm(uiWindow(), WindowForm.Hidden)?
        }
        match barUsed() {
            "open", "Open" { setForm(uiWindow(), WindowForm.Usual)? }
            "Quit" { break }
            else {}
        }
        column(Look { pad: 20.0 })
        label("It plays on when you close this window.")
        end()
    }
}
```

| In `BarIcon` | What it does |
| --- | --- |
| `picture` | The picture, from `readPng` or `imageOf`. A square fits best |
| `hint` | What the pointer shows there. Without it that is the title of the window |
| `choices` | The entries of the menu. An empty text is a line between two parts |

It gives `false` when the desktop has no place for such pictures. Then keep the window. GNOME needs an extension for them, which Ubuntu brings along and other systems do not.

### barUsed
What the user has just done with the picture in the bar of the desktop.
Words: tray click, tray menu, context menu, activated, NotifyIcon click, menu item click

It gives `"open"` for a click on the picture and otherwise the text of the entry. It is empty when nothing has happened. Ask in every round, also while the window is hidden.

```duoryn check
use ui

fn show(rests: Bool) -> Result<Bool> uses clock, connect, workspace {
    let square = imageOf(16, 16, bytes(1024, if rests { 120 } else { 255 }))?
    return barIcon(Some(BarIcon { picture: square, hint: if rests { "You rest" } else { "You work" }, choices: [if rests { "Work" } else { "Rest" }, "", "Quit"] }))
}

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Break", width: 300, height: 120 })?
    var rests = false
    show(rests)?
    while picture()? {
        match barUsed() {
            "Rest", "Work" {
                rests = !rests
                show(rests)?
            }
            "Quit" { break }
            "open" { bringForward(uiWindow())? }
            else {}
        }
        label(if rests { "You rest" } else { "You work" })
    }
}
```

## Rows, columns and grids

A box is a part of the window that holds other parts. `Look` says how large it is, how it looks and how its contents stand. Leave out what should be as usual.

| In `Look` | What it does |
| --- | --- |
| `width`, `height` | A fixed size. Without it the box is as large as its contents, and in the other direction it fills the box around it |
| `grow: 1.0` | Takes the room that is left. Two boxes with 1.0 and 2.0 share it one to two |
| `pad`, `gap` | The room around the contents, and the room between them |
| `align` | Where the contents stand from left to right: `Align.Left`, `Align.Center` or `Align.Right` |
| `stand` | Where the contents of a row stand from top to bottom, such as `Stand.Top` |
| `color`, `radius`, `line` | The ground, round corners and a border |

### row, column, end
Put things side by side or below each other.
Words: flexbox, hbox, vbox, stack, flex-direction, div, layout, HStack, VStack, QHBoxLayout, close tag

Everything up to `end()` belongs to the box. Boxes can stand in boxes. `row` and `end` are usual functions and not blocks, so `duoryn fmt` does not move the lines between them to the right.

```duoryn check
use ui

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Mail", width: 600, height: 400 })?
    while picture()? {
        row(Look { grow: 1.0, gap: 0.0 })
        column(Look { width: 160.0, pad: 12.0, color: theme().colors.panel })
        label("Inbox")
        label("Sent")
        end()
        column(Look { grow: 1.0, pad: 20.0 })
        heading("Welcome")
        label("Choose a letter on the left.")
        end()
        end()
    }
}
```

With `wraps: true` a row that is too long goes on below. In a row, `stand: Stand.Baseline` puts texts of different sizes on one line.

### space
An empty place that pushes the rest to the other side.
Words: spacer, margin auto, justify-content, push right, stretch, gap, space-between

The number is its share of the room that is left. Here both buttons go to the right edge.

```duoryn check
use ui

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Order", width: 420, height: 160 })?
    while picture()? {
        column(Look { pad: 20.0 })
        label("Send this order?")
        row(Look {})
        space(1.0)
        if button("Cancel") { break }
        if buttonWith("Send", Push { main: true }) { notice("Sent") }
        end()
        end()
    }
}
```

### divider
Draw a thin line between two parts.
Words: hr, separator, border, line, rule

It lies between parts of a column and stands between parts of a row. It also works between the entries of a menu.

```duoryn check
use ui

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Receipt", width: 300, height: 200 })?
    while picture()? {
        column(Look { pad: 20.0 })
        for line in [["2 cups", "9.00"], ["1 plate", "6.50"]] {
            row(Look {})
            words(line[0], Type { grow: 1.0 })
            label(line[1])
            end()
        }
        divider()
        words("Total 15.50", Type { bold: true, align: Align.Right })
        end()
    }
}
```

### card
A panel with a border, round corners and a soft shadow.
Words: panel, box, group box, tile, container, surface, QFrame

It is a column with a look from the theme. Everything that you set in its `Look` counts instead.

```duoryn check
use ui

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Today", width: 520, height: 200 })?
    let numbers = [["Visitors", "1,204"], ["Orders", "37"], ["Returns", "2"]]
    while picture()? {
        row(Look { pad: 20.0, gap: 16.0 })
        for number in numbers {
            card(Look { grow: 1.0, gap: 4.0 })
            words(number[0], Type { color: theme().colors.soft })
            words(number[1], Type { size: 26.0, bold: true })
            end()
        }
        end()
    }
}
```

### grid
Arrange things in columns that stand exactly below each other, such as a form.
Words: css grid, form layout, table layout, columns, grid-template-columns, QGridLayout, QFormLayout

Each `Track` is a column. `Track {}` is as wide as its contents, `Track { width: 120.0 }` has a fixed width, and `Track { grow: 1.0 }` shares the room that is left. What you describe fills the columns from left to right and then goes on in the next line.

```duoryn check
use ui

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Address", width: 420, height: 220 })?
    var name = ""
    var city = ""
    while picture()? {
        grid([Track {}, Track { grow: 1.0 }], Look { pad: 20.0, gap: 10.0 })
        label("Name")
        name = field("name", name, Entry {})
        label("City")
        city = field("city", city, Entry {})
        end()
    }
}
```

`filledList(3, Track { grow: 1.0 })` makes three equal columns.

### span
Let one thing fill several columns or rows of its grid.
Words: colspan, rowspan, grid-column, merge cells, full width

It counts for what stands just before it: a control, or a box after its `end()`. The first number is for columns, the second one for rows.

```duoryn check
use ui

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Keys", width: 260, height: 300 })?
    var typed = ""
    while picture()? {
        grid(filledList(3, Track { grow: 1.0 }), Look { pad: 16.0 })
        words(if typed == "" { "0" } else { typed }, Type { size: 30.0, align: Align.Right })
        span(3, 1)
        for digit in 1..10 { if buttonWith(intText(digit), Push { grow: 1.0 }) { typed += intText(digit) } }
        if buttonWith("Clear", Push { grow: 1.0 }) { typed = "" }
        span(2, 1)
        if buttonWith("0", Push { grow: 1.0 }) { typed += "0" }
        end()
    }
}
```

### scroll, scrollWide
A part of the window whose contents can be longer than the room for them.
Words: overflow auto, scrollbar, scroll view, ScrollView, QScrollArea, scroll container, overflow-x

It needs a height or `grow`, or it gets as high as its contents. With `mostHeight` it is only as high as needed, up to this limit. The name keeps its place from one round to the next. `scrollWide` also scrolls to the side, for a long line or a wide picture.

```duoryn check
use ui

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Log", width: 420, height: 300 })?
    var lines = ["Started"]
    while picture()? {
        column(Look { grow: 1.0, pad: 16.0 })
        if button("One more") { lines.push("Line " + intText(lines.len) + " with a text that is much longer than this window is wide") }
        scrollWide("log", Look { grow: 1.0, gap: 2.0 })
        for line in lines { words(line, Type { code: true }) }
        end()
        end()
    }
}
```

### rows
A list of any length, of which only the visible rows are described.
Words: virtual list, virtualized list, long list, list view, react-window, lazy column, QListView, recycler view

It gives the numbers of the rows that can be seen now. So a list with 100,000 rows is as fast as one with 30. Every row must have exactly the height that you name. The list ends with `end()` behind the loop.

```duoryn check
use ui

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Squares", width: 320, height: 400 })?
    while picture()? {
        column(Look { grow: 1.0, pad: 16.0 })
        for i in rows("squares", 100000, 28.0, Look { grow: 1.0 }) {
            row(Look { height: 28.0 })
            words(intText(i), Type { width: 90.0, color: theme().colors.soft })
            label(intText(i * i))
            end()
        }
        end()
        end()
    }
}
```

With columns, titles and sorting, [`table`](/docs/libraries/tables-and-files#table) does this for you.

### showRow
Scroll a list of `rows` until this row can be seen.
Words: scroll to, scrollIntoView, scrollToIndex, jump to row, ensure visible

It needs the name of the list, the number of the row and the height of the rows. It moves the list no more than needed. Call it once when something happens, and not in every round, or the user cannot scroll away.

```duoryn check
use ui

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Years", width: 300, height: 360 })?
    while picture()? {
        column(Look { grow: 1.0, pad: 16.0 })
        if button("Go to 2000") { showRow("years", 2000 - 1900, 30.0) }
        for i in rows("years", 200, 30.0, Look { grow: 1.0 }) {
            row(Look { height: 30.0 })
            label(intText(1900 + i))
            end()
        }
        end()
        end()
    }
}
```

### lastSize
How large a list, field or control was in the last picture, and where it stood.
Words: getBoundingClientRect, offsetWidth, measure, element size, clientHeight, geometry

It takes the name of a `scroll`, `rows`, `field`, `control` or `zone`. Use it for a drawing that fills a box. In the first round there is no last picture, and all four numbers are 0.0.

```duoryn check
use ui

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "A level", width: 400, height: 120 })?
    while picture()? {
        column(Look { pad: 20.0 })
        let _ = zone("level", Look { height: 24.0 })
        let room = lastSize("level")
        drawing(room.width, 24.0, [Shape { width: room.width, height: 24.0, color: theme().colors.track }, Shape { width: room.width * 0.7, height: 24.0, color: theme().colors.good.strong }])
        end()
        end()
    }
}
```

## Texts and pictures

### label
Show a short text in the usual size and color.
Words: text, paragraph, span, caption, QLabel, static text, print in window

It takes a Text, so write `intText(n)` for a number. A line that is too long ends with three dots. For a text that goes on below take `words` with `wrap: true`.

```duoryn check
use ui

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Steps", width: 260, height: 120 })?
    var steps = 0
    while picture()? {
        column(Look { pad: 20.0 })
        label(intText(steps) + " steps today")
        if button("Walk") { steps += 100 }
        end()
    }
}
```

### heading
Show a large text above a part of the window.
Words: h1, title, headline, header

Its size comes from `sizes.heading` of the theme. For a smaller one take `words` with `bold: true`.

```duoryn check
use ui

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Help", width: 420, height: 200 })?
    while picture()? {
        column(Look { pad: 20.0 })
        heading("How to begin")
        label("Press New to write your first note.")
        end()
    }
}
```

### words
Show a text in the size, color, thickness and width that you want.
Words: rich text, font size, bold, color, font-weight, text-align, wrap, ellipsis, monospace, typography

`Type` holds how the text looks. The colors come best from the theme, so they fit a light and a dark window.

```duoryn check
use ui

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "News", width: 420, height: 240 })?
    let text = "The shop is open again. All cups and plates are on the shelves, and the coffee is warm."
    while picture()? {
        column(Look { pad: 20.0 })
        words("The shop is open", Type { size: 24.0, bold: true })
        words("1 January 2027", Type { size: 12.0, color: theme().colors.soft })
        words(text, Type { wrap: true })
        words(text, Type { lines: 1 })
        words("let cups = 12", Type { code: true })
        end()
    }
}
```

With `lines: 2` a text has at most two lines and ends with three dots. With `even: true` all digits have the same width. Take it for a number that counts, so that it does not shake, and for numbers below each other.

### image
Show a picture, with round corners when you want them.
Words: img, png, photo, picture, bitmap, icon, avatar, object-fit cover, QPixmap

The numbers are its width, its height and the radius of its corners. With a height of 0.0 it keeps its form. Otherwise it fills the box, and what does not fit is cut. Read the file once in front of the loop. `readPng` of the module `png` takes the most pixels that you accept.

```duoryn check
use png
use ui

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Photo", width: 420, height: 340 })?
    let photo = readPng(readFile("photo.png", 20000000)?, 40000000)?
    while picture()? {
        column(Look { pad: 20.0 })
        image(photo, 300.0, 0.0, 12.0)
        // The same picture as a small round one.
        image(photo, 48.0, 48.0, 24.0)
        end()
    }
}
```

Only PNG files can be read.

### drawing
Draw boxes, lines and paths of your own, such as a chart.
Words: canvas, svg, chart, graph, plot, paint, custom drawing, QPainter, path, diagram

It takes a width, a height and a list of `Shape`. The places of the shapes count from the upper left corner of the drawing. A later shape lies on top of the ones before it. A group of shapes moves with it. A width or a height of 0 shows nothing.

```duoryn check
use ui

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Rain", width: 360, height: 220 })?
    let days = [4.0, 9.0, 2.0, 0.0, 6.0, 7.0, 3.0]
    while picture()? {
        var bars = emptyList<Shape>()
        for i, rain in days { bars.push(Shape { x: 44.0 * toFloat(i), y: 120.0 - 12.0 * rain, width: 32.0, height: 12.0 * rain, radius: 4.0, color: theme().colors.accent.strong }) }
        column(Look { pad: 20.0 })
        label("Rain in a week")
        drawing(300.0, 120.0, bars)
        end()
    }
}
```

`Shape { path: "M4 12 L10 18 L20 6", line: 2.0, lineColor: ... }` draws a path as SVG writes it.

### mirrored
Turn the shapes of a drawing around in a window that goes from right to left.
Words: rtl, right to left, arabic, hebrew, flip, mirror, bidi, direction

`fromRight` in the theme turns rows, menus and fields by itself, but not your own drawings. Give `mirrored` the width of the drawing and its shapes. Boxes change sides, paths only move. In a usual window nothing changes.

```duoryn
use ui

fn main() uses connect, console, env, files, workspace {
    openUnseen(Unseen {})?
    let knob = Shape { x: 0.0, width: 20.0, height: 20.0 }
    print(mirrored(100.0, [knob])[0].x)
    var design = plainTheme(false)
    design.fromRight = true
    useTheme(design)
    print(mirrored(100.0, [knob])[0].x)
}
```

```output
0
80
```

## Colors, sizes and fonts

A theme is one value with everything that decides how the controls look: `colors`, `sizes`, `shadows`, `motion` and `notices`. Take one, change what you want and give it to `useTheme`.

### theme
Read the colors and sizes that the window has now.
Words: css variables, design tokens, current theme, palette, useTheme hook, style

Use these values for your own boxes and texts. Then they also fit when the window gets dark.

```duoryn check
use ui

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Server", width: 360, height: 140 })?
    while picture()? {
        let c = theme().colors
        row(Look { pad: 20.0 })
        row(Look { width: 12.0, height: 12.0, radius: 6.0, color: c.good.strong })
        end()
        label("Runs")
        words("since 3 days", Type { color: c.soft })
        end()
    }
}
```

`accent`, `good`, `warn`, `danger` and `info` are each a `Tone` with several forms of one color: `strong` for a button, `on` for a text on it, and the soft pair `fill` and `text`.

### useTheme, plainTheme
Change how the whole window looks, for example to dark.
Words: dark mode, light mode, color scheme, styling, css, skin, prefers-color-scheme, setStyleSheet

`plainTheme(false)` is the usual light design and `plainTheme(true)` the dark one. `useTheme` can stand in front of the loop or in it. The same theme again changes nothing.

```duoryn check
use ui

fn mine(dark: Bool) -> Theme {
    var design = plainTheme(dark)
    design.colors.accent = toneOf(rgb(20, 130, 90), dark)
    design.sizes.radius = 2.0
    return design
}

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Design", width: 320, height: 160 })?
    var dark = uiWindow().theme == "dark"
    useTheme(mine(dark))
    while picture()? {
        column(Look { pad: 20.0 })
        let now = toggle("Dark", dark)
        if now != dark { useTheme(mine(now)) }
        dark = now
        let _ = buttonWith("A green button", Push { main: true })
        end()
    }
}
```

### toneOf
Make all forms of a color from one, for a button, its text and a badge.
Words: color palette, shades, tint, hover color, brand color, accent color, lighten, darken

The result is a `Tone`. Under the pointer the color gets a little darker in a light design and lighter in a dark one.

```duoryn
use ui

fn main() {
    let green = toneOf(rgb(20, 130, 90), false)
    print(green.strong == rgb(20, 130, 90))
    print(green.hover == green.strong)
    print(green.on == rgb(255, 255, 255))
}
```

```output
true
false
true
```

A text on `strong` is always white, so take a color that is dark enough. For a light color set `on` yourself.

### enlarged
Make all sizes of a theme larger or smaller, for people who want larger texts.
Words: zoom, font size, accessibility, scale, rem, text size, magnify

Lines and borders stay thin. Sizes that you wrote into a `Look` or `Type` yourself stay as they are.

```duoryn
use ui

fn main() {
    let large = enlarged(plainTheme(false), 1.5)
    print(large.sizes.text)
    print(large.sizes.control)
    print(large.sizes.border)
}
```

```output
21
51
1
```

### useFonts
Write with fonts of your own instead of those of the system.
Words: font-family, custom font, ttf, typeface, webfont, serif, @font-face

The first font is for usual texts, the second one for bold texts and the third one for `code: true`. Further ones have the numbers 3, 4 and so on for `Type { font: 3 }`. When you give less than three, the first one takes the other places. `openFont` and `firstFont` come from the module `font` and read TrueType files.

```duoryn check
use font
use ui

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "A book", width: 400, height: 160 })?
    let serif = firstFont(systemFonts(), ["DejaVuSerif", "LiberationSerif-Regular", "times"])?
    useFonts([openFont(serif, 400)?, openFont(serif, 700)?])
    while picture()? {
        column(Look { pad: 20.0 })
        heading("Chapter 1")
        label("It was a bright cold day.")
        end()
    }
}
```

### term
Use the same translated words as the controls of the library.
Words: i18n, translation, localization, language, locale, translate

Some controls write words themselves, such as `Copy` in the menu of a field or `January` in a calendar. `terms` in the theme gives them in another language. `term` looks a word up there and gives the word itself when it is missing.

```duoryn
use ui

fn main() uses connect, console, env, files, workspace {
    openUnseen(Unseen {})?
    var design = plainTheme(false)
    design.terms.put("Copy", "Kopieren")
    design.terms.put("Search", "Suchen")
    useTheme(design)
    print(term("Copy"))
    print(term("Paste"))
}
```

```output
Kopieren
Paste
```

The module `ui` itself writes `Cut`, `Copy`, `Paste`, `Select all`, `Search` and `Nothing found`.

## Movement

### eased, easedFor
Let something appear, grow or change its color softly instead of at once.
Words: animation, transition, css transition, fade, tween, framer motion, ease-in, animate, smooth

The result goes from 0.0 to 1.0 while the second value is `true`, and back to 0.0 while it is `false`. Use it as a part: of a color, a height or a place. New rounds come by themselves until it has arrived. `eased` takes the time of the theme, 120 milliseconds, and `easedFor` a time of your own. Every movement needs a name of its own.

```duoryn check
use ui

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Details", width: 360, height: 240 })?
    var open = false
    while picture()? {
        let part = easedFor("details", open, 250)
        column(Look { pad: 20.0 })
        if button(if open { "Less" } else { "More" }) { open = !open }
        if part > 0.0 {
            card(Look { height: 100.0 * part, solid: part })
            label("Made of clay, 300 ml.")
            end()
        }
        end()
    }
}
```

Somebody who has asked the system for less motion gets 0.0 or 1.0 at once.

### curved
Give a movement another speed at its start and its end.
Words: cubic-bezier, easing function, ease-in-out, timing function, acceleration, spring

The four numbers are those of `cubic-bezier` in CSS. The first value is how much of the time is over, and the result is how far the movement is.

```duoryn
use ui

fn main() {
    for part in [0.0, 0.25, 0.5, 0.75, 1.0] { print(fixed(curved(part, [0.2, 0.0, 0.0, 1.0]), 2)) }
}
```

```output
0.00
0.61
0.88
0.98
1.00
```

Together with the function above you write `curved(easedFor("details", open, 250), [0.2, 0.0, 0.0, 1.0])`.

```edges
> fixed(curved(0.5, [0.0, 0.0, 1.0, 1.0]), 2)
# These four numbers change nothing.
= "0.50"
> curved(0.5, [])
# Without four numbers the speed stays the same.
= 0.5
> curved(1.5, [0.2, 0.0, 0.0, 1.0])
= 1
> curved(-1.0, [0.2, 0.0, 0.0, 1.0])
= 0
```

### uiMoves
Whether the window may move things, for an animation that you draw yourself.
Words: prefers-reduced-motion, reduce motion, accessibility, disable animations

It is `false` when the user has switched off animations in the system, when the theme has `motion.on = false`, and in a test. `eased` knows that by itself.

```duoryn check
use ui

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Loads", width: 300, height: 120 })?
    while picture()? {
        var x = 0.0
        if uiMoves() {
            x = toFloat(uiMillis() % 1000) / 1000.0 * 180.0
            wakeAfter(16)
        }
        column(Look { pad: 20.0 })
        label("Loads")
        drawing(200.0, 20.0, [Shape { x: x, width: 20.0, height: 20.0, radius: 10.0, color: theme().colors.accent.strong }])
        end()
    }
}
```

## Screen readers

People who cannot see the screen let a program read it to them. On Linux every window of `ui` works with such a screen reader, and you do nothing for it. The reader learns what each control is, its name, its value and its state, and it hears what changes. It can press, tick, write and choose a number. Lists, tables and dialogs are known too. This has been tried with Orca. On Windows a reader finds only the window itself.

A few things are up to you:

- The name of a `field` is read out. Call it `"Street"` and not `"f3"`.
- A button that is only a picture has no name. Give it a `hint`, which is read out.
- A control of your own says what it is with `says`. Without that a reader knows nothing of it.
- A change that matters should also stand in the window as a text, and not only as a color.

```duoryn check
use ui

fn volume(name: Text, before: Float) -> Float uses clock, connect, workspace {
    let touch = control(name, Look { width: 200.0, height: 20.0, color: theme().colors.track })
    let now = match touch.key.name { "Left", "Down" { max(0.0, before - 10.0) } "Right", "Up" { min(100.0, before + 10.0) } else { before } }
    says(Says { role: "slider", name: name, value: fixed(now, 0), least: 0.0, most: 100.0, step: 10.0 })
    drawing(2.0 * now, 20.0, [Shape { width: 2.0 * now, height: 20.0, color: theme().colors.accent.strong }])
    end()
    return now
}

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Music", width: 300, height: 120 })?
    var loud = 40.0
    while picture()? {
        column(Look { pad: 20.0 })
        loud = volume("Volume", loud)
        end()
    }
}
```

With `least`, `most` and `step` a reader knows the range, and `value` has to be a number then. To change the number it presses the keys Up and Down, so the control has to know these two.

## Try a program without a screen

A test can open a window that nobody sees, click and type in it, and then look at what it shows. No display is needed, so it also runs on a server. Put the contents of your window into a function. Then the program and the test use the same one.

### openUnseen, act
Click and type in your program from a test, without a display.
Words: headless, ui test, end to end test, playwright, selenium, testing library, simulate click, automated test, xvfb

`openUnseen` takes the place of `openUi`. `act` says what the user does, one step after another. Then the usual loop runs, and `picture()` gives `false` as soon as all steps are done.

```duoryn test
use ui

fn counter(before: Int) -> Int uses clock, connect, workspace {
    var count = before
    column(Look { pad: 20.0 })
    label("Clicked " + intText(count) + " times")
    if button("Once more") { count += 1 }
    end()
    return count
}

test "a click and the key Enter count" uses clock, connect, env, files, workspace {
    openUnseen(Unseen { width: 300, height: 200 })?
    act([Act.Click("Once more"), Act.Press("Enter")])
    var count = 0
    while picture()? { count = counter(count) }
    assert(count == 2)
    assert(lastTexts().contains("Clicked 2 times"))
}

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Counter" })?
    var count = 0
    while picture()? { count = counter(count) }
}
```

```output
PASS a click and the key Enter count
1 passed, 0 failed
```

| Step | What it does |
| --- | --- |
| `Act.Click("Save")`, `Act.RightClick("Save")` | Clicks the control with this name |
| `Act.Type("Ann")` | Writes letters into the field that has the keys |
| `Act.Press("Control+s")` | Presses a key and lets it go |
| `Act.Over("Save")` | Moves the pointer there |
| `Act.Drag("Volume", 40.0, 0.0)` | Presses there, moves to the right and down, and lets go |
| `Act.Wheel("Row 3", 1)` | Turns the wheel one step down |
| `Act.Files("Pictures", ["/home/ann/cat.png"])` | Drops files on the control with this name |
| `Act.Wait(500)` | Lets 500 milliseconds go by |

The name of a control is the text that the user reads on it, and the name of a field is its first value. When two controls have the same name, put the kind in front: `"button Save"`. A name that cannot be seen makes `picture()` fail, and the error lists the names that are there.

The clock stands still between the steps, and movements are over at once. So every run gives the same result. After `openUnseen` a call of `openUi` opens nothing, so a test can also call a function that contains it.

### described
List all controls of the last picture with their names, values and places.
Words: accessibility tree, aria, query selector, getByRole, inspect, dom, snapshot, screen reader

Each one is a `Says`. `role` is its kind: `button`, `field`, `tick`, `switch`, `choice`, `list` for a `dropDown`, `row`, `tree`, `branch`, `leaf`, `menu`, `item`, `popup`, `notice`, `tip`, `heading` and `control`. Those of `uiparts` and `uitable` are `slider`, `progress`, `tab`, `bar`, `calendar`, `day`, `table` and `column`. Usual texts are not in the list, see `lastTexts`.

```duoryn
use ui

fn main() uses clock, connect, console, env, files, workspace {
    openUnseen(Unseen { width: 300, height: 260 })?
    act([Act.Click("Gift"), Act.Click("name"), Act.Type("Ada")])
    var name = ""
    var gift = false
    while picture()? {
        column(Look { pad: 20.0 })
        heading("Order")
        name = field("name", name, Entry {})
        gift = tick("Gift", gift)
        let _ = buttonWith("Send", Push { off: name == "" })
        end()
    }
    for one in described() { print(one.role, one.name, one.value, one.on, one.focused) }
}
```

```output
heading Order  false false
field name Ada false true
tick Gift  true false
button Send  false false
```

### says
Tell what a box or text of your own is, for screen readers and for tests.
Words: aria-label, role, test id, data-testid, accessibility, semantics, accessible name

It counts for what is open now or stands just before it. The library does this for its own controls.

`role` is one of the kinds that `described` lists. `radio`, `link`, `picture` and `dialog` are for controls of your own, and [screen readers](#about-screen-readers) know them too. Of any other word they make a group without a meaning. For a number that the user can change also give `least`, `most` and `step`.

```duoryn
use ui

fn main() uses clock, connect, console, env, files, workspace {
    openUnseen(Unseen { width: 300, height: 200 })?
    while picture()? {
        column(Look { pad: 20.0 })
        words("Total", Type { bold: true })
        says(Says { role: "heading", name: "Total", level: 2 })
        label("15.50")
        says(Says { role: "sum", name: "total", value: "15.50" })
        end()
    }
    for one in described() { print(one.role, one.name, one.value) }
}
```

```output
heading Total 
sum total 15.50
```

### lastTexts
All texts that the last picture shows.
Words: inner text, textContent, visible text, page text, getByText

A text that goes on in several lines gives one text for each line. A text that was too long ends with three dots here too.

```duoryn
use ui

fn main() uses clock, connect, console, env, files, workspace {
    openUnseen(Unseen { width: 300, height: 200 })?
    act([Act.Click("Open")])
    var open = false
    while picture()? {
        column(Look { pad: 20.0 })
        if button("Open") { open = true }
        label(if open { "The door is open" } else { "The door is closed" })
        end()
    }
    for text in lastTexts() { print(text) }
}
```

```output
Open
The door is open
```

### lastPicture
The last picture in its pixels, for a file or a test of colors.
Words: screenshot, capture, snapshot test, visual test, png, save image

It works after `openUnseen` and in a real window. `writePng` of the module `png` makes a file of it, and `colorAt` reads one pixel.

```duoryn
use png
use ui

fn main() uses clock, connect, console, env, files, workspace {
    openUnseen(Unseen { width: 300, height: 100, scale: 2.0 })?
    while picture()? {
        column(Look { grow: 1.0, color: rgb(20, 130, 90) })
        end()
    }
    let shown = lastPicture()
    print(shown.width, shown.height)
    print(colorAt(shown, 10, 10) == rgb(20, 130, 90))
    writeFile("window.png", writePng(shown))?
}
```

```output
600 200
true
```

Letters look a little different with other fonts. A test that compares whole pictures gives its own ones in `Unseen { fonts: fonts }`.

### clipboardText
What the clipboard of a test holds, after the program has copied something.
Words: clipboard, copy, paste, navigator.clipboard, test clipboard

`Act.Clipboard("text")` puts a text into it. It is only for windows from `openUnseen`. It sees what the user copies from a field and what `setClipboard` gives.

```duoryn
use ui

fn main() uses clock, connect, console, env, files, workspace {
    openUnseen(Unseen { width: 300, height: 100 })?
    act([Act.Click("name"), Act.Press("Control+a"), Act.Press("Control+c")])
    var name = "Ada Lovelace"
    while picture()? { name = field("name", name, Entry {}) }
    print(clipboardText())
}
```

```output
Ada Lovelace
```
