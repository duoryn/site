---
title: Windows of a program for Windows
group: Systems
summary: The operations of Windows itself: windows, the clipboard, the registry and shortcuts.
from: Windows of a program for Windows
---

These functions ask Windows directly. They work in programs that you build with `--target windows`, see [Programs for Windows](/docs/tools/programs-for-windows). On Linux the same program builds too, but there `systemWindow` gives an error, and the others do nothing and give an empty answer.

For a window you seldom need them. The modules [ui](/docs/libraries/ui) and [window](/docs/libraries/window) use them for you, and the same source then also works on Linux. What these modules do not have are the registry and shortcuts.

```duoryn check
fn main() uses console, files {
    if systemName() == "windows" {
        let name = systemValue("Software\\Microsoft\\Windows NT\\CurrentVersion", "ProductName")
        print("This is", name)
    } else {
        print("This program is not built for Windows")
    }
}
```

## The registry and shortcuts

The registry is where Windows and its programs keep settings. A key is like a folder, and it has texts with a name. In a text of Duoryn write each `\` twice.

### systemValue
Read a text from the registry, or write one.
Words: registry, regedit, RegGetValue, RegSetValueEx, winreg, HKEY_CURRENT_USER, HKCU, HKLM, settings

With two values it reads: first what the user has at this place, and otherwise what the computer has for all users. Without such a text the result is empty. With a third value it writes the text for the user, and tells whether that worked. It never writes for all users.

```duoryn check
fn main() uses console, files {
    let key = "Software\\my-notes"
    if !systemValue(key, "theme", "dark") { print("Windows has refused it") }
    print(systemValue(key, "theme"))
    // An empty name stands for the default text of the key.
    print(systemValue("Software\\Classes\\.txt", ""))
}
```

Only texts can be read and written, no numbers and no bytes. For the settings of your own program a file is simpler and works on every system.

### systemForget
Take one of your texts out of the registry.
Words: delete registry value, RegDeleteValue, RegDeleteKey, uninstall, clean up

A key goes away with its last text, when no other key is below it.

```duoryn check
fn main() uses console, files { print(systemForget("Software\\my-notes", "theme")) }
```

### systemShortcut
Make a shortcut that starts a program, for example in the start menu.
Words: lnk, link file, start menu, desktop icon, IShellLink, autostart

The first path is the new file and ends in `.lnk`. The second one is the program. Both are complete and have `\`, not `/`.

```duoryn check
fn main() uses console, env, files {
    let menu = environment("APPDATA")? + "\\Microsoft\\Windows\\Start Menu\\Programs\\"
    let program = (appDirectory() + "/notes.exe").replace("/", "\\")
    print(systemShortcut(menu + "My Notes.lnk", program))
}
```

It also tells the desktop to look at the registry again, for example after you have said there which files your program opens. With two empty texts it does only that. A program from `duoryn package --setup` gets its entry in the menu without your help, see [Files that install your program](/docs/tools/install-files).

## Only one start at a time

### systemStart, systemStarted
Hand the words of a second start to the program that runs already.
Words: single instance, mutex, named pipe, already running, FindWindow

`systemStart` gives `true` for the first program with this name. A later one gives its words to the first and gets `false`. The last value says how many milliseconds it waits for the first one before it goes on alone. `systemStarted` gives the first program the words of all later starts since the last call, one behind the other. They end its `systemEvents`.

```duoryn check
fn main() uses args, connect, console {
    let words = if argCount() > 0 { arg(0) } else { "" }
    if !systemStart("my-notes", words + "\n", 10000) { return }
    let id = systemWindow("My Notes", 400, 300)?
    while systemEvents(id, -1).len > 0 { for line in systemStarted().lines() { print("open", line) } }
}
```

`firstStart` of the module [window](/docs/libraries/window) does the same on Windows and on Linux. Take it unless you cannot use the module.

## A window by hand

### systemWindow
Open a window whose inside has this size in pixels.
Words: CreateWindowEx, WinMain, RegisterClass, HWND, win32

It gives the number of the window, which all others want as their first value.

```duoryn check
fn main() uses connect, console {
    let id = systemWindow("Colors", 320, 200)?
    let picture = bytes(4 * 320 * 200, 180)
    while true {
        let events = systemEvents(id, -1)
        for i in 0..events.len / 6 {
            match events[6 * i] {
                9 { systemPicture(id, picture, 320, 0, 0, 320, 200) }
                11 { systemChange(id, 6, 0, "") return }
                else {}
            }
        }
    }
}
```

### systemEvents
Wait for what happens in a window, and get it as numbers.
Words: GetMessage, PeekMessage, WndProc, message loop, WM_KEYDOWN, WM_PAINT, WM_CLOSE

The second value is how many milliseconds to wait, or -1 for as long as it takes. Each event has six numbers. The first one is its kind, and those that it does not need are 0.

| Kind | What has happened | The numbers behind it |
| --- | --- | --- |
| 1, 2 | A key goes down, a key goes up | Its number in Windows, then 1 for Shift plus 2 for Control plus 4 for Alt, its place on the keyboard, and the character that it writes alone |
| 3 | The pointer moves | x and y |
| 4 | The pointer leaves the window | |
| 5, 6 | A button goes down, a button goes up | x, y, then 1 for the left, 2 for the middle and 3 for the right one, and 2 for a double click |
| 7 | The wheel turns | x, y, to the right and down, 120 for each step |
| 8 | The inside has another size | Width and height |
| 9 | The window needs its picture again | |
| 10 | The keys belong to it or no longer | 1 or 0 |
| 11 | The user wants to close it | |
| 12 | The user has written a character | Its number in Unicode |
| 13 | It is on another screen now | How many pixels this has for 96 points |
| 14 | Somebody has started the program again | See `systemStart` |

```duoryn check
fn main() uses connect, console {
    let id = systemWindow("Write something", 320, 200)?
    while true {
        let events = systemEvents(id, -1)
        for i in 0..events.len / 6 {
            let kind = events[6 * i]
            if kind == 12 { print("character", events[6 * i + 1]) }
            if kind == 11 { return }
        }
    }
}
```

With -1 as the number of the window it waits for an event of any window and gives an empty list. The event stays there for the call with that window.

### systemPicture
Show a part of a picture in the window.
Words: BitBlt, StretchDIBits, SetDIBitsToDevice, WM_PAINT, GDI, framebuffer

The values are the window, the pixels, how many pixels a row has, and then x, y, width and height of the part. Each pixel has four bytes: blue, green, red and one that does not count. The part appears at the same place of the window.

```duoryn check
fn main() uses clock, connect, console {
    let id = systemWindow("Gray", 200, 100)?
    let shown = systemPicture(id, bytes(4 * 200 * 100, 128), 200, 0, 0, 200, 100)
    print(shown)
    sleepMillis(2000)
}
```

It gives `false` when the part does not lie inside the picture or the window is gone.

### systemChange
Change the title, the pointer, the frame or the smallest size of a window, or close it.
Words: SetWindowText, SetCursor, LoadCursor, DestroyWindow, SetForegroundWindow, dark title bar, SetClipboardData

The second value says what to change:

| Number | What changes | The third and the fourth value |
| --- | --- | --- |
| 1 | The title | 0 and the title |
| 2 | The form of the pointer | Its number in Windows: 32512 is the arrow, 32513 the one for text and 32649 the hand |
| 3 | The frame | 1 for a dark one and 0 for a light one |
| 4 | The smallest size of the inside | The width plus 4294967296 times the height |
| 5 | The clipboard | 0 and the text |
| 6 | It closes the window | |
| 7 | It brings the window to the front | |

```duoryn check
fn main() uses clock, connect, console {
    let id = systemWindow("Before", 300, 200)?
    print(systemChange(id, 1, 0, "After"))
    systemChange(id, 3, 1, "")
    systemChange(id, 4, 300 + 4294967296 * 200, "")
    sleepMillis(2000)
    systemChange(id, 6, 0, "")
}
```

### systemIcon
Give a window its picture for the frame and the bar of the desktop.
Words: WM_SETICON, CreateIcon, taskbar icon, ico

It is a square with four bytes for each pixel: blue, green, red and how solid it is.

```duoryn check
fn main() uses clock, connect, console {
    let id = systemWindow("With an icon", 300, 200)?
    print(systemIcon(id, 32, bytes(4 * 32 * 32, 255)))
    sleepMillis(2000)
}
```

### systemClipboard
Read the text on the clipboard.
Words: GetClipboardData, CF_UNICODETEXT, paste, Ctrl V

It is empty when there is no text. Lines end with `\r\n`, as programs of Windows write them. `systemChange` with 5 puts a text there.

```duoryn check
fn main() uses connect, console {
    let id = systemWindow("Clipboard", 300, 200)?
    print(systemClipboard(id).replace("\r\n", "\n"))
}
```

### systemScreen
Ask for the size of the screen and for its fineness.
Words: GetSystemMetrics, GetDpiForSystem, dpi, resolution, scaling, high dpi, reduced motion

The list has four numbers: how many pixels the screen has for 96 points, its width, its height, and 1 when the user wants movements on the screen, otherwise 0.

```duoryn check
fn main() uses connect, console {
    let screen = systemScreen()
    if screen.len == 4 { print(screen[1], "x", screen[2], "pixels, scaled to", screen[0] * 100 / 96, "percent") }
}
```
