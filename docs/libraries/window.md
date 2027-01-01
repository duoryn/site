---
title: A window with your own pixels
group: Desktop
summary: Open a window, show your own picture in it, and learn what the user does with keys, mouse and fingers.
module: window
hidden: windowBar, windowNotice, windowOutside
---

```duoryn check
use draw
use window

fn main() uses clock, connect, env, files, workspace {
    let w = openWindow(WindowOptions { title: "A ball", width: 400, height: 300 })?
    var painter = Painter { width: w.width, height: w.height, scale: w.scale }
    var ball = Shape { x: 170.0, y: 120.0, width: 60.0, height: 60.0, radius: 30.0, color: rgb(220, 40, 40) }
    while true {
        painter = paint(painter, [ball])
        showPixels(w, painter.pixels, painter.width, painter.changed)?
        for event in nextEvents(w, -1)? {
            match event {
                Press(key) {
                    if key.name == "Left" { ball.x -= 10.0 }
                    if key.name == "Right" { ball.x += 10.0 }
                }
                Resize(width, height) { painter = resized(painter, width, height) }
                // The window has lost a part of its picture, so all of it is drawn again.
                Expose(_, _, _, _) { painter = resized(painter, painter.width, painter.height) }
                Close { return }
                else {}
            }
        }
    }
}
```

This program shows a red ball, and the arrow keys move it. Every program with this module has the same three parts:

1. `openWindow` opens the window.
2. `showPixels` puts a picture into it.
3. `nextEvents` waits until something happens and tells what it was.

The module has no buttons, fields or texts. It is for games, viewers and drawings that fill the whole window. For a program with controls take the module `ui`, which is built on this one. Shapes, texts and pictures for your window come from [draw](/docs/libraries/draw).

The same source makes a program for Linux and, with `--target windows`, one for Windows. On Linux it speaks the protocol X11. Desktops with Wayland understand it through Xwayland, which nearly all of them have. Nothing has to be installed for it. There are no windows on macOS, in a browser and in the portable edition.

| You want | Use |
| --- | --- |
| Keys, clicks and moves | `nextEvents(w, -1)?` |
| The whole screen | `setForm(w, WindowForm.FullScreen)?` |
| The size and place of last time | `WindowOptions { like: text }` and `windowMemory(w)?` |
| Files from the file manager | `takeFiles(w)?` and `filesDropped(w)` |
| Text with the input method of the user | `typeAt(w, Some(area))?` |
| A window and connections at once | `waitBeside([w], [bus.id], -1)` |

## Points and pixels

`width` and `height` in `WindowOptions` count points. A fine screen has more than one pixel for each point, and `w.scale` says how many. All other sizes and places of this module are pixels: `w.width`, the numbers of `Resize`, `Move` and `Down`, and the areas of `showPixels`. Divide by `w.scale` to get points. `Painter` in the example takes the same `scale`, so its shapes count points.

## Open and close

### openWindow
Open a window on the screen of the user.
Words: create window, new window, CreateWindow, SDL_CreateWindow, QWindow, glfwCreateWindow, BrowserWindow, canvas, title, size

All fields of `WindowOptions` have a default value, so `WindowOptions {}` works too. `leastWidth` and `leastHeight` say how small the user can make the window.

```duoryn check
use window

fn main() uses clock, connect, console, env, files, workspace {
    let options = WindowOptions { title: "Map", width: 800, height: 600, leastWidth: 400, leastHeight: 300 }
    match openWindow(options) {
        Ok(w) {
            print("The window has", w.width, "x", w.height, "pixels")
            print("The screen has", w.screenWidth, "x", w.screenHeight)
        }
        Err(reason) { print("No window:", reason) }
    }
}
```

Without a desktop, as on most servers, the result is an error such as `this program needs a desktop: the variable DISPLAY is not set`. The window closes when the program ends, so a real program goes on with a loop.

