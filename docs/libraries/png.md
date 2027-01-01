---
title: PNG pictures
group: Data and text
summary: Read PNG files into pixels, and make PNG files from pictures of your program.
module: png
---

```duoryn
use draw
use png

fn main() uses console, files {
    let circle = Shape { x: 8.0, y: 8.0, width: 48.0, height: 48.0, radius: 24.0, color: rgb(30, 120, 220) }
    let painter = paint(Painter { width: 64, height: 64, back: 0 }, [circle])
    writeFile("icon.png", writePng(imageOf(64, 64, painter.pixels)?))?
    let back = readPng(readFile("icon.png")?, 1000000)?
    print(back.width, back.height, colorAt(back, 32, 32) == rgb(30, 120, 220))
}
```

```output
64 64 true
```

PNG is the usual format for icons, drawings and pictures of the screen. It keeps every pixel as it is and can let the background through. This module reads and writes it. It does not read JPEG, GIF, WebP or SVG.

A picture is an `Image` of the module [draw](/docs/libraries/draw). There you find `imageOf`, which makes one from pixels, `colorAt`, which reads a pixel, and `paint`, which makes it larger or smaller and draws on it.

## Read and write

### readPng
Turn the bytes of a PNG file into a picture.
Words: decode png, load image, open picture, PIL, sharp, createImageBitmap, QImage, thumbnail, upload

The second value is how many pixels the picture may have. A file of a few thousand bytes can stand for thousands of millions of pixels, and this number keeps it from filling your memory. 40 million is enough for a large photo and needs at least 160 MB.

```duoryn
use draw
use png

fn main() {
    let small = writePng(imageOf(20, 10, bytes(800, 255))?)
    print(readPng(small, 1000)?.width)
    match readPng(small, 100) {
        Ok(picture) { print(picture.width) }
        Err(reason) { print(reason) }
    }
}
```

```output
20
the picture has 20 x 10 pixels, more than the 100 that are allowed
```

It reads every kind of PNG: gray, with a palette, with 16 bits for each color, and those that appear in steps. An `Image` always has 8 bits for each color. Of its checksums only the one of the pixels is compared. Texts and color profiles in the file are left out.

To make a thumbnail, draw the picture into a smaller box:

```duoryn
use draw
use png

fn thumbnail(file: Bytes, size: Int) -> Result<Bytes> {
    let photo = readPng(file, 40000000)?
    let side = toFloat(size)
    let small = paint(Painter { width: size, height: size }, [Shape { width: side, height: side, image: photo }])
    return Ok(writePng(imageOf(size, size, small.pixels)?))
}

fn main() {
    let photo = writePng(imageOf(300, 200, bytes(240000, 200))?)
    let small = readPng(thumbnail(photo, 50)?, 10000)?
    print(small.width, small.height)
}
```

```output
50 50
```

What goes beyond the square is cut off on both sides.

```edges
use draw
> readPng("", 100)?.width
! this is not a PNG file
> readPng("GIF89a", 100)?.width
! this is not a PNG file
> readPng(writePng(imageOf(2, 2, bytes(16))?).take(40), 100)?.width
! the PNG file ends too early
> readPng(writePng(imageOf(2, 2, bytes(16))?), 4)?.width
= 2
> readPng(writePng(imageOf(2, 2, bytes(16))?), 3)?.width
! the picture has 2 x 2 pixels, more than the 3 that are allowed
```

### pngPixels
Get only the pixels of a PNG file, for a program that does not draw.
Words: raw pixels, decode png, rgba, bgra, pixel buffer, texture, getImageData, stb_image

The result has four bytes for each pixel, row by row: blue, green, red and how solid it is. The second value is again how many pixels are allowed. The width and the height stand in the file itself:

```duoryn
use draw
use png

fn main() {
    let file = writePng(imageOf(3, 2, bytes(24, 255))?)
    let pixels = pngPixels(file, 1000)?
    // In the file the highest byte of a number comes first.
    let width = file[18] * 256 + file[19]
    let height = file[22] * 256 + file[23]
    print(width, height, pixels.len)
}
```

```output
3 2 24
```

Take it for `setIcon` of the module [window](/docs/libraries/window), or for a texture. To draw the picture use `readPng`.

```edges
use draw
> pngPixels("GIF89a", 100)?.len
! this is not a PNG file
> pngPixels(writePng(imageOf(2, 2, bytes(16))?), 3)?.len
! the picture has 2 x 2 pixels, more than the 3 that are allowed
> pngPixels(writePng(imageOf(1, 1, bytes(4, 255))?), 1)?.len
= 4
```

### writePng
Turn a picture into the bytes of a PNG file.
Words: encode png, save image, export, toDataURL, toBlob, screenshot, image response, og image

Save them with `writeFile`, or send them as the answer of a server with the content type `image/png`.

```duoryn check
use draw
use http
use png

fn handle(request: Request) -> Response {
    let bar = Shape { y: 20.0, width: 120.0, height: 20.0, radius: 10.0, color: rgb(30, 140, 90) }
    let chart = paint(Painter { width: 200, height: 60 }, [bar])
    return match imageOf(200, 60, chart.pixels) {
        Ok(picture) { Response { contentType: "image/png", body: writePng(picture) } }
        Err(reason) { Response { status: 500, body: reason } }
    }
}

fn main() uses net, console {
    listen(8080)?
    serveHttp(handle, 4)
}
```

The same picture always gives the same bytes. With `back: 0` in the painter the background stays clear, as in the first example of this page.

```edges
use draw
> writePng(imageOf(1, 1, bytes(4))?).slice(1, 4).asText()
= "PNG"
> writePng(imageOf(1, 1, bytes(4, 255))?) == writePng(imageOf(1, 1, bytes(4, 255))?)
= true
> colorAt(readPng(writePng(imageOf(1, 1, bytes(4, 255))?), 1)?, 0, 0) == rgb(255, 255, 255)
= true
> writePng(imageOf(1000, 1000, bytes(4000000))?).len < 10000
= true
```
