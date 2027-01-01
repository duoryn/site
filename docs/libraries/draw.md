---
title: Draw shapes, text and gradients
group: Desktop
summary: Make pictures from boxes, lines, gradients, shadows and texts, for a window, a file or a web page.
module: draw, font
---

```duoryn
use draw

fn main() {
    let box = Shape { x: 2.0, y: 1.0, width: 26.0, height: 7.0, radius: 3.0, color: rgb(0, 0, 0) }
    let painter = paint(Painter { width: 30, height: 9 }, [box])
    for y in 0..painter.height {
        var line = ""
        for x in 0..painter.width {
            let blue = painter.pixels[4 * (y * painter.width + x)]
            line += if blue < 128 { "#" } else { "." }
        }
        print(line)
    }
}
```

```output
..............................
...########################...
..##########################..
..##########################..
..##########################..
..##########################..
..##########################..
...########################...
..............................
```

This program paints a black box with round corners into memory and then prints one character for each pixel. No window is needed for it.

The module `draw` works in two steps. You describe the picture as a list of `Shape`, and `paint` turns it into pixels. Everything that you see is a shape: a box, a line, a path, a text, a photo or a group of others. Leave out the fields that it does not need.

The module `font` opens the fonts for texts. What you can do with the finished picture:

- Show it in a window with [window](/docs/libraries/window), or inside of a window with buttons through `drawing` of the module [ui](/docs/libraries/ui).
- Save it as a file or send it to a browser with [png](/docs/libraries/png).

Places and sizes of shapes count points from the upper left corner, and they are Floats: write `20.0`, not `20`. A `Painter` has pixels. With `scale: 2.0` it draws each point as two pixels in both directions.

## Paint a picture

### paint
Draw a list of shapes into the pixels of a painter.
Words: render, draw, canvas, rasterize, svg, paintEvent, getContext, fillRect, redraw, image generation

The last shape lies on top. The result is the painter with its new picture in `pixels`: blue, green, red and how solid, one byte each, row by row.

```duoryn
use draw

fn main() {
    let sky = Shape { width: 200.0, height: 100.0, color: rgb(150, 200, 255) }
    let sun = Shape { x: 140.0, y: 10.0, width: 40.0, height: 40.0, radius: 20.0, color: rgb(255, 210, 0) }
    var painter = paint(Painter { width: 200, height: 100 }, [sky, sun])
    print(painter.pixels.len, painter.changed.len)
    // The same picture again: nothing is left to do.
    painter = paint(painter, [sky, sun])
    print(painter.changed.len)
    var evening = sun
    evening.color = rgb(255, 90, 0)
    painter = paint(painter, [sky, evening])
    print(toJson(painter.changed))
}
```

```output
80000 1
0
[{"x":128,"y":0,"width":64,"height":64}]
```

Describe the whole picture every time, also when only one thing moves. `paint` compares the shapes with those before and draws only the squares of 64 pixels in which something differs. `painter.changed` lists these parts, and a window needs to show only them. So keep the painter in a variable and hand it in again.

A circle is a box whose `radius` is half of its width. Without `color`, `paints`, `line`, `text` and the like a shape draws nothing.

### resized
Give a painter another size.
Words: resize, canvas size, onResize, resizeEvent, width, height

The old picture is gone afterwards, and the next `paint` draws everything. Use it when the user has changed the size of the window.

```duoryn
use draw

fn main() {
    let shapes = [Shape { width: 300.0, height: 20.0, color: rgb(20, 90, 200) }]
    var painter = paint(Painter { width: 200, height: 100 }, shapes)
    painter = paint(resized(painter, 300, 100), shapes)
    print(painter.width, painter.pixels.len == 4 * 300 * 100)
    print(toJson(painter.changed))
}
```

```output
300 true
[{"x":0,"y":0,"width":300,"height":100}]
```

## Colors

### rgb
Make a color from red, green and blue.
Words: color, hex color, css color, rgba, QColor, palette, black, white

Each number goes from 0 to 255. Nobody checks them, so a larger one gives another color than you expect. For a color such as `#1e78dc` of a web page write its three parts with `0x`.

```duoryn
use draw

fn main() {
    print(rgb(0x1e, 0x78, 0xdc) == rgb(30, 120, 220))
    let black = rgb(0, 0, 0)
    let painter = paint(Painter { width: 1, height: 1, back: black }, [])
    print(painter.pixels[0], painter.pixels[1], painter.pixels[2], painter.pixels[3])
}
```