### closeWindow
Close one window while the program goes on.
Words: destroy window, DestroyWindow, quit, exit, x button

The user closes a window with the event `Close`. That is only a wish. The window stays until you call `closeWindow` or the program ends, so you can ask first whether something has to be saved.

```duoryn check
use window

fn main() uses clock, connect, console, env, files, workspace {
    let w = openWindow(WindowOptions { title: "Close me" })?
    var open = true
    while open {
        for event in nextEvents(w, -1)? { if event == Event.Close { open = false } }
    }
    print(closeWindow(w))
    print("The window is gone and the program still runs")
}
```

It gives `false` when the window was closed before.

## Show a picture

### showPixels
Put your picture, or the parts of it that are new, into the window.
Words: blit, putImageData, draw bitmap, framebuffer, render, swap buffers, canvas, refresh, repaint

The picture is `Bytes` with four bytes for each pixel: blue, green, red and one that does not count. The rows follow each other from top to bottom. Behind the pixels stands how many of them a row has, and then the areas to show. An area has to lie inside the picture. It appears at the same place of the window.

```duoryn check
use draw
use window

fn picture(width: Int, height: Int) -> Bytes {
    var pixels = bytes(4 * width * height)
    for y in 0..height {
        for x in 0..width {
            let at = 4 * (y * width + x)
            pixels[at] = 255 * x / width
            pixels[at + 1] = 255 * y / height
            pixels[at + 2] = 120
        }
    }
    return pixels
}

fn main() uses clock, connect, env, files, workspace {
    let w = openWindow(WindowOptions { title: "All colors", width: 300, height: 200 })?
    var width = w.width
    var height = w.height
    var pixels = picture(width, height)
    while true {
        showPixels(w, pixels, width, [Area { x: 0, y: 0, width: width, height: height }])?
        for event in nextEvents(w, -1)? {
            match event {
                Resize(wide, high) {
                    width = wide
                    height = high
                    pixels = picture(width, height)
                }
                Close { return }
                else {}
            }
        }
    }
}
```

`Area` belongs to the module `draw`. With a `Painter` from there you need no loops: `painter.changed` has the areas that are new.

The window does not remember its picture in every case. When another window has covered it, the event `Expose` names the part that you have to show again. A call waits until the display has taken the picture before, so a slow connection never falls behind.

## What the user does

### nextEvents
Wait for keys, clicks and other events of a window, and get them as a list.
Words: event loop, main loop, addEventListener, keydown, onKeyDown, mousemove, click, SDL_PollEvent, GetMessage, message loop, game loop

The number is how long to wait in milliseconds. With `-1` the call waits as long as it takes, and the program needs no processor time meanwhile. With `0` it never waits. When the time is over and nothing has happened, the list is empty.

```duoryn check
use window

fn main() uses clock, connect, console, env, files, workspace {
    let w = openWindow(WindowOptions { title: "Press something" })?
    while true {
        for event in nextEvents(w, -1)? {
            match event {
                Press(key) { print("key", key.name, "writes", key.text, "with Control:", key.control) }
                Down(x, y, button, clicks) { print("button", button, "at", x, y, "click number", clicks) }
                Wheel(_, _, _, down) { print("the wheel turned by", down) }
                Close { return }
                else {}
            }
        }
    }
}
```

The small programs on this page show no picture where they need none, so the inside of their windows stays black or empty.

For a game take a short time. This one moves its ball about 60 times a second, whether the user does something or not:

```duoryn check
use draw
use window

fn main() uses clock, connect, env, files, workspace {
    let w = openWindow(WindowOptions { title: "Bouncing", width: 400, height: 300, leastWidth: 400, leastHeight: 300 })?
    var painter = Painter { width: w.width, height: w.height, scale: w.scale }
    var x = 0.0
    var step = 120.0
    var before = monotonicNanos()
    while true {
        for event in nextEvents(w, 16)? {
            match event {
                Resize(width, height) { painter = resized(painter, width, height) }
                Expose(_, _, _, _) { painter = resized(painter, painter.width, painter.height) }
                Close { return }
                else {}
            }
        }
        // The distance depends on the real time, so the ball is as quick on every computer.
        let now = monotonicNanos()
        x += step * toFloat(now - before) / 1000000000.0
        before = now
        if x < 0.0 || x > 360.0 {
            x = x.max(0.0).min(360.0)
            step = -step
        }
        painter = paint(painter, [Shape { x: x, y: 130.0, width: 40.0, height: 40.0, radius: 20.0, color: rgb(30, 120, 220) }])
        showPixels(w, painter.pixels, painter.width, painter.changed)?
    }
}
```

### waitWindows
Wait until something happens in one of several windows.
Words: several windows, multiple windows, second window, multi window, poll, select

`nextEvents` listens to one window only. With more of them, wait for all and then ask each one without waiting.

```duoryn check
use window

fn main() uses clock, connect, console, env, files, workspace {
    var windows = [
        openWindow(WindowOptions { title: "Left", width: 300 })?,
        openWindow(WindowOptions { title: "Right", width: 300 })?
    ]
    while windows.len > 0 {
        waitWindows(windows, -1)
        var open = emptyList<Window>()
        for w in windows {
            if nextEvents(w, 0)?.contains(Event.Close) { closeWindow(w) } else { open.push(w) }
        }
        windows = open
    }
    print("All windows are closed")
}
```

It gives no answer. It only ends when there may be something to fetch, or when the milliseconds are over.

### waitBeside
Wait for windows and for connections at the same time.
Words: select, poll, epoll, socket and window, chat, network events, file descriptor, MsgWaitForMultipleObjects, event loop

It works as `waitWindows`, and it also ends when something can be read from one of the connections. These are the numbers from `connect`, or `bus.id` of the module [dbus](/docs/libraries/dbus). This window tells when a charger is plugged in:

```duoryn check
use dbus
use window

fn main() uses clock, connect, console, env, files, workspace {
    let w = openWindow(WindowOptions { title: "Charger" })?
    let bus = openBus("system")?
    hearBus(bus, "type='signal',sender='org.freedesktop.UPower',member='PropertiesChanged'")?
    while true {
        for one in busNews(bus, 0)? { if one.name == "PropertiesChanged" { print("news from", one.path) } }
        for event in nextEvents(w, 0)? { if event == Event.Close { return } }
        waitBeside([w], [bus.id], -1)
    }
}
```

Ask all of them without waiting first, and call `waitBeside` at the end of the round. What came together with an answer is already in your program, and then the connection itself stays silent.

On Windows it waits for the windows only. Give it a short time there and look at the connections in each round.

## Keys

A `Key` has a `name` and a `text`. Use the name for commands and the text for writing. Shift and the letter a give the name `a` and the text `A`. With Control or Alt the text is empty. Enter writes a line end, `\n`.

| Keys | Names |
| --- | --- |
| Letters, digits and signs | The character without Shift, such as `a`, `7` or `-` |
| Around the letters | `Enter`, `Escape`, `Backspace`, `Tab`, `Space`, `Shift`, `Control`, `Alt`, `Super`, `Menu` |
| Moving | `Left`, `Right`, `Up`, `Down`, `Home`, `End`, `PageUp`, `PageDown` |
| The rest | `Insert`, `Delete` and `F1` to `F12` |

A key that the user holds comes again and again as `Press`. It comes once as `Release` at the end. For a game remember which keys are down:

```duoryn check
use window

fn main() uses clock, connect, console, env, files, workspace {
    let w = openWindow(WindowOptions { title: "Hold the arrow keys" })?
    var held: Map<Text, Bool> = emptyMap()
    while true {
        for event in nextEvents(w, 100)? {
            match event {
                Press(key) { held[key.name] = true }
                Release(key) { held.remove(key.name) }
                // Another window has the keys now, so nobody tells when they go up.
                Focus(on) { if !on { held = emptyMap() } }
                Close { return }
                else {}
            }
        }
        if held.has("Right") && held.has("Up") { print("up and to the right") }
    }
}
```

