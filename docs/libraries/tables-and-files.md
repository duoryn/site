---
title: Tables, sliders and file dialogs
group: Desktop
summary: Show sorted tables with many rows, ask for numbers, days and files, and divide a window into tabs and panes.
module: uiparts, uitable, uifiles
---

```duoryn check
use ui
use uiparts
use uitable

record Cost { day: Text, what: Text, price: Float }

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Costs", width: 560, height: 420 })?
    var costs = [Cost { day: "2027-01-04", what: "Tea", price: 4.5 }, Cost { day: "2027-01-02", what: "Train", price: 38.0 }]
    var view = Table { columns: [Column { title: "Day" }, Column { title: "What", grow: 1.0 }, Column { title: "Price", align: Align.Right }] }
    var new = Cost { day: "2027-01-05", what: "", price: 1.0 }
    while picture()? {
        var added = false
        column(Look { pad: 16.0, grow: 1.0 })
        row(Look {})
        new.day = dateField("day", new.day, Days {})
        new.what = field("what", new.what, Entry { hint: "What for?", grow: 1.0 })
        new.price = numberField("price", new.price, Range { to: 10000.0, step: 0.5 })
        if buttonWith("Add", Push { main: true, off: new.what == "" || new.day == "" }) {
            costs.push(new)
            new.what = ""
            added = true
        }
        end()
        view = table("costs", view, costs.len, Look { grow: 1.0 }, (i, column) => label(match column { 0 { costs[i].day } 1 { costs[i].what } else { fixed(costs[i].price, 2) } }))
        if view.sorted || added {
            var all = emptyList<Int>()
            for i in 0..costs.len { all.push(i) }
            view = inOrder(view, match view.sort { 0 { all.sortedBy(i => costs[i].day) } 1 { all.sortedBy(i => costs[i].what) } 2 { all.sortedBy(i => costs[i].price) } else { all } })
        }
        label("Together " + fixed(costs.map(cost => cost.price).sum(), 2))
        end()
    }
}
```

These three modules have more controls for a window of the module `ui`. They work in the same way: call them in every round, and give the value back into your variable. If you do not know the loop with `picture()` yet, read [Windows and layout](/docs/libraries/ui) first.

| You want | Use | Module |
| --- | --- | --- |
| A table with titles that sort | `view = table("name", view, count, Look {}, (i, column) => ...)` | `uitable` |
| A number between two others | `loud = slider("Volume", loud, Range {})` | `uiparts` |
| An exact number | `price = numberField("price", price, Range {})` | `uiparts` |
| A day from a calendar | `day = dateField("day", day, Days {})` | `uiparts` |
| Pages behind tabs | `page = tabs("pages", names, page)` | `uiparts` |
| Two parts with a bar between them | `wide = paneBar("side", wide, Bar {})` | `uiparts` |
| How far some work has come | `progress(0.4)` | `uiparts` |
| A file that the user chooses | `askFile("open", Ask {})?` and `chosenFile("open")` | `uifiles` |

## Tables

### table
Show rows and columns with titles. The user can sort, choose rows and change the width of columns.
Words: data grid, datatable, table view, grid view, spreadsheet, sortable table, html table, QTableView, ag-grid, tr td

Your program keeps the `Table` and writes the result back into it. The third value is how many items there are. The function at the end describes one cell: it gets the number of the item and the number of the column. Only the rows that can be seen are described, so 100,000 rows are as fast as 30.

```duoryn check
use ui
use uitable

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Cities", width: 480, height: 320 })?
    let names = ["Berlin", "Oslo", "Rome", "Vienna"]
    let people = [3800000, 720000, 2750000, 2010000]
    var cities = Table { columns: [Column { title: "City", grow: 1.0 }, Column { title: "People", width: 140.0, align: Align.Right }] }
    while picture()? {
        column(Look { pad: 16.0, grow: 1.0 })
        cities = table("cities", cities, names.len, Look { grow: 1.0 }, (i, column) => label(if column == 0 { names[i] } else { intText(people[i]) }))
        if cities.sorted { cities = inOrder(cities, if cities.sort == 0 { [0, 1, 2, 3].sortedBy(i => names[i]) } else { [0, 1, 2, 3].sortedBy(i => people[i]) }) }
        if cities.opened >= 0 { notice("You have opened " + names[cities.opened]) }
        end()
    }
}
```

A double click or the key Enter puts the item into `opened` for one round. Control and Shift choose several rows, unless the table has `single: true`. A `contextMenu` behind the table belongs to its rows, and `at` is the item on which it was opened.

### inOrder
Give the rows of a table the order that the user has asked for.
Words: sort table, order by, sort column, ascending, descending, comparator, sortable

After a click on a title `sorted` is true, `sort` is the number of the column and `down` says whether the largest comes first. Only your program knows the values, so it sorts the numbers of the items and hands them over. Always sort from the smallest to the largest. `inOrder` turns the list around when `down` is set.