```output
true
0 0 0 255
```

A color is an Int. 0 means no color at all, and it is not black.

### faded
Make a color see-through.
Words: opacity, alpha, transparent, rgba, translucent, overlay

With 0.0 nothing of it can be seen, with 1.0 it covers all.

```duoryn
use draw

fn main() {
    let white = Shape { width: 10.0, height: 10.0, color: rgb(255, 255, 255) }
    let glass = Shape { width: 10.0, height: 10.0, color: faded(rgb(0, 0, 0), 0.25) }
    let painter = paint(Painter { width: 10, height: 10 }, [white, glass])
    print("a quarter of black on white gives", painter.pixels[0])
}
```

```output
a quarter of black on white gives 190
```

To fade a picture or several shapes as a whole, use the field `solid` of the shape.

### blended
Mix two colors.
Words: interpolate, lerp, mix, color-mix, lighten, darken, hover color, tween

```duoryn
use draw

fn main() {
    let button = rgb(0, 100, 200)
    // A little lighter, for a button under the pointer
    let over = blended(button, rgb(255, 255, 255), 0.5)
    print(blended(button, over, 0.0) == button)
    print(blended(button, over, 1.0) == over)
}
```

```output
true
true
```

## Gradients, borders and shadows

`color` with `until` is the simple gradient from top to bottom, or from left to right with `across: true`. In the picture `#` is dark and `.` is light:

```duoryn
use draw

fn main() {
    let bar = Shape { width: 30.0, height: 3.0, color: rgb(0, 0, 0), until: rgb(255, 255, 255), across: true }
    show(paint(Painter { width: 30, height: 3 }, [bar]))
    let card = Shape { x: 4.0, y: 3.0, width: 20.0, height: 4.0, color: rgb(0, 0, 0), shadow: 4.0, drop: 1.0 }
    show(paint(Painter { width: 30, height: 11 }, [card]))
}

fn show(painter: Painter) {
    for y in 0..painter.height {
        var line = ""
        for x in 0..painter.width {
            let blue = painter.pixels[4 * (y * painter.width + x)]
            line += if blue < 64 { "#" } else if blue < 128 { "+" } else if blue < 250 { "-" } else { "." }
        }
        print(line)
    }
    print("")
}
```

```output
#######++++++++--------------.
#######++++++++--------------.
#######++++++++--------------.

..............................
..............................
...----------------------.....
..--####################--....
..--####################--....
..--####################--....
..--####################--....
..------------------------....
..------------------------....
...----------------------.....
..............................

```

For more colors or another direction put a `Paint` into `paints`. `angle` counts in degrees: 0 goes up, 90 to the right and 180 down. With `round: true` the colors go outwards from one place.

```duoryn
use draw

fn main() {
    let sunset = Paint { colors: [rgb(30, 20, 90), rgb(220, 80, 60), rgb(255, 200, 80)], angle: 180.0 }
    let lamp = Paint { colors: [rgb(255, 255, 200), faded(rgb(255, 255, 200), 0.0)], round: true, x: 0.8, y: 0.2, wide: 0.3, high: 0.3 }
    let picture = paint(Painter { width: 300, height: 200 }, [
        Shape { width: 300.0, height: 200.0, paints: [sunset, lamp] },
        Shape { x: 20.0, y: 20.0, width: 100.0, height: 60.0, radius: 12.0, line: 2.0, lineColor: rgb(255, 255, 255) }
    ])
    print(picture.pixels.len)
}
```

```output
240000
```

`line` and `lineColor` draw the border inside of the box. `shadow` says how soft a shadow is, `drop` how far it lies below the box, `side` how far to the right, and `spread` how much larger it is. With `inside: true` it falls into the box, as in a pressed button.

## Lines and icons

`path` takes the form of icons from SVG files: the text in `d="..."`. `color` fills it and `line` draws along it. `zoom` makes it larger.

```duoryn
use draw

fn main() {
    let tick = Shape { x: 2.0, path: "M2 6 L6 10 L14 2", line: 2.0, lineColor: rgb(0, 0, 0) }
    let painter = paint(Painter { width: 20, height: 13 }, [tick])
    for y in 0..painter.height {
        var line = ""
        for x in 0..painter.width { line += if painter.pixels[4 * (y * painter.width + x)] < 128 { "#" } else { "." } }
        print(line)
    }
}
```

