---
title: Buttons, fields and menus
group: Desktop
summary: Everything that people click, type into and choose from in a window, with keys, mouse and fingers.
module: ui
types: ui
---

```duoryn check
use ui

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Guests", width: 420, height: 400 })?
    var guests = ["Ada", "Bo"]
    var name = ""
    while picture()? {
        column(Look { pad: 20.0, grow: 1.0 })
        heading(intText(guests.len) + " guests")
        row(Look {})
        name = field("name", name, Entry { hint: "Another name", grow: 1.0 })
        if (buttonWith("Add", Push { main: true }) || entered("name")) && name != "" {
            guests.push(name)
            name = ""
        }
        end()
        var gone = -1
        for i, guest in guests {
            row(Look {})
            words(guest, Type { grow: 1.0 })
            if buttonWith("Remove", Push { quiet: true }) { gone = i }
            end()
        }
        if gone >= 0 { guests.remove(gone) }
        end()
    }
}
```

A control is a function that you call in every round of the loop. It shows itself and tells at the same place what the user has done. Nothing has to be registered, and the control keeps no data of yours: you give it the value, and it gives the new one back. If the loop is new to you, read [Windows and layout](/docs/libraries/ui) first.

| You want | Use |
| --- | --- |
| A button | `if button("Save") { ... }` |
| Yes or no | `done = tick("Done", done)` or `sound = toggle("Sound", sound)` |
| One of a few | `size = choice(["Small", "Large"], size)` |
| One of many | `country = dropDown(countries, country, Drop {})` |
| A text from the user | `name = field("name", name, Entry {})` |
| A password | `Entry { secret: true }` |
| A longer text | `Entry { lines: 6 }` |
| A question in the middle of the window | `dialog(Look {})` ... `end()` |
| A menu at the top | `menuBar()`, `menu("File")`, `item("Save")` |
| A menu for the right button of the mouse | `contextMenu()` behind the thing it belongs to |
| A short message | `notice("Saved")` |
| A message on the desktop | `noticeOutside` on [the page before](/docs/libraries/ui#noticeOutside) |
| Files from the file manager | `for path in droppedFiles("pictures") { ... }` |
| A key of the keyboard | `if pressed("Control+s") { ... }` |

Sliders, tabs, tables, number fields and calendars stand on [the next page](/docs/libraries/tables-and-files).

All controls work with the mouse, with the keyboard and with a finger. The Tab key goes from one to the next, and Enter or the space bar presses the one that has the keys. You do not need to do anything for that. Screen readers on Linux know all of them, too.

Do not change a list while you still go through it. Remember the row, as `gone` does here, and remove it after the loop.

## Buttons

### button
A button with a text. It is true in the one round in which the user has clicked it.
Words: onclick, click handler, press, submit, QPushButton, onPress, clicked

Two buttons in one window can have the same text.

```duoryn check
use ui

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Counter", width: 260, height: 140 })?
    var count = 0
    while picture()? {
        column(Look { pad: 20.0 })
        label(intText(count))
        if button("Count") { count += 1 }
        end()
    }
}
```

### buttonWith
A button that stands out, warns, has a picture or cannot be used now.
Words: primary button, disabled, icon button, danger, loading button, toolbar button, outline, ghost button, aria-busy

`Push` says how it looks. `main` is for what most people want next, `danger` for what deletes, `quiet` for a button without a border. With `off` nobody can press it. `busy` is for work that is not done yet: it does nothing, but the keys stay at it.

```duoryn check
use ui

const TRASH = "M4 7h16 M9 7V4h6v3 M6 7l1 13h10l1-13"

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Letter", width: 420, height: 220 })?
    var text = "Dear Ada"
    while picture()? {
        column(Look { pad: 20.0 })
        text = field("text", text, Entry { lines: 3 })
        row(Look {})
        if buttonWith("Send", Push { main: true, off: text == "" }) { notice("Sent") }
        if buttonWith("Delete", Push { danger: true, icon: TRASH }) { text = "" }
        // Only a picture. The hint says what it means.
        if buttonWith("", Push { quiet: true, icon: "M6 9l6 6 6-6" }) { notice("Later") }
        hint("Send it later")
        end()
        end()
    }
}
```

`icon` is a path as SVG writes it, in a square of 24 by 24 points. It is drawn as a line.

### hint
Explain the control just before it with a few words.
Words: tooltip, title attribute, help text, hover text, setToolTip, aria-description

The words appear when the pointer rests on the control, when a finger stays on it, or when the Tab key has come there.

```duoryn check
use ui

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Backup", width: 300, height: 120 })?
    while picture()? {
        column(Look { pad: 20.0 })
        if button("Back up now") { notice("Done") }
        hint("Copies all notes to the second disk")
        end()
    }
}
```

## Yes, no and one of several

### tick, toggle
Ask for yes or no, as a box to tick or as a switch.
Words: checkbox, switch, toggle button, boolean input, QCheckBox, check, on off

Both give the new state, so write the result back into your variable. Take a `tick` for a part of a form and a `toggle` for what works at once.

```duoryn check
use ui

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Options", width: 300, height: 160 })?
    var gift = false
    var dark = false
    while picture()? {
        column(Look { pad: 20.0 })
        gift = tick("It is a gift", gift)
        let now = toggle("Dark window", dark)
        if now != dark { useTheme(plainTheme(now)) }
        dark = now
        end()
    }
}
```

### choice
Let the user choose one of a few words that stand side by side.
Words: radio button, segmented control, button group, option, QRadioButton, radio group

It takes and gives the number of the chosen one. The first has the number 0.

```duoryn check
use ui

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Coffee", width: 340, height: 140 })?
    let sizes = ["Small", "Medium", "Large"]
    let prices = ["2.00", "2.60", "3.20"]
    var size = 1
    while picture()? {
        column(Look { pad: 20.0 })
        size = choice(sizes, size)
        label(sizes[size] + " costs " + prices[size])
        end()
    }
}
```

### dropDown
Let the user choose one of many texts from a list that opens below.
Words: select, combobox, dropdown, picker, autocomplete, option list, QComboBox, searchable select

It gives the number of the chosen text. Begin with -1 when nothing is chosen yet, and the `hint` stands there. From 12 entries on the list has a field to search in it. `Drop` changes that, the width and how many entries can be seen at once.

```duoryn check
use ui

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Delivery", width: 360, height: 300 })?
    let cities = ["Berlin", "Lisbon", "London", "Madrid", "Oslo", "Paris", "Prague", "Rome", "Vienna", "Warsaw"]
    var city = -1
    while picture()? {
        column(Look { pad: 20.0, align: Align.Left })
        city = dropDown(cities, city, Drop { hint: "Your city", width: 200.0 })
        if city >= 0 { label("We deliver to " + cities[city]) }
        end()
    }
}
```

## Fields for text

### field
A field in which the user writes a text. It gives the new text.
Words: input, textarea, text box, text field, password, placeholder, editor, QLineEdit, QTextEdit, onchange, contenteditable

The first value is the name of the field, and every field of a window needs another one. The user does not see it, but a screen reader reads it out. So choose a word that says what belongs there. Selecting, copying, pasting, undo and a menu for the right button of the mouse work by themselves.

```duoryn check
use ui

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "New account", width: 380, height: 360 })?
    var mail = ""
    var password = ""
    var about = ""
    while picture()? {
        let wrong = mail != "" && !mail.contains("@")
        column(Look { pad: 20.0 })
        mail = field("mail", mail, Entry { hint: "Mail address", wrong: wrong })
        if wrong { words("An address has an @", Type { color: theme().colors.danger.strong }) }
        password = field("password", password, Entry { hint: "Password", secret: true })
        about = field("about", about, Entry { hint: "About you", lines: 4 })
        if buttonWith("Create", Push { main: true, off: mail == "" || wrong || password.len < 8 }) { notice("Welcome") }
        end()
    }
}
```

| In `Entry` | What it does |
| --- | --- |
| `hint` | Stands there while the field is empty |
| `secret: true` | Shows dots, for a password |
| `lines: 4` | Makes room for a longer text, which scrolls when it needs more |
| `lines: 1, most: 6` | Begins with one line, gets higher with the text up to six, and then scrolls |
| `align: Align.Right`, `even: true` | For amounts: the text at the end of the field, and digits of equal width |
| `wrong: true` | Gives the field a red border. Your program decides when |
| `fixed: true` | The text can be selected and copied, but not changed |
| `code: true`, `numbers: true` | For the text of a program: letters of equal width, and the number of each line |
| `colors` | A function that gives parts of the text a color of their own |
| `bare: true` | Only the text, without a border and a ground, so that you draw them yourself |

A field that grows is for messages. Enter begins a new line in it, so this one sends with a button or with Control and Enter:

```duoryn check
use ui

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Message", width: 380, height: 300 })?
    var said = ["Where are you?"]
    var text = ""
    while picture()? {
        column(Look { pad: 16.0, grow: 1.0 })
        for line in said { words(line, Type { wrap: true }) }
        space(1.0)
        row(Look { stand: Stand.Bottom })
        text = field("Your message", text, Entry { most: 6, grow: 1.0, wrap: true })
        let key = keyIn("Your message")
        if (buttonWith("Send", Push { main: true }) || key.name == "Enter" && key.control) && text != "" {
            said.push(text)
            text = ""
        }
        end()
        end()
    }
}
```

People who write Chinese, Japanese or Korean use the input method of their desktop in every field. The unfinished text stands in the field, and the list of words below the cursor. On Linux this needs IBus, which GNOME brings along. On Windows the unfinished text has a window of its own. A field with `secret` gets the keys alone.

`colors` gets the whole text and the part that can be seen, as two places in bytes. It returns a list of `Ink`:

```duoryn check
use ui

// Everything behind // gets green.
fn comments(text: Text, from: Int, to: Int) -> List<Ink> uses none {
    var inks = emptyList<Ink>()
    var at = from
    for line in text.slice(from, to).split("\n") {
        let start = line.indexOf("//")
        if start < line.len { inks.push(Ink { from: at + start, to: at + line.len, color: rgb(20, 122, 72) }) }
        at += line.len + 1
    }
    return inks
}

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Source", width: 440, height: 240 })?
    var source = "let cups = 12 // on the shelf\nprint(cups)\n"
    while picture()? {
        column(Look { pad: 16.0 })
        source = field("source", source, Entry { lines: 8, code: true, numbers: true, colors: comments })
        end()
    }
}
```

### entered
True when the user has just pressed Enter in this field.
Words: on submit, enter key, onkeydown enter, returnPressed, form submit, search on enter

It is for fields with one line. In a longer one the key Enter begins a new line.

```duoryn check
use ui

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Chat", width: 380, height: 300 })?
    var said = ["Hello!"]
    var text = ""
    while picture()? {
        column(Look { pad: 16.0, grow: 1.0 })
        scroll("said", Look { grow: 1.0 })
        for line in said { words(line, Type { wrap: true }) }
        end()
        text = field("text", text, Entry { hint: "Write and press Enter" })
        if entered("text") && text != "" {
            said.push(text)
            text = ""
        }
        end()
    }
}
```

### focusField, isFocused
Put the cursor into a field, or ask whether it is there.
Words: focus, autofocus, setFocus, activeElement, blur, has focus, cursor

Call `focusField` once, when something opens or a button is pressed. In every round it would take the keys from every other field. You can call it in front of the loop, so that the user can write at once.

```duoryn check
use ui

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Search", width: 360, height: 160 })?
    var query = ""
    focusField("query")
    while picture()? {
        if pressed("Control+f") { focusField("query") }
        column(Look { pad: 20.0 })
        query = field("query", query, Entry { hint: "Search" })
        words(if isFocused("query") { "Enter begins the search" } else { "Control and F go to the search" }, Type { color: theme().colors.soft })
        end()
    }
}
```

### keyIn
The key that the user has just pressed in this field.
Words: keydown, onkeydown, key event, arrow keys in input, autocomplete, suggestions

It gives a `Key`, whose `name` is empty when there is none. Use it for the arrow keys in a list below a field. `pressed` does not tell of keys that a field needs itself.

```duoryn check
use ui

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Go to", width: 320, height: 240 })?
    let places = ["Garden", "Garage", "Gate", "House"]
    var text = ""
    var at = 0
    while picture()? {
        column(Look { pad: 20.0 })
        text = field("place", text, Entry { hint: "Where to?" })
        let found = places.filter(place => place.lower().contains(text.lower()))
        match keyIn("place").name {
            "Down" { at += 1 }
            "Up" { at -= 1 }
            else {}
        }
        at = max(0, min(at, found.len - 1))
        for i, place in found { words(place, Type { bold: i == at }) }
        if entered("place") && found.len > 0 { text = found[at] }
        end()
    }
}
```

### selectIn, selectedIn, cursorIn
Select a part of a field, ask what the user has selected, and where the cursor stands.
Words: setSelectionRange, selectionStart, selection, highlight, find in text, caret position, textCursor

All places are bytes of the text, as in `slice`. `selectIn` also scrolls to the place and puts the cursor into the field. `selectedIn` gives the beginning and the end, which are the same when nothing is selected.

```duoryn
use ui

fn main() uses clock, connect, console, env, files, workspace {
    openUnseen(Unseen { width: 400, height: 200 })?
    var text = "one two three"
    act([Act.Click("Find two")])
    while picture()? {
        column(Look { pad: 20.0 })
        text = field("text", text, Entry { lines: 3 })
        if button("Find two") {
            let at = text.indexOf("two")
            selectIn("text", at, at + 3)
        }
        end()
    }
    let part = selectedIn("text")
    print(part[0], part[1])
    print(text.slice(part[0], part[1]))
    print(cursorIn("text"))
}
```

```output
4 7
two
7
```

`indexOf` gives the length of the text when it finds nothing, so ask for that before you select.

## Lists and trees

### rowButton
A whole row that the user can click, with contents of your own.
Words: list item, clickable row, list group, menu item, sidebar item, ListTile, card button

The contents follow up to `end()`. The first value is a name that you choose. Every row of a window needs a name of its own. When two have the same one, a click on one of them counts for both. So take the number of the row when texts can be equal.

```duoryn check
use ui

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Mail", width: 360, height: 220 })?
    let letters = [["Ada", "The plans"], ["Bo", "Lunch?"], ["Cy", "Photos"]]
    var chosen = 0
    while picture()? {
        column(Look { pad: 16.0, gap: 2.0 })
        for i, letter in letters {
            if rowButton("letter " + intText(i), Look { pad: 10.0, radius: 6.0, color: if i == chosen { theme().colors.chosen } else { 0 } }) { chosen = i }
            words(letter[0], Type { bold: true, width: 60.0 })
            words(letter[1], Type { grow: 1.0 })
            end()
        }
        end()
    }
}
```

### tree, branch, leaf
Show folders or chapters that open and close.
Words: tree view, file explorer, treeview, nested list, folders, collapse, expand, accordion, details summary, QTreeView

`tree` holds everything up to its `end()`. `branch` is true while it is open. Only then describe what lies in it, and close it with another `end()`. So a program reads only the folders that are open. `leaf` is true when the user has just chosen it.

```duoryn check
use ui

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Book", width: 420, height: 300 })?
    var shown = "Nothing chosen"
    while picture()? {
        row(Look { grow: 1.0, pad: 16.0 })
        tree("book", Look { width: 180.0, color: theme().colors.panel })
        for part in ["Morning", "Evening"] {
            if branch(part) {
                for chapter in 1..4 { if leaf("Chapter " + intText(chapter)) { shown = treeAt("book") } }
                end()
            }
        }
        if leaf("The end") { shown = "The end" }
        end()
        label(shown)
        end()
    }
}
```

The arrow keys move in the tree, open and close. In one branch every name can stand only once.

### branchWith, leafWith
The same with a small picture in front of the name.
Words: folder icon, file icon, tree icon

The picture is a path as SVG writes it, in a square of 24 by 24 points.

```duoryn check
use ui

const FOLDER = "M3 6h6l2 2h10v11H3z"
const FILE = "M6 3h8l4 4v14H6z M14 3v4h4"

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Files", width: 300, height: 240 })?
    while picture()? {
        tree("files", Look { grow: 1.0 })
        if branchWith("src", FOLDER) {
            if leafWith("main.duo", FILE) { notice(treeAt("files")) }
            end()
        }
        if leafWith("README.md", FILE) { notice(treeAt("files")) }
        end()
    }
}
```

### treeAt, openBranch
Ask which row of a tree is chosen, and open or close a branch from the program.
Words: selected node, expand all, collapse all, current item, path, selection

A path has all names with `/` between them, such as `src/main.duo`. Without a chosen row it is empty.

```duoryn
use ui

fn main() uses clock, connect, console, env, files, workspace {
    openUnseen(Unseen { width: 300, height: 200 })?
    openBranch("files", "src", true)
    act([Act.Click("main.duo")])
    while picture()? {
        tree("files", Look { grow: 1.0 })
        if branch("src") {
            let _ = leaf("main.duo")
            let _ = leaf("test.duo")
            end()
        }
        end()
    }
    print(treeAt("files"))
}
```

```output
src/main.duo
```

## Dialogs and popups

### dialog
Ask something in the middle of the window, and keep everything else waiting.
Words: modal, alert, confirm, prompt, message box, overlay, QDialog, QMessageBox, sheet, are you sure

The dialog is there as long as you describe it, so a variable says whether it is open. It lies on top of everything, wherever in the round you describe it. Its contents stand in a column up to `end()`. Enter presses the button with `main: true` when no control has the keys. Escape closes nothing by itself, so ask for it with `pressed`.

```duoryn check
use ui

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Notes", width: 480, height: 280 })?
    var text = "Milk, bread and apples"
    var asks = false
    while picture()? {
        column(Look { pad: 20.0 })
        text = field("text", text, Entry { lines: 4 })
        if button("Delete") { asks = true }
        end()
        if asks {
            dialog(Look { width: 320.0 })
            heading("Delete this note?")
            row(Look {})
            space(1.0)
            if button("Keep") || pressed("Escape") { asks = false }
            if buttonWith("Delete it", Push { danger: true }) {
                text = ""
                asks = false
            }
            end()
            end()
        }
    }
}
```

### popup, openPopup, closePopup
Open a small panel below a button, for a few more controls.
Words: popover, dropdown panel, flyout, floating panel, show popup, QMenu popup, bubble

Put `popup` directly behind the control to which it belongs. It is `true` while it is open, and then its contents follow up to `end()`. A click beside it or the key Escape closes it, and so does `closePopup`. With `item` in it, it is a menu.

```duoryn check
use ui

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Photos", width: 420, height: 260 })?
    var small = false
    var query = ""
    while picture()? {
        column(Look { pad: 20.0, align: Align.Left })
        if button("Filter") { openPopup("filter") }
        if popup("filter", Look { width: 220.0 }) {
            query = field("query", query, Entry { hint: "In the name" })
            small = tick("Small ones too", small)
            if button("Done") { closePopup() }
            end()
        }
        label(if query == "" { "All photos" } else { "Photos with " + query })
        end()
    }
}
```

### popupWith
A popup at another side of its control.
Words: placement, popover position, tooltip placement, anchor, align, above, floating ui

`Place` has the side, the edge at which it begins and the distance. Without room there it takes the other side.

```duoryn check
use ui

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Call", width: 360, height: 240 })?
    while picture()? {
        column(Look { pad: 20.0, grow: 1.0, align: Align.Left })
        space(1.0)
        if button("Hang up") { openPopup("sure") }
        if popupWith("sure", Place { side: Side.Above, distance: 8.0 }, Look {}) {
            label("The call is still running.")
            if buttonWith("End it", Push { danger: true }) { closePopup() }
            end()
        }
        end()
    }
}
```

### popupOpen, popupClosed
Whether a popup is open, and whether it has just closed.
Words: is open, on close, onOpenChange, dismiss, visible

`popupClosed` is true in the one round after it has closed, however that happened. Use it to keep what the user has set there.

```duoryn check
use ui

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Name", width: 360, height: 200 })?
    var name = "Ada"
    var draft = ""
    while picture()? {
        column(Look { pad: 20.0, align: Align.Left })
        label("Hello " + name)
        if buttonWith("Change", Push { on: popupOpen("name") }) {
            draft = name
            openPopup("name")
        }
        if popup("name", Look { width: 200.0 }) {
            draft = field("draft", draft, Entry {})
            if entered("draft") { closePopup() }
            end()
        }
        if popupClosed("name") && draft != "" { name = draft }
        end()
    }
}
```

## Menus

### menuBar, menu
A row of menus at the top of the window, such as File and View.
Words: menu bar, file menu, application menu, navbar, QMenuBar, toolbar, submenu, nested menu

`menuBar` holds the menus up to its `end()`, and every `menu` holds its entries up to an `end()` of its own. A `menu` inside of a `menu` opens at its side. Describe all entries in every round, also while the menu is closed. So their keys work at any time. The key F10 opens the first menu.

```duoryn check
use ui

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Letter", width: 480, height: 300 })?
    var text = ""
    var size = 14
    while picture()? {
        menuBar()
        menu("File")
        if itemWith("New", Item { key: "Control+n" }) { text = "" }
        divider()
        if itemWith("Quit", Item { key: "Control+q" }) { break }
        end()
        menu("View")
        menu("Size")
        for points in [12, 14, 18] { if itemWith(intText(points), Item { on: size == points, dot: true }) { size = points } }
        end()
        end()
        end()
        column(Look { pad: 16.0 })
        text = field("text", text, Entry { lines: 6, size: toFloat(size), hint: "Dear Ada" })
        end()
    }
}
```

### item, itemWith
An entry of a menu. It is true when the user has chosen it, also with its key.
Words: menu item, keyboard shortcut, accelerator, hotkey, checkmark, QAction, command, ctrl+s

`Item` has a `key` such as `Control+s`, a tick with `on`, a dot for one of several with `dot`, and `off` for what cannot be used now. With `stays: true` the menu stays open after a click, for several ticks in a row.

```duoryn
use ui

fn main() uses clock, connect, console, env, files, workspace {
    openUnseen(Unseen { width: 400, height: 300 })?
    act([Act.Click("File"), Act.Click("Save"), Act.Press("Control+s"), Act.Click("File"), Act.Click("Print")])
    while picture()? {
        menuBar()
        menu("File")
        if itemWith("Save", Item { key: "Control+s" }) { print("saved") }
        if item("Print") { print("printed") }
        end()
        end()
    }
}
```

```output
saved
saved
printed
```

### contextMenu, menuTarget
A menu for the right button of the mouse, for a long press with a finger and for the menu key.
Words: right click menu, context menu, oncontextmenu, long press menu, popup menu, secondary click

It belongs to what you have described just before it, such as a row, a field or a card. The keys of its entries work while that row has the focus. With one menu for each row, as here, the loop knows the row.

```duoryn check
use ui

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Results", width: 320, height: 220 })?
    var results = ["42", "7", "-2"]
    while picture()? {
        var gone = -1
        column(Look { pad: 16.0, gap: 2.0 })
        for i, result in results {
            let _ = rowButton(intText(i), Look { pad: 8.0, radius: 6.0 })
            words(result, Type { grow: 1.0 })
            end()
            contextMenu()
            if item("Copy") { setClipboard(result)? }
            if itemWith("Remove", Item { danger: true, key: "Delete" }) { gone = i }
            end()
        }
        end()
        if gone >= 0 { results.remove(gone) }
    }
}
```

One menu can also serve a whole list: put it behind the list, and `menuTarget()` gives the name of the row, field or control on which it was opened. The `key` of an entry does not work in such a menu. Give each row its own menu when you want keys.

```duoryn
use ui

fn main() uses clock, connect, console, env, files, workspace {
    openUnseen(Unseen { width: 400, height: 300 })?
    act([Act.RightClick("Bread"), Act.Click("Buy")])
    while picture()? {
        scroll("list", Look { height: 200.0 })
        for name in ["Milk", "Bread"] {
            let _ = rowButton(name, Look { height: 30.0 })
            label(name)
            end()
        }
        end()
        contextMenu()
        if item("Buy") { print("buy " + menuTarget()) }
        end()
    }
}
```

```output
buy Bread
```

### menuHeading
A small heading over some entries of a menu.
Words: menu section, group label, optgroup, menu title, separator with text

```duoryn check
use ui

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "View", width: 320, height: 240 })?
    var names = true
    var sizes = false
    while picture()? {
        menuBar()
        menu("View")
        menuHeading("Show")
        if itemWith("Names", Item { on: names, stays: true }) { names = !names }
        if itemWith("Sizes", Item { on: sizes, stays: true }) { sizes = !sizes }
        end()
        end()
        label(if sizes { "With sizes" } else { "Without sizes" })
    }
}
```

### menuWith
A menu whose panel is wider or has other colors.
Words: menu width, styled menu, menu panel, custom dropdown

Its `Look` is for the panel that opens and not for the word in the bar.

```duoryn check
use ui

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Places", width: 400, height: 240 })?
    while picture()? {
        menuBar()
        menuWith("Places", Look { leastWidth: 260.0, radius: 2.0 })
        if item("Home") { notice("Home") }
        if item("The garden behind the house") { notice("Garden") }
        end()
        end()
    }
}
```

### itemBox
An entry of a menu with contents of your own, such as a color or two lines.
Words: custom menu item, rich menu, menu with icons, color picker menu, template

Its contents stand in a row up to `end()`. The result is a `Touch`: `clicked` when it was chosen, and `hot` while it is the marked entry.

```duoryn check
use ui

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Colors", width: 360, height: 240 })?
    let colors = [rgb(208, 54, 56), rgb(24, 140, 84), rgb(53, 99, 240)]
    var chosen = 0
    while picture()? {
        column(Look { pad: 20.0, align: Align.Left })
        if button("Color") { openPopup("color") }
        if popup("color", Look { pad: 5.0, gap: 0.0, width: 140.0 }) {
            for i, name in ["Red", "Green", "Blue"] {
                let entry = itemBox(name, Item {})
                row(Look { width: 14.0, height: 14.0, radius: 7.0, color: colors[i] })
                end()
                words(name, Type { color: if entry.hot { theme().colors.onPicked } else { theme().colors.text } })
                end()
                if entry.clicked { chosen = i }
            }
            end()
        }
        words("A word in this color", Type { color: colors[chosen], bold: true })
        end()
    }
}
```

### menuBox, menuPanel
A menu whose word in the bar or in another menu has contents of your own.
Words: custom submenu, menu trigger, avatar menu, account menu, menu with picture

`menuBox` holds what the user clicks, up to an `end()`. Then `menuPanel` holds the entries, up to another `end()`. The two calls belong together, also while the menu is closed.

```duoryn check
use ui

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Shop", width: 420, height: 240 })?
    while picture()? {
        menuBar()
        let account = menuBox("Account", Item {})
        row(Look { width: 16.0, height: 16.0, radius: 8.0, color: theme().colors.good.strong })
        end()
        words("Ada", Type { bold: account.hot })
        end()
        menuPanel(Look { leastWidth: 160.0 })
        if item("My orders") { notice("No orders yet") }
        if item("Sign out") { break }
        end()
        end()
    }
}
```

## Notices

### notice
Show a short message in a corner, which goes away by itself.
Words: toast, snackbar, notification, flash message, alert, status message

It stays for four seconds, and longer while the pointer is on it. Several of them stand below each other. Call it once, when something has happened.

```duoryn check
use ui

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Form", width: 400, height: 220 })?
    while picture()? {
        column(Look { pad: 20.0 })
        if button("Save") { notice("Saved") }
        end()
    }
}
```

`notices` in the theme says in which corner they stand, how many there are at most and how long they stay. This message is only in your window. One that the user also sees while the window is hidden comes from [`noticeOutside`](/docs/libraries/ui#noticeOutside).

### noticeWith, noticeUsed
A message with a button in it, such as Undo.
Words: undo, toast action, snackbar action, error message, colored toast, duration

`Notice` has an `action`, a color for the edge, a `sign` such as `"M5 12l5 5 9-10"` for a tick, and a time in milliseconds. `noticeUsed` is true when the user has pressed the action. It wants the text of the action, or the `name` of the notice when you gave one.

```duoryn
use ui

fn main() uses clock, connect, console, env, files, workspace {
    openUnseen(Unseen { width: 400, height: 300 })?
    act([Act.Click("Clear"), Act.Click("Undo")])
    var names = ["Ada", "Bo"]
    var kept = names
    while picture()? {
        if button("Clear") {
            kept = names
            names = []
            print(names.len)
            noticeWith("Cleared", Notice { action: "Undo", color: theme().colors.warn.strong })
        }
        if noticeUsed("Undo") { names = kept }
    }
    print(names.len)
}
```

```output
0
2
```

### closeNotice
Take a message away before its time is over.
Words: dismiss toast, hide notification, clear message

It wants the same name as `noticeUsed`, so give the notice a `name`.

```duoryn check
use ui

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Network", width: 400, height: 220 })?
    while picture()? {
        row(Look { pad: 20.0 })
        if button("Lose the network") { noticeWith("No network", Notice { name: "network", millis: 3600000 }) }
        if button("Find it again") { closeNotice("network") }
        end()
    }
}
```

## Files from other programs

### droppedFiles
The files that the user has just dropped here, from the file manager or another program.
Words: drag and drop, drop files, ondrop, dataTransfer, file upload, dropzone, dropEvent, TkinterDnD, attach

The name is that of a control, a zone or a field. `""` stands for the whole window. Each file comes with its whole path, and a folder is one path too. Ask in every round: a window that never asks takes no files at all.

```duoryn check
use ui

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Album", width: 420, height: 300 })?
    var photos = emptyList<Text>()
    while picture()? {
        column(Look { pad: 20.0, grow: 1.0 })
        control("Photos", Look { height: 90.0, radius: 8.0, line: 2.0, lineColor: if filesOver("Photos") { theme().colors.accent.strong } else { theme().colors.line }, align: Align.Center, stand: Stand.Middle })
        says(Says { role: "picture", name: "Photos" })
        label("Drop photos here")
        end()
        for path in droppedFiles("Photos") { if path.lower().endsWith(".png") { photos.push(path) } else { notice("Only PNG files") } }
        for photo in photos { label(photo) }
        end()
    }
}
```

`askFile` of [the next page](/docs/libraries/tables-and-files) lets the user choose files in a dialog. Offer both, because not everybody can drag.

A test drops files with `Act.Files`. It finds a control by its name, and a `zone` only after `says`:

```duoryn
use ui

fn main() uses clock, connect, console, env, files, workspace {
    openUnseen(Unseen { width: 300, height: 200 })?
    act([Act.Files("Photos", ["/home/ann/cat.png", "/home/ann/two dogs.png"])])
    while picture()? {
        zone("Photos", Look { pad: 20.0 })
        says(Says { role: "picture", name: "Photos" })
        label("Drop photos here")
        end()
        for path in droppedFiles("Photos") { print(path) }
    }
}
```

```output
/home/ann/cat.png
/home/ann/two dogs.png
```

### filesOver
Whether the user holds files over this place now and could let them go.
Words: dragover, dragenter, dragleave, drop target, highlight drop zone, hover files

Show then where the files will go. The names are those of `droppedFiles`. Windows tells of files only when they are dropped, so this is always `false` there.

```duoryn check
use ui

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Send files", width: 400, height: 240 })?
    var count = 0
    while picture()? {
        count += droppedFiles("").len
        column(Look { pad: 20.0, grow: 1.0, color: if filesOver("") { theme().colors.good.fill } else { 0 } })
        label(if filesOver("") { "Let go to send" } else { intText(count) + " files sent" })
        end()
    }
}
```

## Keys, pointer and fingers

### pressed
True when the user has just pressed this key or these keys together.
Words: keyboard shortcut, hotkey, keydown, key binding, escape key, ctrl, accelerator, QShortcut, onkeypress

Write the names with a plus between them: `Control+s`, `Alt+Shift+Left`, `F5`, `Escape`, `Delete` or only `a`. It stays `false` when a field or another control needs the key itself. So `Delete` in a field removes a letter and not your file.

```duoryn check
use ui

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Slides", width: 360, height: 200 })?
    var page = 1
    while picture()? {
        if pressed("Right") || pressed("Space") { page += 1 }
        if pressed("Left") { page = max(1, page - 1) }
        if pressed("Escape") { break }
        column(Look { pad: 20.0 })
        words("Page " + intText(page), Type { size: 40.0 })
        end()
    }
}
```

### sendKey
Press a key from the program, as if the user had done it.
Words: simulate key, dispatch event, trigger, sendkeys, keyboard event, edit menu, copy paste menu

What has the focus gets the key. So the entries of an Edit menu can do what every field does by itself.

```duoryn check
use ui

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Editor", width: 420, height: 260 })?
    var text = "Select a part of this text."
    while picture()? {
        menuBar()
        menu("Edit")
        if item("Undo") { sendKey("Control+z") }
        if item("Copy") { sendKey("Control+c") }
        if item("Paste") { sendKey("Control+v") }
        end()
        end()
        text = field("text", text, Entry { lines: 6 })
    }
}
```

### focusControl, pressControl
Give the keys to a control, or press it, by its name.
Words: focus button, programmatic click, element.click, setFocus, keyboard navigation, voice control

The name is the text that the user reads on it, or the one that you gave to `control`. With its kind in front, as in `button Save`, it is clear which one you mean. `pressControl` works as the key Enter, in the next round.

```duoryn
use ui

fn main() uses clock, connect, console, env, files, workspace {
    openUnseen(Unseen { width: 300, height: 200 })?
    act([Act.Wait(1)])
    var begun = false
    while picture()? {
        if button("Save") { print("saved") }
        if !begun && described().len > 0 {
            begun = true
            pressControl("button Save")
        }
    }
}
```

```output
saved
```

For a field take `focusField`.

### skipTab
Let the Tab key go past a control of your own.
Words: tabindex -1, roving tabindex, tab order, keyboard navigation, focus order, toolbar

Write it directly behind `control`. A click or `focusControl` still gives it the keys. So a row of ten colors is one stop for the Tab key, and the arrows choose inside of it. `tabs` works in this way.

```duoryn
use ui

fn main() uses clock, connect, console, env, files, workspace {
    openUnseen(Unseen { width: 300, height: 200 })?
    // To the chosen color, two to the right, and out of the row.
    act([Act.Press("Tab"), Act.Press("Right"), Act.Press("Right"), Act.Press("Tab"), Act.Press("Enter")])
    let colors = ["red", "green", "blue"]
    var chosen = 0
    while picture()? {
        row(Look {})
        for i, color in colors {
            let box = control(color, Look { pad: 8.0 })
            if i != chosen { skipTab() }
            let to = match box.key.name { "Left" { i - 1 } "Right" { i + 1 } else { i } }
            if to != i && to >= 0 && to < colors.len {
                chosen = to
                focusControl(colors[to])
                useKey()
            }
            label(color)
            end()
        }
        if button("Paint") { print("paint it", colors[chosen]) }
        end()
    }
}
```

```output
paint it blue
```

### holdsShift, holdsControl
Whether the user holds the key Shift or Control now, for a click with it.
Words: modifier key, ctrl click, shift click, event.ctrlKey, event.shiftKey, multi select

```duoryn check
use ui

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Choose", width: 300, height: 220 })?
    var chosen = [true, false, false]
    while picture()? {
        column(Look { pad: 16.0, gap: 2.0 })
        for i in 0..3 {
            if rowButton(intText(i), Look { pad: 8.0, color: if chosen[i] { theme().colors.chosen } else { 0 } }) {
                // With Control the others stay chosen.
                if !holdsControl() { chosen = [false, false, false] }
                chosen[i] = !chosen[i]
            }
            label("Photo " + intText(i + 1))
            end()
        }
        end()
    }
}
```

### longPressed
True when a finger has just stayed on this control for half a second.
Words: long press, tap and hold, touch, gesture, hold, mobile, onLongPress

Fingers need nothing else: a finger that goes up at its place is a click, and a list follows the finger. A long press also opens the `contextMenu` of the control by itself. The time stands in the theme as `motion.longPress`.

```duoryn check
use ui

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Volume", width: 300, height: 140 })?
    var loud = 5
    while picture()? {
        column(Look { pad: 20.0 })
        label("Volume " + intText(loud))
        if button("Less") { loud = max(0, loud - 1) }
        // A long press goes down to nothing at once.
        if longPressed("Less") { loud = 0 }
        end()
    }
}
```

On Windows the system makes clicks of the mouse from the fingers, so this is never true there.

### pointer
Change the form of the pointer over a control or a box.
Words: cursor, css cursor, hand, resize cursor, crosshair, mouse pointer, setCursor

It counts for what is open now or stands just before it. The forms are `text`, `hand`, `wide`, `high`, `cross`, `move` and `wait`. `wide` is for something that the user pulls to the side, and `high` for something that is pulled up or down.

```duoryn check
use ui

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Map", width: 360, height: 240 })?
    var x = 20.0
    while picture()? {
        let map = control("map", Look { width: 360.0, height: 240.0 })
        pointer("move")
        if map.held { x = whenTaken(x) + map.goneX }
        drawing(360.0, 240.0, [Shape { x: x, y: 60.0, width: 120.0, height: 90.0, radius: 8.0, color: theme().colors.good.fill }])
        end()
    }
}
```

### usedEvent, useKey
Share a key or the wheel between several controls of your own.
Words: preventDefault, stopPropagation, event handled, accept event, bubbling, wheel zoom

`usedEvent` tells whether a control has used the key or the wheel of this round already. `useKey` says that your own control has used the key, so that `pressed` and the other controls leave it alone.

```duoryn
use ui

fn main() uses clock, connect, console, env, files, workspace {
    openUnseen(Unseen { width: 300, height: 200 })?
    act([Act.Press("Tab"), Act.Press("Right"), Act.Press("x")])
    while picture()? {
        let stars = control("stars", Look { height: 30.0 })
        label("Stars")
        end()
        if stars.key.name == "Right" {
            print("one more star")
            useKey()
        }
        // Not true for the same key.
        if pressed("Right") { print("next page") }
        if pressed("x") { print("x for the program, used: " + toJson(usedEvent())) }
    }
}
```

```output
one more star
x for the program, used: false
```

## Controls of your own

A control of your own is a box that tells what the user does with it. It begins with `control` and ends with `end()`. What you describe in between is how it looks. Put it into a function, and you use it like every other one.

### control
A box of your own that the user can press, hold and reach with the Tab key.
Words: custom component, widget, custom button, onmousedown, drag, hover, component, QWidget, web component

It gives a `Touch`:

| In `Touch` | What it says |
| --- | --- |
| `clicked` | Pressed and let go on it, or Enter or the space bar on it |
| `clicks` | 2 for a double click |
| `right` | Pressed with the right button |
| `hot` | The pointer is on it |
| `held` | The button is still down after it was pressed here |
| `x`, `y` | Where the pointer is, from the upper left corner of the box |
| `goneX`, `goneY` | How far the pointer has moved since it was pressed |
| `focused`, `key` | The keys go to it, and the key that was just pressed |
| `width`, `height` | Its size in the last picture |

This one gives stars. It works with the mouse and with the arrow keys:

```duoryn check
use ui

const STAR = "M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.5 9.7l5.9-.8z"

fn stars(name: Text, before: Int) -> Int uses clock, connect, workspace {
    var now = before
    let touch = control(name, Look { width: 140.0, height: 28.0, gap: 0.0, radius: 4.0 })
    if touch.clicked && touch.hot { now = min(5, (touch.x / 28.0).toInt() + 1) }
    match touch.key.name {
        "Left", "Down" { now = max(0, now - 1) }
        "Right", "Up" { now = min(5, now + 1) }
        else {}
    }
    says(Says { role: "slider", name: name, value: intText(now), least: 0.0, most: 5.0, step: 1.0 })
    var shapes = emptyList<Shape>()
    for i in 0..5 { shapes.push(Shape { x: 28.0 * toFloat(i) + 2.0, y: 2.0, path: STAR, color: if i < now { rgb(240, 170, 30) } else { theme().colors.track } }) }
    drawing(140.0, 28.0, shapes)
    end()
    return now
}

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Rating", width: 300, height: 140 })?
    var given = 3
    while picture()? {
        column(Look { pad: 20.0, align: Align.Left })
        given = stars("Taste", given)
        label(intText(given) + " of 5")
        end()
    }
}
```

The name has to stay the same from round to round and may stand only once in a window. Call `says`, so that screen readers and tests know what the control is.

### whenTaken
A number as it was when the user took the control, until it is let go.
Words: drag start, dragging, onmousedown position, resize handle, move, splitter, initial value

`goneX` and `goneY` count from the place where the user has pressed. So the new place is the one at the beginning plus how far the pointer has gone. `whenTaken` remembers the beginning for you. Ask for `held` first, because `goneX` also changes when the control is not held.

```duoryn
use ui

fn main() uses clock, connect, console, env, files, workspace {
    openUnseen(Unseen { width: 400, height: 200 })?
    act([Act.Drag("edge", 50.0, 0.0), Act.Drag("edge", -20.0, 0.0)])
    var wide = 100.0
    while picture()? {
        row(Look { gap: 0.0 })
        column(Look { width: wide, height: 100.0, color: theme().colors.hover })
        end()
        let edge = control("edge", Look { width: 8.0, height: 100.0, color: theme().colors.line })
        pointer("wide")
        end()
        if edge.held { wide = whenTaken(wide) + edge.goneX }
        end()
    }
    print(wide)
}
```

```output
130
```

It is for the control that you have described last. You can call it for several numbers, such as x and y, in the same order in each round.

### zone
The same as `control`, but the Tab key goes past it.
Words: clickable area, hit area, hover area, hot spot, click region, drop area

It is for parts of a larger control, such as a small cross on a tab, and for boxes that only need to know where the pointer is.

```duoryn check
use ui

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Draw", width: 340, height: 320 })?
    var dots = emptyList<Shape>()
    while picture()? {
        column(Look { pad: 20.0 })
        label("Hold the button and move")
        let paper = zone("paper", Look { width: 300.0, height: 220.0, color: theme().colors.panel })
        if paper.held { dots.push(Shape { x: paper.x - 4.0, y: paper.y - 4.0, width: 8.0, height: 8.0, radius: 4.0, color: theme().colors.accent.strong }) }
        drawing(300.0, 220.0, dots)
        end()
        end()
    }
}
```

### paintBox
Give the box that is open now another color, once you know what the user does with it.
Words: hover color, background color, :hover, pressed state, highlight

```duoryn check
use ui

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Seats", width: 300, height: 140 })?
    var taken = [false, true, false, false]
    while picture()? {
        row(Look { pad: 20.0 })
        for i in 0..4 {
            let seat = control("seat " + intText(i), Look { width: 50.0, height: 50.0, radius: 8.0, align: Align.Center })
            if seat.clicked { taken[i] = !taken[i] }
            paintBox(if taken[i] { theme().colors.chosen } else if seat.hot { theme().colors.press } else { theme().colors.hover })
            label(intText(i + 1))
            end()
        }
        end()
    }
}
```

### restyle
Give the box that is open now another look: colors, border, corners and shadows.
Words: :hover, :active, :focus, pressed style, state style, css state, focus ring, dynamic style

Its size and its place stay as they are, so nothing jumps when the pointer comes. `Touch.byKeys` is true while the user works with keys. Show a ring only then. `ring: false` leaves out the one of the theme.

```duoryn check
use ui

fn flat(text: Text) -> Bool uses clock, connect, workspace {
    var look = Look { pad: 14.0, padY: 8.0, radius: 6.0, color: rgb(236, 238, 244), ring: false }
    let touch = control(text, look)
    if touch.hot { look.color = rgb(220, 224, 236) }
    if touch.down { look.color = rgb(200, 206, 222) }
    if touch.byKeys {
        look.line = 2.0
        look.lineColor = theme().colors.focus
    }
    restyle(look)
    says(Says { role: "button", name: text })
    label(text)
    end()
    return touch.clicked
}

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Flat", width: 320, height: 120 })?
    while picture()? {
        row(Look { pad: 20.0 })
        if flat("Save") { notice("Saved") }
        if flat("Print") { notice("Printed") }
        end()
    }
}
```

## A to-do list

This program has a menu, a list, a field and a dialog. All its data stands in one record, and one function describes the window. So a test can use the same function without a screen.

```duoryn test
use ui

record Task { text: Text, done: Bool = false }

record Plan { tasks: List<Task> = [], new: Text = "", hides: Bool = false, asks: Bool = false }

fn screen(before: Plan) -> Plan uses clock, connect, workspace {
    var plan = before
    if plan.asks {
        dialog(Look { width: 300.0 })
        heading("Delete all tasks?")
        row(Look {})
        space(1.0)
        if button("Keep them") || pressed("Escape") { plan.asks = false }
        if buttonWith("Delete", Push { danger: true }) {
            plan.tasks = []
            plan.asks = false
        }
        end()
        end()
    }

    menuBar()
    menu("List")
    if itemWith("Hide what is done", Item { on: plan.hides, key: "Control+h" }) { plan.hides = !plan.hides }
    divider()
    if itemWith("Delete all", Item { danger: true, off: plan.tasks.len == 0 }) { plan.asks = true }
    end()
    end()

    column(Look { pad: 20.0, grow: 1.0 })
    row(Look {})
    plan.new = field("new", plan.new, Entry { hint: "What is to do?", grow: 1.0 })
    if (buttonWith("Add", Push { main: true }) || entered("new")) && plan.new != "" {
        plan.tasks.push(Task { text: plan.new })
        plan.new = ""
    }
    end()
    scroll("tasks", Look { grow: 1.0 })
    for i in 0..plan.tasks.len { if !(plan.hides && plan.tasks[i].done) { plan.tasks[i].done = tick(plan.tasks[i].text, plan.tasks[i].done) } }
    end()
    label(intText(plan.tasks.filter(task => !task.done).len) + " left")
    end()
    return plan
}

fn after(before: Plan, acts: List<Act>) -> Result<Plan> uses clock, connect, workspace {
    var plan = before
    act(acts)
    while picture()? { plan = screen(plan) }
    return Ok(plan)
}

test "tasks are added, done and hidden" uses clock, connect, env, files, workspace {
    openUnseen(Unseen { width: 420, height: 400 })?
    var plan = after(Plan {}, [Act.Click("new"), Act.Type("Milk"), Act.Press("Enter"), Act.Type("Bread"), Act.Click("Add")])?
    assert(plan.tasks.map(task => task.text) == ["Milk", "Bread"])
    plan = after(plan, [Act.Click("Milk"), Act.Press("Control+h")])?
    assert(plan.tasks[0].done && lastTexts().contains("1 left"))
    assert(!described().any(one => one.name == "Milk"))
}

test "the list is only deleted after the question" uses clock, connect, env, files, workspace {
    openUnseen(Unseen { width: 420, height: 400 })?
    var plan = after(Plan { tasks: [Task { text: "Milk" }] }, [Act.Click("List"), Act.Click("Delete all"), Act.Press("Escape")])?
    assert(plan.tasks.len == 1 && !plan.asks)
    plan = after(plan, [Act.Click("List"), Act.Click("Delete all"), Act.Click("Delete")])?
    assert(plan.tasks.len == 0)
}

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "To do", width: 420, height: 400 })?
    var plan = Plan {}
    focusField("new")
    while picture()? { plan = screen(plan) }
}
```

```output
PASS tasks are added, done and hidden
PASS the list is only deleted after the question
2 passed, 0 failed
```

`duoryn test todo.duo` runs the tests and `duoryn run todo.duo` opens the window. To keep the list for the next start, write it into a file after the loop, see [Files](/docs/functions/files). The functions for tests stand on the page [Windows and layout](/docs/libraries/ui#openUnseen).