```duoryn
use uitable

fn main() {
    let prices = [2.6, 1.9, 3.4]
    var drinks = Table { columns: [Column { title: "Price" }], sort: 0 }
    drinks = inOrder(drinks, [0, 1, 2].sortedBy(i => prices[i]))
    print(toJson(drinks.order))
    drinks.down = true
    drinks = inOrder(drinks, [0, 1, 2].sortedBy(i => prices[i]))
    print(toJson(drinks.order))
}
```

```output
[1,0,2]
[2,0,1]
```

The numbers of the items stay the same in every order. So the chosen rows stay chosen after sorting.

### pickedItems, pickItem
Read which rows are chosen, or choose one from the program.
Words: selected rows, selection, multi select, row selection, selectedItems, clear selection

`pickedItems` gives the numbers of the items, the smallest one first. `pickItem` chooses one item and nothing else, and with -1 no item at all.

```duoryn
use ui
use uitable

fn main() uses clock, connect, console, env, files, workspace {
    openUnseen(Unseen { width: 400, height: 300 })?
    let names = ["Milk", "Bread", "Apples"]
    var goods = Table { columns: [Column { title: "Name", grow: 1.0 }] }
    act([Act.Click("row 0"), Act.Hold("Control"), Act.Click("row 2"), Act.LetGo("Control")])
    while picture()? { goods = table("goods", goods, names.len, Look { grow: 1.0 }, (i, _column) => label(names[i])) }
    for i in pickedItems(goods) { print(names[i]) }
    goods = pickItem(goods, 1)
    print(toJson(pickedItems(goods)))
    goods = pickItem(goods, -1)
    print(toJson(pickedItems(goods)))
}
```

```output
Milk
Apples
[1]
[]
```

When you remove items from your list, the numbers of the later ones change. Call `pickItem(goods, -1)` then, and give a new order.

## Numbers and days

### slider
Choose a number by pulling a knob, when the exact value matters less.
Words: range input, slider, volume, knob, track bar, input type range, QSlider, seek bar

`Range` has the smallest and the largest number and the step, which are 0.0, 100.0 and 1.0 when you leave them out. The arrow keys go one step, and PageUp and PageDown a tenth of the way.

```duoryn check
use ui
use uiparts

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Light", width: 340, height: 180 })?
    var light = 60.0
    while picture()? {
        column(Look { pad: 20.0 })
        light = slider("Light", light, Range { step: 5.0, width: 240.0 })
        label(intText(light.toInt()) + " percent")
        row(Look { width: 240.0, height: 40.0, radius: 8.0, color: blended(rgb(30, 30, 40), rgb(255, 220, 120), light / 100.0) })
        end()
        end()
    }
}
```

The name is not shown. Put a `label` beside the slider when the user needs one.

### numberField
A field for an exact number, with two small buttons for more and less.
Words: number input, spinner, spinbox, stepper, input type number, QSpinBox, amount, quantity

It gives the new number as soon as there is one between `from` and `to`. Until then the field has a red border and the old number stays. A comma counts as a point, so `2,5` is 2.5. The arrow keys up and down go one step. Its digits have equal width, and `align: Align.Right` puts the number at the end of the field.

```duoryn check
use ui
use uiparts

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Cups", width: 360, height: 140 })?
    var cups = 2.0
    while picture()? {
        row(Look { pad: 20.0 })
        cups = numberField("cups", cups, Range { from: 1.0, to: 99.0 })
        label("cups cost " + fixed(cups * 4.5, 2))
        end()
    }
}
```

The number is a Float, also with a step of 1.0. `cups.toInt()` makes an Int of it.

### dateField
A field for a day, with a calendar that opens below.
Words: date picker, calendar, input type date, datepicker, QDateEdit, day picker, birthday

The day is a text such as `2027-01-31`, or empty for none. `Days` can limit it with `from` and `to`, and `monday: false` begins the week on Sunday. For calculations take `parseTime` of the module [`time`](/docs/libraries/time).

```duoryn check
use ui
use uiparts

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Hotel", width: 420, height: 380 })?
    var come = "2027-03-01"
    var go = ""
    while picture()? {
        column(Look { pad: 20.0 })
        row(Look {})
        come = dateField("come", come, Days {})
        label("to")
        go = dateField("go", go, Days { from: come })
        end()
        if go != "" { label("From " + come + " to " + go) }
        end()
    }
}
```

## Tabs, panes and progress

### tabs
Show one of several pages, with a row of names above it.
Words: tab bar, tabbed view, tab panel, pages, QTabWidget, navigation tabs

It gives the number of the chosen page. Describe only that page behind it.

```duoryn check
use ui
use uiparts

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Settings", width: 400, height: 240 })?
    var page = 0
    var name = ""
    var sound = true
    while picture()? {
        column(Look { pad: 16.0 })
        page = tabs("pages", ["Profile", "Sound"], page)
        if page == 0 { name = field("name", name, Entry { hint: "Your name" }) } else { sound = toggle("Play sounds", sound) }
        end()
    }
}
```

### tabsWith
Tabs that the user can close, as for open files.
Words: closable tabs, close button, editor tabs, browser tabs, documents, tab close

Your program keeps a `Tabs`. When the user closes a tab, `closed` is its number for one round, and otherwise -1. Take the page out of your list then. Nothing goes away by itself, so you can ask before.