```output
....................
...............##...
..............###...
.............###....
............###.....
...##......###......
...###....###.......
....###..###........
.....######.........
......####..........
.......##...........
....................
....................
```

In such a text `M` goes to a place, `L` draws a line to another one, `H` and `V` go to the side and up or down, `C` and `Q` are curves, `A` is a part of a circle and `Z` closes the form. Small letters count from the last place. A straight line of your own is a path with `M` and `L`.

## Texts

A painter needs at least one font before it can draw a text. Without one the program stops with `list index 0 outside range`.

```duoryn check
use draw
use font
use png

fn main() uses console, env, files {
    let path = firstFont(systemFonts(), ["UbuntuSans", "DejaVuSans", "LiberationSans-Regular", "segoeui", "arial"])?
    var painter = Painter { width: 300, height: 80, fonts: [openFont(path, 400)?, openFont(path, 700)?] }
    painter = paint(painter, [
        Shape { x: 20.0, y: 10.0, width: 260.0, height: 30.0, text: "Hello", size: 24.0, font: 1 },
        Shape { x: 20.0, y: 40.0, width: 260.0, height: 20.0, text: "on the right", align: Align.Right, ink: rgb(90, 90, 90) }
    ])
    writeFile("hello.png", writePng(imageOf(300, 80, painter.pixels)?))?
}
```

A text stands in the middle of the height of its box. `ink` is its color and `font` the number of the font in the painter, from 0 on. One shape holds one line. For a longer text use `wrapText`.

Arabic, Hebrew, Thai and the scripts of India come out right: letters join, signs stand where they belong, and both directions work in one line. The font has to have these letters, see `scriptFonts`.

### systemFonts, firstFont
Find the fonts that are installed on the computer.
Words: font list, installed fonts, font-family, fontconfig, QFontDatabase, ttf, system font

`systemFonts` gives the path of each file under its name. `firstFont` takes the first of your names that is there, like `font-family` in CSS. Name several, because every system has other ones.

```duoryn check
use font

fn main() uses console, env, files {
    let fonts = systemFonts()
    print(fonts.len, "fonts")
    match firstFont(fonts, ["DejaVuSans", "LiberationSans-Regular", "segoeui"]) {
        Ok(path) { print("take", path) }
        Err(reason) { print(reason) }
    }
}
```