## Chinese, Japanese and Korean

### typeAt
Say where the cursor of a text stands, so that an input method can write there.
Words: ime, input method, ibus, chinese, japanese, korean, pinyin, hangul, kana, composition, compositionstart, preedit, QInputMethod, ImmSetCompositionWindow

Thousands of characters do not fit on a keyboard. So people write the sound, and a program of the system, the input method, makes characters from it. It gets the keys first and needs to know where its list of words has to stand.

Give it the place of your cursor in pixels, and call `typeAt` again whenever the cursor has moved. Its texts then come as `Event.Compose`. With `done` a text is finished and belongs to yours. Before that it shows what the text may become, and the next `Compose` takes its place.

```duoryn check
use window

fn main() uses clock, connect, console, env, files, workspace {
    let w = openWindow(WindowOptions { title: "Write" })?
    var text = ""
    while true {
        typeAt(w, Some(Area { x: 20, y: 20, width: 2, height: 24 }))?
        for event in nextEvents(w, -1)? {
            var unfinished = ""
            match event {
                // Keys that the input method does not need come as usual.
                Press(key) { text += key.text }
                Compose(new, _, done) { if done { text += new } else { unfinished = new } }
                Close { return }
                else {}
            }
            print(text + unfinished)
        }
    }
}
```

With `None` the program gets all keys itself. Do this when no text is being written, and for a password. The result is `true` when an input method takes the keys.