```duoryn check
use ui
use uiparts

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Papers", width: 460, height: 240 })?
    var names = ["Plan", "Letter", "List"]
    var open = Tabs { closes: true }
    while picture()? {
        column(Look { pad: 16.0 })
        open = tabsWith("papers", names, open)
        if open.closed >= 0 {
            names.remove(open.closed)
            if open.at >= open.closed { open.at = max(0, open.at - 1) }
        }
        label(if names.len == 0 { "Nothing is open" } else { "This is the " + names[open.at] })
        end()
    }
}
```

### paneBar
A bar between two parts of the window that the user can pull.
Words: splitter, split pane, resizable panel, divider, sash, QSplitter, sidebar width, resize handle

It stands between the two parts and gives the new width of the one before it. `Bar` has the smallest and the largest size. For parts that stand below each other set `lies: true`, and with `behind: true` the size is that of the part after the bar. The arrow keys move it too.

```duoryn check
use ui
use uiparts

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Mail", width: 560, height: 300 })?
    var wide = 180.0
    while picture()? {
        row(Look { grow: 1.0, gap: 0.0 })
        column(Look { width: wide, pad: 12.0 })
        label("Inbox")
        label("Sent")
        end()
        wide = paneBar("side", wide, Bar { least: 120.0, most: 300.0 })
        column(Look { grow: 1.0, pad: 12.0 })
        label("The letter stands here.")
        end()
        end()
    }
}
```

### progress
Show how far some work has come.
Words: progress bar, loading bar, spinner, percent, indeterminate, QProgressBar, busy

It takes a part from 0.0 to 1.0 and fills the width of the box around it. With -1.0 nobody knows how long it takes, and a piece moves from one side to the other.

```duoryn check
use ui
use uiparts

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Copy", width: 360, height: 140 })?
    var done = 0
    while picture()? {
        column(Look { pad: 20.0, gap: 14.0 })
        label(intText(done) + " of 20 files")
        progress(toFloat(done) / 20.0)
        if buttonWith("Next", Push { off: done == 20 }) { done += 1 }
        end()
    }
}
```

It only shows the work. How long work runs beside a window stands in [Work beside a window](/docs/libraries/ui#work-beside-a-window).

### badge
A short word on a soft color, for a state or a number.
Words: tag, chip, label, pill, status, counter, lozenge

The color is a `Tone` of the theme: `accent`, `good`, `warn`, `danger` or `info`.

```duoryn check
use ui
use uiparts

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Orders", width: 320, height: 160 })?
    while picture()? {
        column(Look { pad: 20.0 })
        for order in ["17", "18", "19"] {
            row(Look {})
            words("Order " + order, Type { grow: 1.0 })
            if order == "19" { badge("New", theme().colors.accent) } else { badge("Paid", theme().colors.good) }
            end()
        }
        end()
    }
}
```

## Files

### askFile, chosenFile
Let the user choose a file to open, a place to save, or a folder.
Words: file dialog, open file, save as, file picker, folder picker, input type file, QFileDialog, showOpenFilePicker, browse

`askFile` opens the dialog once. `chosenFile` with the same name stands in the loop and is called in every round: it shows the dialog while it is open and gives the path in one round. In all other rounds, and after Cancel, the path is empty. Nothing is read or written yet. Your program does that with the path.

```duoryn check
use ui
use uifiles

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Editor", width: 640, height: 480 })?
    var text = ""
    while picture()? {
        column(Look { pad: 16.0, grow: 1.0 })
        row(Look {})
        if button("Open") { askFile("open", Ask { endings: [".txt", ".md"] })? }
        if button("Save as") { askFile("save", Ask { wish: Wish.Save, name: "notes.txt" })? }
        end()
        text = field("text", text, Entry { lines: 10, grow: 1.0 })
        end()
        let from = chosenFile("open")
        if from != "" {
            match readText(from, 10000000) {
                Ok(found) { text = found }
                Err(reason) { notice(reason) }
            }
        }
        let to = chosenFile("save")
        if to != "" {
            match writeFile(to, text) {
                Ok(_) { notice("Saved") }
                Err(reason) { notice(reason) }
            }
        }
    }
}
```

With `Wish.Save` the dialog asks before it gives the path of a file that is there already. With `Wish.Folder` the user chooses a folder. The dialog is made of the controls of `ui`, so it looks the same on Linux and Windows and not like the one of the system. It begins in the folder of the last time, or in the one that `folder` names.

### chosenFiles
The same for several files at once.
Words: multiple files, multi select files, multiple attribute, select many, batch import

Set `many: true` in `Ask`. Control and Shift then choose several files. The list is empty in every other round.

```duoryn check
use ui
use uifiles

fn main() uses clock, connect, env, files, workspace {
    openUi(WindowOptions { title: "Photos", width: 640, height: 480 })?
    var photos = emptyList<Text>()
    while picture()? {
        column(Look { pad: 16.0 })
        if button("Add photos") { askFile("photos", Ask { title: "Choose photos", endings: [".png"], many: true })? }
        for path in photos { label(path) }
        end()
        photos = photos + chosenFiles("photos")
    }
}
```