Only files ending in `.ttf` or `.ttc` are found. In a container there are often no fonts at all. Then put a font into your program: `readFont(embed("font.ttf"), 400)?`, see [`embed`](/docs/functions/bytes#embed).

### openFont, readFont
Open a font from a file, or from bytes that you have already.
Words: load font, @font-face, FontFace, ttf, truetype, bold, font-weight

The second value is the thickness: 400 is usual and 700 is bold. It counts only for files that have every thickness, called variable fonts. Others always look the same, and the bold letters are in a file of their own.

```duoryn check
use font

fn main() uses console, files {
    let usual = openFont("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 400)?
    print(usual.glyphs, "pictures of letters")
    // The same with the bytes of the file, for example from a package or a download
    let same = readFont(readFile("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf")?, 400)?
    print(same.glyphs == usual.glyphs)
}
```

Fonts with TrueType outlines work. A file with other outlines, such as most with the ending `.otf`, gives an error, and so does a damaged one.

```edges
> readFont("no font", 400)?.glyphs
! this is no TrueType font
> readFont(bytes(200), 400)?.glyphs
! this font has no table head, only TrueType outlines work
```

### scriptFonts
Find fonts for Arabic, Hebrew, Hindi, Bengali, Tamil, Telugu and Thai.
Words: fallback font, unicode, arabic, hindi, hebrew, thai, missing characters, tofu, boxes, noto

Most fonts for Latin letters do not have these scripts. Put the fonts for them into `spare`. A word then takes the first font that has all its letters.

```duoryn check
use draw
use font

fn main() uses console, env, files {
    let fonts = systemFonts()
    let usual = firstFont(fonts, ["UbuntuSans", "DejaVuSans", "LiberationSans-Regular", "segoeui"])?
    var painter = Painter { width: 400, height: 40, fonts: [openFont(usual, 400)?] }
    for path in scriptFonts(fonts) { painter.spare.push(openFont(path, 400)?) }
    painter = paint(painter, [Shape { width: 400.0, height: 40.0, text: "Hello नमस्ते سلام", size: 20.0 }])
    print(painter.spare.len, "spare fonts")
}
```

Chinese, Japanese and Korean letters and [pictures such as 😀](#hasColors) are not among them, so add a font for these yourself. Khmer, Burmese, Sinhala and Tibetan show one sign after the other, which is wrong for these scripts.

### hasColors, isEmoji
Show pictures such as 😀 in their colors, and find out which font and which character has them.
Words: emoji, color font, emoticon, smiley, flag, skin tone, Noto Color Emoji, Segoe UI Emoji, COLR, CBDT, twemoji

Emoji come from a font of their own. Put it into `spare`, and every text shows them, also with skin tones and as flags and families. On Linux its file is usually `NotoColorEmoji.ttf` and on Windows `seguiemj.ttf`.

```duoryn check
use draw
use font
use png

fn main() uses console, env, files {
    let fonts = systemFonts()
    let usual = firstFont(fonts, ["UbuntuSans", "DejaVuSans", "LiberationSans-Regular", "segoeui"])?
    let pictures = openFont(firstFont(fonts, ["NotoColorEmoji", "seguiemj"])?, 400)?
    print("in colors:", hasColors(pictures))
    var painter = Painter { width: 260, height: 50, fonts: [openFont(usual, 400)?], spare: [pictures] }
    painter = paint(painter, [Shape { x: 10.0, width: 240.0, height: 50.0, text: "Well done 😀 👍🏽 🇯🇵", size: 24.0 }])
    writeFile("done.png", writePng(imageOf(260, 50, painter.pixels)?))?
}
```

Some newer fonts have gradients in their pictures (COLR version 1). `hasColors` is `false` for them when they have no others, and they show no colors. `isEmoji` takes the number of a character in Unicode and says whether it is such a picture:

```duoryn
use font
use unicode

fn main() {
    for letter in ["😀", "⏰", "a", "1"] { print(letter, isEmoji(codesOf(letter)[0])) }
}
```

```output
😀 true
⏰ true
a false
1 false
```

Windows from the module [ui](/docs/libraries/ui) find the font by themselves.

```edges
> isEmoji(0x1F600)
= true
> isEmoji(65)
= false
> isEmoji(0x2764)
# ❤ is a plain sign unless the sign U+FE0F stands behind it.
= false
> isEmoji(0x1F1E9)
# One half of a flag
= true
```

### evenDigits
Give all digits of a font the same width, so that numbers stand still and line up.
Words: tabular numbers, tabular-nums, font-variant-numeric, tnum, monospaced digits, timer, table of numbers, lining figures

In many fonts a 1 is narrower than an 8. Then a number that counts shakes, and numbers below each other do not line up. It gives the same font back with other digits. In a window of `ui` the field `even` of `Type` and `Entry` does this.

```duoryn check
use draw
use font

fn main() uses console, env, files {
    let font = openFont(firstFont(systemFonts(), ["UbuntuSans", "DejaVuSans", "LiberationSans-Regular", "segoeui"])?, 400)?
    let painter = Painter { width: 200, height: 40, fonts: [font, evenDigits(font)] }
    for number in ["1111", "8888"] { print(number, textWidth(painter, 0, 16.0, number), textWidth(painter, 1, 16.0, number)) }
}
```

The letters stay as they are. A font that has digits of equal width for this purpose gives its own.

### textWidth
Measure how long a line of text is.
Words: measureText, font metrics, QFontMetrics, text size, width of a string

```duoryn check
use draw
use font

fn main() uses console, env, files {
    let path = firstFont(systemFonts(), ["DejaVuSans", "LiberationSans-Regular", "segoeui"])?
    let painter = Painter { width: 300, height: 60, fonts: [openFont(path, 400)?] }
    let wide = textWidth(painter, 0, 16.0, "Save")
    // A button that is as wide as its text needs
    let button = Shape { width: wide + 24.0, height: 32.0, radius: 8.0, color: rgb(30, 120, 220), text: "Save", size: 16.0, align: Align.Center }
    print(button.width > wide)
}
```

The values are the painter, the number of its font, the size in points and the text. The result is in points.

### wrapText, lineStarts
Break a long text into lines that fit.
Words: word wrap, line break, multiline, paragraph, text-wrap, overflow-wrap

`wrapText` gives the lines. `lineStarts` gives the byte of the text where each line begins, and the length of the text as its last number. That is for programs that have to know which place in the text a line shows.

```duoryn check
use draw
use font

fn main() uses console, env, files {
    let path = firstFont(systemFonts(), ["DejaVuSans", "LiberationSans-Regular", "segoeui"])?
    var painter = Painter { width: 220, height: 200, fonts: [openFont(path, 400)?] }
    let text = "A shape holds one line of text. Several lines are several shapes."
    var shapes = emptyList<Shape>()
    for i, line in wrapText(painter, 0, 14.0, text, 200.0) {
        shapes.push(Shape { x: 10.0, y: 10.0 + toFloat(i) * 20.0, width: 200.0, height: 20.0, text: line })
    }
    painter = paint(painter, shapes)
    print(shapes.len + 1 == lineStarts(painter, 0, 14.0, text, 200.0).len)
}
```

It breaks at blanks, and at each line end that is in the text. A word that is longer than a line breaks between two letters.

### shortened
Cut a text that is too long and put three dots behind it.
Words: ellipsis, text-overflow, truncate, elide, elidedText, clip

```duoryn check
use draw
use font

fn main() uses console, env, files {
    let path = firstFont(systemFonts(), ["DejaVuSans", "LiberationSans-Regular", "segoeui"])?
    let painter = Painter { width: 200, height: 40, fonts: [openFont(path, 400)?] }
    let name = shortened(painter, 0, 14.0, "A very long name of a file.txt", 100.0)
    print(name.endsWith("…"), textWidth(painter, 0, 14.0, name) <= 100.0)
}
```

A text that fits stays as it is.

### flowOf
Find out whether a paragraph runs from left to right or from right to left.
Words: direction, rtl, ltr, bidi, dir, arabic, hebrew

A line that begins with an English word can belong to an Arabic paragraph. So ask once for the whole paragraph and give the answer to each of its lines as `flow`.

```duoryn
use draw

fn main() {
    print(flowOf("Hello").name)
    print(flowOf("سلام Ada").name)
    let text = "שלום"
    let line = Shape { width: 200.0, height: 20.0, text: text, flow: flowOf(text), align: if flowOf(text) == Flow.ToLeft { Align.Right } else { Align.Left } }
    print(line.align.name)
}
```

```output
ToRight
ToLeft
Right
```

```edges
> flowOf("").name
= "ToRight"
> flowOf("123").name
= "ToRight"
> flowOf("123 سلام").name
= "ToLeft"
```

## Photos and groups

### imageOf
Make a picture from pixels, so that a shape can show it.
Words: bitmap, ImageData, createImageBitmap, QImage, drawImage, photo, thumbnail, sprite

The pixels are four bytes each: blue, green, red and how solid. For a file use `readPng` of the module [png](/docs/libraries/png), which gives the same kind of picture.

```duoryn
use draw

fn main() {
    // Two pixels: one blue, one red
    var pixels = bytes(8, 255)
    pixels.putNumber(0, 4, rgb(0, 0, 255))
    pixels.putNumber(4, 4, rgb(255, 0, 0))
    let flag = imageOf(2, 1, pixels)?
    let painter = paint(Painter { width: 100, height: 50 }, [Shape { width: 100.0, height: 50.0, radius: 8.0, image: flag }])
    print(flag.width, flag.height, painter.pixels.len)
    match imageOf(10, 10, pixels) {
        Ok(_) {}
        Err(reason) { print(reason) }
    }
}
```

```output
2 1 20000
expected 400 bytes for a picture of this size, found 8
```

The picture fills the box of the shape. What goes beyond the form of the box is cut off on both sides, so nothing gets distorted. Keep the `Image` in a variable and use it again, because making it takes time.

### colorAt
Read the color of one pixel of a picture.
Words: getPixel, getImageData, color picker, pipette, eyedropper

```duoryn
use draw

fn main() {
    var pixels = bytes(8, 255)
    pixels.putNumber(4, 4, rgb(255, 0, 0))
    let picture = imageOf(2, 1, pixels)?
    print(colorAt(picture, 0, 0) == rgb(255, 255, 255))
    print(colorAt(picture, 1, 0) == rgb(255, 0, 0))
}
```

```output
true
true
```

The first number is the column and the second one the row, both from 0 on. In a pixel that lets something through, red, green and blue are already multiplied by how solid it is. So its color is darker than the one that you have put in.

Several shapes together can be one: put them into `shapes`. Then `solid` fades all of them at once, and `within` draws only the part in a frame.

```duoryn
use draw

fn main() {
    let dots = [0, 1, 2].map(i => Shape { x: toFloat(i) * 8.0, width: 12.0, height: 12.0, radius: 6.0, color: rgb(0, 0, 0) })
    // The dots lie over each other, but the group is equally see-through everywhere.
    let group = Shape { shapes: dots, solid: 0.5, within: Some(Frame { x: 0.0, y: 0.0, width: 20.0, height: 12.0 }) }
    let painter = paint(Painter { width: 40, height: 12 }, [group])
    print(painter.pixels[4 * (6 * 40 + 6)], painter.pixels[4 * (6 * 40 + 10)], painter.pixels[4 * (6 * 40 + 24)])
}
```

```output
127 127 127
```

## A field in which somebody writes

These functions are for a text field of your own. The module [ui](/docs/libraries/ui) has a finished one.

### textLine, caretAt, byteAt, markedParts
Find out where each letter of a line stands, for a caret, a click and a selection.
Words: cursor position, caret, hit test, selection, getClientRects, caretPositionFromPoint, cursorToX, xToCursor

`textLine` measures the line once, and the other three answer from it. Places in a text are bytes, as everywhere in Duoryn.

```duoryn check
use draw
use font

fn main() uses console, env, files {
    let path = firstFont(systemFonts(), ["DejaVuSans", "LiberationSans-Regular", "segoeui"])?
    let painter = Painter { width: 200, height: 40, fonts: [openFont(path, 400)?] }
    let line = textLine(painter, 0, 16.0, "Hello Ada", Flow.ByText)
    print("the caret in front of Ada stands at", caretAt(line, 6), "points")
    print("a click at the far left goes to byte", byteAt(line, 0.0))
    for part in markedParts(line, 0, 5) { print("color from", part.left, "to", part.right) }
}
```

A selection in a line with Arabic and English can be two parts on the screen, so `markedParts` gives a list. `line.cells` has every letter with its accents as one.

### lineLetters
Get the place of each letter in a line.
Words: glyph positions, letter spacing, kerning, layout, text on a path

The last one is no letter. Its `x` tells where the line ends.

```duoryn check
use draw
use font

fn main() uses console, env, files {
    let path = firstFont(systemFonts(), ["DejaVuSans", "LiberationSans-Regular", "segoeui"])?
    let painter = Painter { width: 200, height: 40, fonts: [openFont(path, 400)?] }
    for letter in lineLetters(painter, 0, 16.0, "AVA") { print("byte", letter.at, "at", letter.x) }
}
```

## Outlines for your own purposes

`paint` uses the functions of this part itself. You need them only for something else than a picture on the screen, such as a cutter, a plotter or a stamp from letters.

### pathPieces, outlineMask
Turn a path into straight pieces, and straight pieces into covered pixels.
Words: flatten path, polygon, bezier, rasterizer, antialiasing, mask, plotter, cnc

A piece is four numbers: x and y of its start, x and y of its end. `outlineMask` tells for each pixel how much of it lies inside, from 0 to 255.

```duoryn
use draw

fn main() {
    print(toJson(pathPieces("M0 0 H10 V5", 1.0)))
    let mask = outlineMask(pathPieces("M1 1 H7 L1 7 Z", 1.0))
    print("starts at", mask.x, mask.y)
    for y in 0..mask.height {
        var line = ""
        for x in 0..mask.width { line += intText(mask.cover[y * mask.width + x]).padStart(4, " ") }
        print(line)
    }
}
```

```output
[0,0,10,0,10,0,10,5,10,5,0,0]
starts at 1 1
 255 255 255 255 255 128   0
 255 255 255 255 128   0   0
 255 255 255 128   0   0   0
 255 255 128   0   0   0   0
 255 128   0   0   0   0   0
 128   0   0   0   0   0   0
   0   0   0   0   0   0   0
```

`pathPieces` closes each form, as filling needs it. Parts of a path that it does not understand are left out. A mask can be one pixel larger than the form needs.

### strokeMask
Get how much of each pixel a line covers that goes along straight pieces.
Words: stroke, stroke to path, line width, stroke-width, round cap, round join, polyline, antialiasing, pen

The second value is the width of the line. Its ends and corners are round. The pieces have the form of those from `pathPieces`.

```duoryn
use draw

fn main() {
    // Two pieces: to the right, and then down
    let mask = strokeMask([2.0, 2.0, 9.0, 2.0, 9.0, 2.0, 9.0, 6.0], 2.0)
    for y in 0..mask.height {
        var line = ""
        for x in 0..mask.width { line += intText(mask.cover[y * mask.width + x]).padStart(4, " ") }
        print(line)
    }
}
```

```output
   0   1   0   0   0   0   0   0   1   1   0
   1 211 255 255 255 255 255 255 255 211   1
   1 211 255 255 255 255 255 255 255 255   1
   0   1   0   0   0   0   0   0 255 255   0
   0   0   0   0   0   0   0   0 255 255   0
   0   0   0   0   0   0   0   0 255 255   0
   0   0   0   0   0   0   0   1 211 211   1
   0   0   0   0   0   0   0   0   1   1   0
```

`pathPieces` closes each form, so a line along its result also goes back to the start. For a line with two ends leave out its last piece, or write the pieces yourself. To draw a line in a picture use a `Shape` with `path` and `line`, which does all of this.

```edges
> strokeMask([], 2.0).width
= 0
> strokeMask([1.0, 1.0, 5.0, 1.0], 0.0).width
= 0
> strokeMask([5.5, 5.5, 5.5, 5.5], 3.0).cover.len > 0
# A piece without a length is a dot.
= true
```

### glyphOf, fontHas, pairMove, glyphPieces
Look up a letter in a font and get its outline.
Words: glyph, font outline, kerning, cmap, text to path, missing glyph, fontTools

`fontHas` asks the bytes of a font file without opening it, which is quick for many files. `glyphOf` gives the number of the picture for a character, or 0 when the font does not have it. `pairMove` tells how much closer two of them stand.

```duoryn check
use font

fn main() uses console, env, files {
    let path = firstFont(systemFonts(), ["DejaVuSans", "LiberationSans-Regular", "segoeui"])?
    print(fontHas(readFile(path)?, 0x20ac))
    let font = openFont(path, 400)?
    let a = glyphOf(font, 65)
    let v = glyphOf(font, 86)
    print("A and V stand", pairMove(font, a, v) * 100.0 / font.units, "points closer at a size of 100")
    print(glyphPieces(font, a, 100.0).len / 4, "straight pieces")
}
```

Characters are numbers of Unicode: 65 is A and `0x20ac` is €.

### glyphPicture, glyphLayers
Get the colored picture of an emoji out of its font.
Words: emoji image, export emoji, color glyph, bitmap glyph, CBDT, CBLC, COLR, CPAL, sprite

There are two kinds of fonts with colors. Those on Linux have a small PNG file for each picture, and `glyphPicture` gives it. Those on Windows put several outlines with one color each on top of each other, and `glyphLayers` gives these, the lowest first. A `glyph` is the number from `glyphOf`.

```duoryn check
use font

fn main() uses console, env, files {
    let font = openFont(firstFont(systemFonts(), ["NotoColorEmoji", "seguiemj"])?, 400)?
    let glyph = glyphOf(font, 0x1F600)
    let picture = glyphPicture(font, glyph)
    if picture.data.len > 0 { writeFile("smile.png", picture.data)? } else {
        for layer in glyphLayers(font, glyph) { print("outline", layer.glyph, "in the color", layer.color) }
    }
}
```

Without a picture `data` is empty. A plain letter has one layer, which is itself with the color 0. This stands for the color of the text. An emoji from several characters, such as a flag, has a glyph of its own that only `shaped` finds.

### shaped, scriptOf, isShaped
Get the glyphs of a text in Arabic, Hindi and other scripts whose letters change.
Words: harfbuzz, text shaping, ligature, gsub, gpos, complex text layout

`textLine` and `lineLetters` do this for you. `isShaped` says whether a character needs it, and `scriptOf` gives the number of its script. `shaped` wants letters of one script, where each of them stands in the text, and `true` for a script from right to left.

```duoryn check
use font

fn main() uses console, env, files {
    print(isShaped(0x633), isShaped(65))
    let font = openFont(firstFont(systemFonts(), ["NotoSansArabic-Regular", "DejaVuSans", "tahoma"])?, 400)?
    // The word سلام. Each of its letters has two bytes.
    for glyph in shaped(font, scriptOf(0x633), [0x633, 0x644, 0x627, 0x645], [0, 2, 4, 6, 8], true) {
        print("glyph", glyph.glyph, "for byte", glyph.at, "is", glyph.width, "units wide")
    }
}
```