- On Linux this works with IBus, which GNOME brings along. Without it `typeAt` does nothing.
- On Windows the system shows the unfinished text in a window of its own at the cursor. The finished one comes as `Event.Press`, so no `Compose` comes there.
- `field` of the module [ui](/docs/libraries/controls#field) does all this by itself.

## Fingers

On a touch screen the first finger works like the left button of a mouse, so a program has nothing to do for it. With `fingers: true` you get every finger by itself as the event `Finger`. Each has a number of its own as long as it stays on the screen. This works on Linux only. On Windows the fingers are always like a mouse.

```duoryn check
use window

fn main() uses clock, connect, console, env, files, workspace {
    let w = openWindow(WindowOptions { title: "Touch me", fingers: true })?
    var places: Map<Int, List<Int>> = emptyMap()
    while true {
        for event in nextEvents(w, -1)? {
            match event {
                Finger(number, x, y, step) {
                    match step {
                        Down, Move { places[number] = [x, y] }
                        Up, Gone { places.remove(number) }
                    }
                    print(places.len, "fingers on the screen")
                }
                Close { return }
                else {}
            }
        }
    }
}
```

## Files from other programs

### takeFiles, filesDropped
Let the user drop files on the window, and get them.
Words: drag and drop, drop files, dropEvent, ondrop, dataTransfer, WM_DROPFILES, DragAcceptFiles, xdnd, file manager, upload

Call `takeFiles` once after `openWindow`. Without it the file manager shows that nothing can be dropped here. `filesDropped` gives the files since the last call, each with its whole path. The last `Move` before them tells where the user has let them go.

```duoryn check
use window

fn main() uses clock, connect, console, env, files, workspace {
    let w = openWindow(WindowOptions { title: "Drop files here" })?
    takeFiles(w)?
    while true {
        for event in nextEvents(w, -1)? { if event == Event.Close { return } }
        for path in filesDropped(w) {
            print(path, "has", fileInfo(path)?[0], "bytes")
        }
    }
}
```

A dropped folder is one path. Only files come in this way, no texts and no pictures out of a browser.

### filesAbove
Find out whether the user holds files over the window now.
Words: dragover, dragenter, dragleave, drop zone, highlight, hover

Show then that they can be dropped here. Meanwhile the pointer comes as `Event.Move`.

```duoryn check
use draw
use window

fn main() uses clock, connect, console, env, files, workspace {
    let w = openWindow(WindowOptions { title: "Files", width: 300, height: 200 })?
    takeFiles(w)?
    var painter = Painter { width: w.width, height: w.height, scale: w.scale }
    while true {
        let ground = if filesAbove(w) { rgb(190, 230, 200) } else { rgb(240, 240, 240) }
        painter = paint(painter, [Shape { width: 3000.0, height: 3000.0, color: ground }])
        showPixels(w, painter.pixels, painter.width, painter.changed)?
        for event in nextEvents(w, -1)? {
            match event {
                Resize(width, height) { painter = resized(painter, width, height) }
                Expose(_, _, _, _) { painter = resized(painter, painter.width, painter.height) }
                Close { return }
                else {}
            }
        }
        for path in filesDropped(w) { print(path) }
    }
}
```

Windows tells of files only when they are dropped, so this is always `false` there.

## The clipboard

### copyText
Put a text on the clipboard, so that the user can paste it elsewhere.
Words: copy, clipboard, writeText, navigator.clipboard, SetClipboardData, QClipboard, Ctrl C

On Linux the text stays there as long as the program runs. Only texts work, no pictures or files.

```duoryn check
use window

fn main() uses clock, connect, env, files, workspace {
    let w = openWindow(WindowOptions { title: "Control and C copies the time" })?
    while true {
        for event in nextEvents(w, -1)? {
            match event {
                Press(key) { if key.control && key.name == "c" { copyText(w, intText(unixMillis()))? } }
                Close { return }
                else {}
            }
        }
    }
}
```

### askClipboard
Ask for the text on the clipboard. It comes as the event `Paste`.
Words: paste, clipboard, readText, GetClipboardData, Ctrl V

On Linux another program holds the text and has to send it first. So the call does not give the text itself, and `nextEvents` tells when it is there.

```duoryn check
use window

fn main() uses clock, connect, console, env, files, workspace {
    let w = openWindow(WindowOptions { title: "Control and V pastes" })?
    while true {
        for event in nextEvents(w, -1)? {
            match event {
                Press(key) { if key.control && key.name == "v" { askClipboard(w)? } }
                Paste(text) { print("pasted", text.len, "bytes:", text) }
                Close { return }
                else {}
            }
        }
    }
}
```

When the clipboard is empty or holds something else than text, Linux sends no `Paste` at all. Do not wait for it alone.

## How the window looks

### setTitle
Change the title of a window.
Words: document.title, window title, caption, setWindowTitle, SetWindowText

```duoryn check
use window

fn main() uses clock, connect, env, files, workspace {
    let w = openWindow(WindowOptions { title: "Keys: 0" })?
    var count = 0
    while true {
        for event in nextEvents(w, -1)? {
            match event {
                Press(_) {
                    count += 1
                    setTitle(w, "Keys: " + intText(count))?
                }
                Close { return }
                else {}
            }
        }
    }
}
```

### titleOf
Get the title that the window has now.
Words: document.title, windowTitle, GetWindowText, caption

```duoryn check
use window

fn main() uses clock, connect, env, files, workspace {
    let w = openWindow(WindowOptions { title: "Letter" })?
    while true {
        for event in nextEvents(w, -1)? {
            match event {
                // A star for what is not saved yet
                Press(_) { if !titleOf(w).startsWith("*") { setTitle(w, "*" + titleOf(w))? } }
                Close { return }
                else {}
            }
        }
    }
}
```

After `closeWindow` it is empty.

### setIcon
Give the window a picture for the bar of the desktop and the list of windows.
Words: favicon, app icon, taskbar, setWindowIcon, WM_SETICON, logo

The picture is a square with four bytes for each pixel: blue, green, red and how solid it is, from 0 to 255. Here `draw` paints it:

```duoryn check
use draw
use window

fn main() uses clock, connect, env, files, workspace {
    let w = openWindow(WindowOptions { title: "With an icon" })?
    let icon = paint(Painter { width: 64, height: 64, back: 0 }, [Shape { x: 4.0, y: 4.0, width: 56.0, height: 56.0, radius: 16.0, color: rgb(30, 140, 90) }])
    setIcon(w, 64, icon.pixels)?
    while true { for event in nextEvents(w, -1)? { if event == Event.Close { return } } }
}
```

With a number of bytes that does not fit the size you get an error. An icon for the menu of the desktop comes from the package, see [Files that install your program](/docs/tools/install-files).

### setPointer
Choose the form of the mouse pointer.
Words: cursor, css cursor, pointer, setCursor, SetCursor, hand, resize cursor, mouse

The forms are `"arrow"`, `"text"`, `"hand"`, `"wide"` and `"high"` for edges that move to the side or up and down, `"cross"`, `"move"` and `"wait"`. Every other name gives the arrow.

```duoryn check
use window

fn main() uses clock, connect, env, files, workspace {
    let w = openWindow(WindowOptions { title: "A hand on the left half" })?
    var width = w.width
    while true {
        for event in nextEvents(w, -1)? {
            match event {
                Move(x, _) { setPointer(w, if x < width / 2 { "hand" } else { "arrow" })? }
                Resize(wide, _) { width = wide }
                Close { return }
                else {}
            }
        }
    }
}
```

You can call it at each `Move`. When the form stays the same, nothing is sent.

### darkFrame
Ask for a dark or a light frame around the window.
Words: dark mode, title bar, theme, prefers-color-scheme, color-scheme

It changes the frame that the desktop draws, and not your picture. A desktop that does not know this leaves the frame as it is.

```duoryn check
use window

fn main() uses clock, connect, env, files, workspace {
    let w = openWindow(WindowOptions { title: "Press d for dark" })?
    var dark = false
    while true {
        for event in nextEvents(w, -1)? {
            match event {
                Press(key) {
                    if key.name == "d" {
                        dark = !dark
                        darkFrame(w, dark)?
                    }
                }
                Close { return }
                else {}
            }
        }
    }
}
```

### lessMotion
Find out whether the user wants less movement on the screen.
Words: prefers-reduced-motion, accessibility, animation, reduced motion, dizzy

Some people get ill from things that fly over the screen. They switch animations off in the settings of their system. Ask here before you move something only for its looks.

```duoryn check
use window

fn main() uses connect, console, env, files, workspace {
    let w = openWindow(WindowOptions { title: "Motion" })?
    print(if lessMotion(w) { "Show the end at once" } else { "Let it slide in" })
}
```

### bringForward
Bring a window to the front.
Words: focus window, raise, activate, SetForegroundWindow, to front, restore minimized

It also works for a window that is only an entry in the bar of the desktop. A desktop can refuse it while the user works with another program.

```duoryn check
use window

fn main() uses clock, connect, env, files, workspace {
    let w = openWindow(WindowOptions { title: "An alarm clock" })?
    let end = monotonicNanos() + 5000000000
    var rang = false
    while true {
        if !rang && monotonicNanos() >= end {
            rang = true
            bringForward(w)?
        }
        for event in nextEvents(w, if rang { -1 } else { 1000 })? { if event == Event.Close { return } }
    }
}
```

Use it only when the user waits for this window. A window that comes by itself takes the keys away from what somebody is writing.

## The whole screen, and the place of last time

### setForm, formOf
Show the window on the whole screen, as large as possible, in the bar or not at all, and ask how it stands.
Words: fullscreen, requestFullscreen, maximize, minimize, showFullScreen, ShowWindow, SW_MAXIMIZE, hide window, windowState, F11, kiosk, presentation

| Form | What the user sees |
| --- | --- |
| `WindowForm.Usual` | The size and the place that the user has chosen |
| `WindowForm.Maximized` | As large as the desktop allows, with its frame |
| `WindowForm.FullScreen` | The whole screen, without a frame |
| `WindowForm.Minimized` | Only an entry in the bar of the desktop |
| `WindowForm.Hidden` | Nothing. The window is there and waits until you show it again |

The user can change the form too, so ask `formOf` instead of remembering it.

```duoryn check
use window

fn main() uses clock, connect, env, files, workspace {
    let w = openWindow(WindowOptions { title: "F11 for the whole screen" })?
    while true {
        for event in nextEvents(w, -1)? {
            match event {
                Press(key) {
                    if key.name == "F11" { setForm(w, if formOf(w)? == WindowForm.FullScreen { WindowForm.Usual } else { WindowForm.FullScreen })? }
                    if key.name == "Escape" { setForm(w, WindowForm.Usual)? }
                }
                Close { return }
                else {}
            }
        }
    }
}
```

The desktop makes the change, so `formOf` can still give the old form for a moment. The new size comes as `Event.Resize`.

Before you hide a window, give the user another way back to it, such as the picture in the bar from `barIcon` of the module [ui](/docs/libraries/ui#barIcon).

### windowMemory
Keep the place, the size and the form of the window for the next start.
Words: remember position, save geometry, restoreGeometry, saveGeometry, window state, electron-window-state, GetWindowPlacement, last position, restore

It gives a short text. Put it into a file before the program ends, and hand it to `like` at the next start.

```duoryn check
use window

fn main() uses clock, connect, env, files, workspace {
    let file = "window.txt"
    // Without the file the text is empty, and the window opens as usual.
    let w = openWindow(WindowOptions { title: "Where you left me", like: readText(file, 100).getOr("") })?
    var open = true
    while open {
        for event in nextEvents(w, -1)? { if event == Event.Close { open = false } }
    }
    writeFile(file, windowMemory(w)?)?
}
```

Ask for it while the window is still open. When the place is no longer on the screen, because a second screen is gone, the desktop chooses one. A window that was hidden or in the bar comes back as usual.

### windowPlace
Get the place and the size of the window on the screen, in pixels.
Words: window position, screenX, screenY, GetWindowRect, geometry, frameGeometry, coordinates

It is the inside of the window, without its frame. This works on Linux only, and on Windows the result is an error. To bring a window back to its place use `windowMemory`, which works on both.

```duoryn check
use window

fn main() uses clock, connect, console, env, files, workspace {
    let w = openWindow(WindowOptions { title: "Move me" })?
    while true {
        for event in nextEvents(w, 1000)? { if event == Event.Close { return } }
        let place = windowPlace(w)?
        print(place.x, place.y, "with", place.width, "x", place.height)
    }
}
```

## Only one program at a time

### firstStart
Hand a second start of your program over to the one that runs already.
Words: single instance, one instance, requestSingleInstanceLock, mutex, already running, open file in running app

Somebody opens a second file while your program is open. Then the file belongs into the window that is there. Call `firstStart` before you open the window. The first start gets `true`. A later one gives its arguments to the first and gets `false`, so it can end.

```duoryn check
use window

fn main() uses args, clock, connect, console, env, files, workspace {
    if !firstStart("my-viewer", 10000)? { return }
    let w = openWindow(WindowOptions { title: "My viewer" })?
    if argCount() > 0 { print("show", arg(0)) }
    while true {
        for event in nextEvents(w, -1)? {
            match event {
                Start(words, folder) { print("show", toJson(words), "from the folder", folder) }
                Close { return }
                else {}
            }
        }
    }
}
```

The first program finds the arguments as the event `Start`, and its window comes to the front. `folder` is where the later start was made. You need it for a path that does not begin at the root.

- Choose a name that no other program takes, such as that of your package.
- Only programs on the screen of the same user reach each other.
- A program that has crashed leaves nothing behind that could block the next start.
- The number is the patience in milliseconds. When the first program hangs and answers nothing for so long, this start gets `true` and goes on alone.
