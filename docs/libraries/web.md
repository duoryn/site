---
title: Web helpers
group: Web and network
summary: Forms, cookies, files, safe texts and WebSockets for your HTTP server.
module: web
---

```duoryn check
use http
use web

fn handle(request: Request) -> Response uses files, net {
    if request.path == "/hello" {
        let name = queryValue("name").getOr("you")
        return Response { contentType: "text/html; charset=utf-8", body: "<h1>Hello " + escapeHtml(name) + "</h1>" }
    }
    return staticFile("public", request).getOr(Response { status: 404, body: "not found" })
}

fn main() uses files, net, console {
    print("http://localhost:" + intText(listen(8080)?) + "/hello?name=Ada")
    serveHttp(handle, 4)
}
```

These functions stand beside the [HTTP server](/docs/libraries/http): they read what a browser has sent and prepare what goes back. Save a program with a server as `server.duo`, start it with `duoryn run server.duo`, and ask it from a second terminal, as shown below it.

| You want | Use |
| --- | --- |
| A value from the address, `?q=tea` | `queryValue` |
| The fields of a form | `formFields`, with uploaded files `formParts` |
| To put a text into a page | `escapeHtml`, always |
| To send images, styles and pages from a folder | `staticFile` |

## Read what was sent

### queryValue
Read one value behind the question mark of the address, such as `?q=tea`.
Words: query parameter, url parameter, GET, search, ?, query string

The value can be missing, so the result is an `Option`. `getOr` names what counts then. A value is always a `Text`, so use `parseInt` for a number.

```duoryn check
use http
use web

fn handle(_req: Request) -> Response uses net {
    let word = queryValue("q").getOr("everything")
    let page = parseInt(queryValue("page").getOr("")).getOr(1)
    return Response { body: "Page " + intText(page) + " for " + word + "\n" }
}

fn main() uses net {
    listen(8080)?
    serveHttp(handle, 4)
}
```

```text
$ curl "http://localhost:8080/search?q=green%20tea&page=2"
Page 2 for green tea
$ curl http://localhost:8080/search
Page 1 for everything
```

```edges
use http
uses net
> queryValue("q")
# No request is there, or the address has no such value.
= None
> queryValue("page").getOr("1")
= "1"
> parseInt(queryValue("page").getOr("")).getOr(1)
= 1
> queryValue("page").getOr(1)
# A value is a text. Make a number of it with `parseInt`.
x E206  type mismatch: expected Text, got Int, intText(n) makes a Text
> formFields("q=&page=2").get("q")
# `queryValue` reads the query the same way. A name without a value is there, but empty.
= Some("")
> formFields("Q=tea").get("q")
= None
```

### formFields
Read the fields that a form in a page has sent.
Words: form, POST, urlencoded, parse form, input fields, parse query

A form with `method="post"` puts its fields into the body of the request. The result is a `Map` from names to texts. Use `get`, because a field can be missing.

```duoryn
use http
use web

fn handle(req: Request) -> Response {
    let form = formFields(lossyText(req.body))
    return Response { body: form.get("name").getOr("Nobody") + " orders " + form.get("item").getOr("nothing") }
}

fn main() uses console {
    let sent = Request { method: "POST", path: "/orders", body: "name=Ada+Lovelace&item=tea%20%26%20cake" }
    print(handle(sent).body.asText())
}
```

```output
Ada Lovelace orders tea & cake
```

```edges
> formFields("name=Ada&item=tea")
= {"name":"Ada","item":"tea"}
> formFields("")
= {}
> formFields("a=1&a=2")
# The first value counts. `formValues` gives both.
= {"a":"1"}
> formFields("a")
= {"a":""}
> formFields("=1")
# A name can be empty.
= {"":"1"}
> formFields("a=b=c")
= {"a":"b=c"}
> formFields("full+name=Ada+Lovelace")
= {"full name":"Ada Lovelace"}
> formFields("a=1%2B1")
= {"a":"1+1"}
> formFields("a=100%")
# A `%` without two digits behind it stays as it is.
= {"a":"100%"}
> formFields("a=%C3%A4%F0%9F%98%80")
= {"a":"ä😀"}
> formFields("&&a=1&")
= {"a":"1"}
> formFields("a=1;b=2")
# Only `&` separates two fields.
= {"a":"1;b=2"}
> formFields("a=1")["b"]
# Use `get` for a field that can be missing.
! the map has no key "b"
> formFields("a=1".asBytes())
x E206  wrong arguments to formFields: got (Bytes), it is declared as fn formFields(source: Text) -> Map<Text, Text>, tryText(data) makes a Text, hexText(data) of the module crypto shows any bytes such as a digest, readText(path) reads a file as a Text
```

### formValues
Read all values of one name, for example of several ticked boxes.
Words: checkbox, multiple values, repeated field, array, select multiple

`formFields` keeps only the first value of a name.

```duoryn
use web

fn main() uses console {
    let sent = "size=small&extra=milk&extra=sugar"
    print(formValues(sent, "extra").join(" and "))
    print(formValues(sent, "cake").len)
}
```

```output
milk and sugar
0
```

```edges
let sent = "size=small&extra=milk&extra=sugar&note="
> formValues(sent, "extra")
= ["milk","sugar"]
> formValues(sent, "cake")
= []
> formValues(sent, "note")
# An empty field is there.
= [""]
> formValues(sent, "Extra")
= []
> formValues("", "extra")
= []
> formValues("extra=milk,sugar", "extra")
# A comma separates nothing.
= ["milk,sugar"]
> formValues("extra[]=milk&extra[]=sugar", "extra")
# Some pages write `extra[]`. This is a part of the name.
= []
> formValues("extra=1&extra=1", "extra")
= ["1","1"]
```

### formParts
Read a form that brings files.
Words: file upload, multipart, form-data, save upload, image upload

The form in the page needs `method="post" enctype="multipart/form-data"`. A part with a file has a `fileName`, and its content is in `data`. Do not use the `fileName` as a path on your disk, because the client can write anything there. For files over 1 MiB call `bodyLimit` before `serveHttp`.

```duoryn check
use http
use web

fn handle(req: Request) -> Response uses net {
    match formParts(req) {
        Ok(parts) {
            let lines = parts.map(part => part.name + ": " + part.fileName.getOr("no file") + ", " + intText(part.data.len) + " bytes\n")
            return Response { body: lines.join("") }
        }
        Err(reason) { return Response { status: 400, body: reason + "\n" } }
    }
}

fn main() uses net {
    listen(8080)?
    serveHttp(handle, 4)
}
```

```text
$ echo "2 cups" > order.txt
$ curl -F title=Order -F list=@order.txt http://localhost:8080
title: no file, 5 bytes
list: order.txt, 7 bytes
```

```edges
use http
uses net
> match formParts(Request { method: "POST", path: "/", body: "name=Ada" }) { Ok(parts) { intText(parts.len) } Err(reason) { reason } }
# A form without `enctype="multipart/form-data"` is read by `formFields`.
= "expected the content type multipart/form-data, found \"\""
> formParts("name=Ada")
# It takes the whole request.
x E206  wrong arguments to formParts: got (Text), it is declared as fn formParts(req: Request) -> Result<List<FormPart>>
```

### cookie
Read a cookie that the browser has sent back.
Words: get cookie, session, login, remember

A cookie is a small text that the browser keeps for your site and sends with every request. The person in front of the browser can change it, so do not trust it without a check.

```duoryn check
use http
use web

fn handle(_req: Request) -> Response uses net {
    match cookie("name") {
        Some(name) { return Response { body: "Welcome back, " + urlDecode(name) + "\n" } }
        None { return Response { body: "Nice to meet you\n" } }
    }
}

fn main() uses net {
    listen(8080)?
    serveHttp(handle, 4)
}
```

```text
$ curl -b "name=Ada%20Lovelace" http://localhost:8080
Welcome back, Ada Lovelace
$ curl http://localhost:8080
Nice to meet you
```

```edges
uses net
> cookie("name")
= None
> cookie("")
= None
> cookie("name") == ""
# The result is an `Option`.
x E206  type mismatch: expected Option<Text>, got Text, wrap the value in Some(...)
```

### headerList
Read a header that may come several times as one text.
Words: join headers, Accept, comma, repeated header, combine

```duoryn check
use http
use web

fn handle(_req: Request) -> Response uses net { return Response { body: headerList("Accept-Language") + "\n" } }

fn main() uses net {
    listen(8080)?
    serveHttp(handle, 4)
}
```

```text
$ curl -H "Accept-Language: de" -H "Accept-Language: en" http://localhost:8080
de, en
```

```edges
uses net
> headerList("Accept")
# A missing header gives an empty text.
= ""
> headerList("Accept").split(",").len
# One empty part, and not none.
= 1
> headerList("")
= ""
```

### headerHas
Ask whether one word stands in a header with a list.
Words: header contains, Cache-Control, no-cache, Connection, check header

It compares whole words between the commas, so `no-cache` does not find `no-cache-please`.

```duoryn check
use http
use web

fn handle(_req: Request) -> Response uses net {
    if headerHas("Cache-Control", "no-cache") { return Response { body: "Freshly made\n" } }
    return Response { body: "From the shelf\n" }
}

fn main() uses net {
    listen(8080)?
    serveHttp(handle, 4)
}
```

```text
$ curl -H "Cache-Control: max-age=0, No-Cache" http://localhost:8080
Freshly made
$ curl http://localhost:8080
From the shelf
```

```edges
uses net
> headerHas("Cache-Control", "no-cache")
# The header is not there.
= false
> headerHas("Cache-Control", "")
# No header contains an empty word.
= false
> headerHas("Cache-Control")
x E206  wrong arguments to headerHas: got (Text), it is declared as fn headerHas(name: Text, word: Text) -> Bool
```

## Set cookies

### setCookie
Give the browser a small text that it sends back with every request.
Words: cookie, session, login, remember me, delete cookie, logout

The last number is how long the cookie lasts, in seconds. 0 keeps it until the browser closes, and -1 deletes it. Pass a text with spaces or special letters through `urlEncode`.

```duoryn check
use http
use web

fn handle(req: Request) -> Response uses net {
    if req.path == "/bye" { setCookie("name", "", -1) } else { setCookie("name", urlEncode("Ada Lovelace"), 7 * 24 * 3600) }
    return Response { body: "Done\n" }
}

fn main() uses net {
    listen(8080)?
    serveHttp(handle, 4)
}
```

```text
$ curl -s -i http://localhost:8080 | grep Set-Cookie
Set-Cookie: name=Ada%20Lovelace; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=604800
```

A cookie cannot hold a space. Without `urlEncode` the request stops:

```duoryn stops
use web

fn main() uses net { setCookie("name", "Ada Lovelace", 3600) }
```

```output
main.duo:3: the value of the cookie name cannot hold the byte 32 at position 3, pass it through urlEncode
```

```edges
uses net
> setCookie("name", "Ada", 0)
  "set"
= "set"
> setCookie("name", "", 0)
  "set"
# This keeps an empty cookie. Only -1 deletes it.
= "set"
> setCookie("", "Ada", 0)
  "set"
! a cookie needs a name
> setCookie("my name", "Ada", 0)
  "set"
! the name of a cookie cannot hold the byte 32 at position 2
> setCookie("name", "Käthe", 0)
  "set"
! the value of the cookie name cannot hold the byte 195 at position 1, pass it through urlEncode
> setCookie("name", "a;b", 0)
  "set"
! the value of the cookie name cannot hold the byte 59 at position 1, pass it through urlEncode
> setCookie("name", urlEncode("a;b Käthe"), 0)
  "set"
= "set"
> setCookie("name", "a".repeat(4092), 0)
  "set"
= "set"
> setCookie("name", "a".repeat(4093), 0)
  "set"
! browsers take up to 4096 bytes as name and value of a cookie, found 4097, so store the data and send its key
> setCookie("name", "Ada")
  "set"
x E206  wrong arguments to setCookie: got (Text, Text), it is declared as fn setCookie(name: Text, value: Text, seconds: Int)
```

### sendCookie
Set a cookie and choose its details, such as the path or whether scripts may read it.
Words: cookie options, httpOnly, sameSite, secure, domain, path

Without other values a `Cookie` is careful: scripts in the page cannot read it, and it travels only over `https`. Here a script needs to read the colours, so `httpOnly` is off.

```duoryn check
use http
use web

fn handle(_req: Request) -> Response uses net {
    sendCookie(Cookie { name: "theme", value: "dark", seconds: 3600, path: "/shop", httpOnly: false })
    return Response { body: "Dark it is\n" }
}

fn main() uses net {
    listen(8080)?
    serveHttp(handle, 4)
}
```

```text
$ curl -s -i http://localhost:8080 | grep Set-Cookie
Set-Cookie: theme=dark; Path=/shop; Secure; SameSite=Lax; Max-Age=3600
```

```edges
uses net
> sendCookie(Cookie { name: "theme", value: "dark" })
  "set"
= "set"
> sendCookie(Cookie { value: "dark" })
  "set"
x E210  missing field name of Cookie
> sendCookie(Cookie { name: "theme", sameSite: "lax" })
  "set"
! sameSite of the cookie theme is Strict, Lax or None, found "lax"
> sendCookie(Cookie { name: "theme", sameSite: "None", secure: false })
  "set"
! browsers ignore the cookie theme unless it is secure
> sendCookie(Cookie { name: "theme", path: "shop" })
  "set"
! the path of the cookie theme begins with a slash, found "shop"
> sendCookie(Cookie { name: "theme", domain: "https://shop.example" })
  "set"
! the domain of the cookie theme cannot hold the byte 58 at position 5
> sendCookie(Cookie { name: "__Host-id", value: "7", path: "/shop" })
  "set"
! browsers ignore the cookie __Host-id unless it has the path / and no domain
> sendCookie(Cookie { name: "theme", value: "dark", maxAge: 60 })
  "set"
# The field is called `seconds`.
x E210  unknown field maxAge of Cookie, it has name, value, seconds, path, domain, sameSite, secure, httpOnly
```

## Write safe texts

### escapeHtml
Put a text into a page so that nobody can add tags or scripts with it.
Words: html, XSS, escape, sanitize, &lt;, special characters, template

Use this for every text that comes from a person, a file or a database. Without it, somebody can enter a script as a name, and it runs in the browser of everybody who sees the page.

```duoryn
use http
use web

fn page(name: Text) -> Response {
    let html = "<h1>Hello " + escapeHtml(name) + "</h1>"
    return Response { contentType: "text/html; charset=utf-8", body: html }
}

fn main() uses console {
    print(page("Ada").body.asText())
    print(page("<script>alert(1)</script>").body.asText())
}
```

```output
<h1>Hello Ada</h1>
<h1>Hello &lt;script&gt;alert(1)&lt;/script&gt;</h1>
```

```edges
> escapeHtml("")
= ""
> escapeHtml("Tom & Jerry")
= "Tom &amp; Jerry"
> escapeHtml("1 < 2 > 0")
= "1 &lt; 2 &gt; 0"
> escapeHtml("\"tea\" and 'cake'")
# So a value in an attribute stays inside its quotes.
= "&quot;tea&quot; and &#39;cake&#39;"
> escapeHtml(escapeHtml("a & b"))
# Do it once only.
= "a &amp;amp; b"
> escapeHtml("Käthe 😀")
= "Käthe 😀"
> escapeHtml("a\nb")
# A line end stays. HTML shows it as a blank.
= "a\nb"
> escapeHtml("javascript:alert(1)")
# This does not make the address of a link safe.
= "javascript:alert(1)"
> escapeHtml(5)
x E206  wrong arguments to escapeHtml: got (Int), it is declared as fn escapeHtml(text: Text) -> Text, intText(n) makes a Text
```

### urlEncode
Put a text into an address, also with spaces, `&` or `?` in it.
Words: percent encoding, escape url, %20, encodeURIComponent, link

Encode each value by itself, not the whole address, because `/`, `?` and `&` are replaced as well.

```duoryn
use web

fn main() uses console {
    let word = "tea & cake?"
    print("https://shop.example/search?q=" + urlEncode(word))
}
```

```output
https://shop.example/search?q=tea%20%26%20cake%3F
```

```edges
> urlEncode("")
= ""
> urlEncode("green tea")
= "green%20tea"
> urlEncode("a/b?c=d&e")
= "a%2Fb%3Fc%3Dd%26e"
> urlEncode("ä😀")
# One `%` for each byte.
= "%C3%A4%F0%9F%98%80"
> urlEncode("a+b")
= "a%2Bb"
> urlEncode("-_.~")
= "-_.~"
> urlEncode("100%")
= "100%25"
> urlEncode(urlEncode("a b"))
# Do it once only.
= "a%2520b"
> urlEncode("https://shop.example/tea")
# Only the values of an address, never the whole one.
= "https%3A%2F%2Fshop.example%2Ftea"
> urlEncode(17)
x E206  wrong arguments to urlEncode: got (Int), it is declared as fn urlEncode(value: Text) -> Text, intText(n) makes a Text
```

### urlDecode
Get the original text back from a part of an address.
Words: percent decoding, unescape, %20, decodeURIComponent, path

You need this for a part of `req.path`. `queryValue` and `formFields` have already done it. A `+` stays a `+` here.

```duoryn
use http
use web

fn handle(req: Request) -> Response { return Response { body: "Tag: " + urlDecode(req.path.split("/")[2]) } }

fn main() uses console { print(handle(Request { path: "/tags/green%20tea" }).body.asText()) }
```

```output
Tag: green tea
```

```edges
> urlDecode("green%20tea")
= "green tea"
> urlDecode("green+tea")
# A `+` stays. In a form it is a blank, and `formFields` knows that.
= "green+tea"
> urlDecode("%c3%a4")
= "ä"
> urlDecode("100%")
= "100%"
> urlDecode("%zz")
# What is no escape stays as it is.
= "%zz"
> urlDecode("%2520")
= "%20"
> urlDecode("a%2Fb").split("/")
# Split the path first and decode each part then.
= ["a","b"]
> urlDecode("%ff")
# This byte is no letter.
= "�"
> urlDecode(urlEncode("ä & 😀")) == "ä & 😀"
= true
```

### lossyText
Make a text from bytes that may be damaged, without an error.
Words: invalid utf-8, bytes to string, replacement character, decode, from_utf8_lossy

What is not a valid letter becomes the sign `�`. When a mistake should be noticed, use `tryText` instead.

```duoryn
use web

fn main() uses console {
    var data = "tea and cake".asBytes()
    data[3] = 255
    print(lossyText(data))
    print(tryText(data).isOk())
}
```

```output
tea�and cake
false
```

```edges
> lossyText("tea".asBytes())
= "tea"
> lossyText(bytes(0))
= ""
> lossyText(bytes(2, 255))
= "��"
> lossyText("😀".asBytes().take(3))
# One sign for a letter that was cut.
= "�"
> lossyText("ä".asBytes().take(1) + "b")
= "�b"
> lossyText(bytes(1))
# The byte 0 is a letter that nobody sees.
= "\u0000"
> lossyText("tea")
= "tea"
> tryText(bytes(2, 255))
= Err("invalid UTF-8 at byte 0")
```

## Send files

### staticFile
Serve pages, images and styles from a folder.
Words: static files, serve folder, assets, public, download, index.html, website

The result is `None` when there is no such file, so your own pages can follow. `/` finds `index.html`, and `/about` finds `about.html`. Paths that try to leave the folder, such as `/../secret`, find nothing.

```duoryn
use http
use web

fn handle(req: Request) -> Response uses files, net {
    match staticFile("public", req) {
        Some(file) { return file }
        None { return Response { status: 404, body: "Not found" } }
    }
}

fn main() uses files, net, console {
    createDir("public")?
    writeFile("public/index.html", "<h1>Tea shop</h1>")?
    let answer = handle(Request { path: "/" })
    print(answer.contentType + ": " + answer.body.asText())
    print(handle(Request { path: "/../main.duo" }).status)
}
```

```output
text/html; charset=utf-8: <h1>Tea shop</h1>
404
```

```edges
use http
uses files, net
fn send(req: Request) -> Text uses files, net { return match staticFile("public", req) { Some(file) { intText(file.status) + " " + file.contentType + " " + file.body.asText() } None { "None" } } }
createDir("public")?
writeFile("public/index.html", "<h1>Tea</h1>")?
writeFile("public/about.html", "About")?
writeFile("public/.secret", "x")?
writeFile("public/empty.txt", "")?
> send(Request { path: "/" })
= "200 text/html; charset=utf-8 <h1>Tea</h1>"
> send(Request { path: "/about" })
= "200 text/html; charset=utf-8 About"
> send(Request { path: "/about.html" })
= "200 text/html; charset=utf-8 About"
> send(Request { path: "/About" })
# Upper and lower case count.
= "None"
> send(Request { path: "/empty.txt" })
= "200 text/plain; charset=utf-8 "
> send(Request { path: "/missing" })
= "None"
> send(Request { path: "/.secret" })
# A name that starts with a dot is never sent.
= "None"
> send(Request { path: "/../main.duo" })
= "None"
> send(Request { path: "" })
= "None"
> send(Request { path: "/about?x=1" })
# The path of a real request has no query.
= "None"
> send(Request { method: "POST", path: "/about" })
= "None"
> createDir("public/tea")?
  send(Request { path: "/tea" })
# A folder needs the slash at its end and an `index.html`.
= "None"
> createDir("public/tea")?
  writeFile("public/tea/index.html", "Tea")?
  send(Request { path: "/tea/" })
= "200 text/html; charset=utf-8 Tea"
> staticFile("nowhere", Request { path: "/" }).isNone()
# A missing folder is no error.
= true
```

### mimeType
Find the content type for a file name, such as image/png.
Words: content type, file extension, media type, png, pdf, jpg

An unknown ending gives `application/octet-stream`, which means any bytes. `staticFile` does this by itself.

```duoryn
use web

fn main() uses console { for name in ["photo.PNG", "bill.pdf", "notes.xyz"] { print(name + ": " + mimeType(name)) } }
```

```output
photo.PNG: image/png
bill.pdf: application/pdf
notes.xyz: application/octet-stream
```

```edges
> mimeType("photo.JPG")
= "image/jpeg"
> mimeType("archive.tar.gz")
# The last ending counts.
= "application/gzip"
> mimeType("README")
= "application/octet-stream"
> mimeType("")
= "application/octet-stream"
> mimeType("png")
# The dot belongs to the ending.
= "application/octet-stream"
> mimeType(".png")
= "image/png"
> mimeType("my.folder/file")
= "application/octet-stream"
> mimeType("photo.png ")
= "application/octet-stream"
> mimeType("photo.png?size=2")
= "application/octet-stream"
```

### publicPath
Turn the path of a request into a file name that cannot leave your folder.
Words: path traversal, safe path, .., directory traversal, sanitize path

Use this when you open files by yourself. `staticFile` already does it. The result has no slash at its start, and `None` means that the path is not allowed.

```duoryn
use web

fn main() uses console {
    for path in ["/photos/my%20cat.png", "/../passwords.txt", "/.secret"] { print(path + " -> " + publicPath(path).getOr("refused")) }
}
```

```output
/photos/my%20cat.png -> photos/my cat.png
/../passwords.txt -> refused
/.secret -> refused
```

```edges
> publicPath("/")
# The folder itself.
= Some("")
> publicPath("")
= None
> publicPath("photos/cat.png")
# A path starts with a slash.
= None
> publicPath("/photos/")
= Some("photos/")
> publicPath("/photos//cat.png")
= None
> publicPath("/a/../b")
= None
> publicPath("/%2e%2e/b")
= None
> publicPath("/a..b")
= Some("a..b")
> publicPath("/a%2Fb")
= Some("a/b")
> publicPath("/a\\b")
= None
> publicPath("/100%")
= None
> publicPath("/K%C3%A4se 1.png")
= Some("Käse 1.png")
> publicPath("/a%00.png")
= None
> publicPath("/a%ff")
= None
```

### httpDate
Write a time the way headers want it.
Words: date header, Last-Modified, Expires, GMT, format date

It takes seconds, while `unixMillis()` gives milliseconds, so divide by 1000.

```duoryn
use web

fn main() uses console {
    let changed = 1767225600000
    print(httpDate(changed / 1000))
}
```

```output
Thu, 01 Jan 2026 00:00:00 GMT
```

```edges
> httpDate(0)
= "Thu, 01 Jan 1970 00:00:00 GMT"
> httpDate(-1)
! httpDate takes seconds since 1970, up to the year 9999, found -1
> httpDate(253402300799)
= "Fri, 31 Dec 9999 23:59:59 GMT"
> httpDate(253402300800)
! httpDate takes seconds since 1970, up to the year 9999, found 253402300800
> httpDate(1767225600000)
# These are milliseconds. Divide by 1000.
! httpDate takes seconds since 1970, up to the year 9999, found 1767225600000
> httpDate(1.5)
x E206  wrong arguments to httpDate: got (Float), it is declared as fn httpDate(seconds: Int) -> Text, toFloat(n) turns the Int into a Float, x.toInt() drops the decimals of the Float
```

## Make answers smaller

### compressed
Send a generated page compressed, so that it arrives sooner.
Words: gzip, brotli, compress response, smaller, bandwidth, speed

It compresses only when the client can read it and when it helps: a text of at least 512 bytes. In every other case the response comes back as it was. `staticFile` does this by itself.

```duoryn check
use http
use web

fn handle(_req: Request) -> Response uses net {
    let list = "Green tea, 9.50 EUR\n".repeat(200)
    return compressed(Response { body: list })
}

fn main() uses net {
    listen(8080)?
    serveHttp(handle, 4)
}
```

```text
$ curl -s http://localhost:8080 | wc -c
4000
$ curl -s -i -H "Accept-Encoding: gzip" http://localhost:8080 | grep -a Encoding
Content-Encoding: gzip
```

```edges
use http
uses net
> compressed(Response { body: "tea ".repeat(1000) }).body.len
# No client is there that can read it compressed.
= 4000
> compressed(Response { status: 304, body: "" }).status
= 304
> compressed("tea")
# It takes the whole response.
x E206  wrong arguments to compressed: got (Text), it is declared as fn compressed(r: Response) -> Response
```

### negotiated
Choose the compression for an answer that you send in parts.
Words: gzip stream, brotli, content encoding, Accept-Encoding, chunked

It returns `"br"`, `"gzip"` or an empty text, and it adds the headers for it. You then have to compress every part, with `compressStart`, `compressPart` and `compressEnd` from the module `compress`. For an answer in one piece, `compressed` is easier.

```duoryn check
use http
use web
use compress

fn handle(_req: Request) -> Response uses net {
    let text = "Green tea, 9.50 EUR\n".repeat(200)
    let encoding = negotiated("text/plain")
    if encoding == "" { return Response { body: text } }
    return Response { body: compress(encoding, text) }
}

fn main() uses net {
    listen(8080)?
    serveHttp(handle, 4)
}
```

```text
$ curl -s -i -H "Accept-Encoding: br" http://localhost:8080 | grep -a Encoding
Content-Encoding: br
```

```edges
uses net
> negotiated("text/plain")
# Outside of a request, and for a client that takes no compression.
= ""
> negotiated("image/png")
# Pictures are small already.
= ""
> negotiated("")
= ""
> negotiated()
x E206  wrong arguments to negotiated: got (), it is declared as fn negotiated(kind: Text) -> Text
```

## Protect your site and open WebSockets

### sameOrigin
Find out whether a request comes from your own pages.
Words: CSRF, cross site, origin, security, foreign page, forgery

Other sites can send forms to yours, and the browser adds the cookies of your visitor. So ask this before every change, such as an order or a new password. A program that is no browser, such as `curl`, counts as allowed, because it has no cookies of a visitor.

```duoryn check
use http
use web

fn handle(req: Request) -> Response uses net {
    if req.method == "POST" && !sameOrigin() { return Response { status: 403, body: "This form came from another site\n" } }
    return Response { body: "Thank you\n" }
}

fn main() uses net {
    listen(8080)?
    serveHttp(handle, 4)
}
```

```text
$ curl -d "item=tea" -H "Origin: https://evil.example" http://localhost:8080
This form came from another site
$ curl -d "item=tea" -H "Origin: http://localhost:8080" http://localhost:8080
Thank you
```

```edges
uses net
> sameOrigin()
# Without a word about its origin, a request does not come from a page.
= true
> if sameOrigin { "own" } else { "foreign" }
# The brackets belong to the call.
x E205  sameOrigin is a function, a call is written sameOrigin(...)
```

### openSocket
Accept a WebSocket, a connection that stays open in both directions.
Words: websocket, upgrade, chat, live updates, push, realtime

The second value is a tag that says what the connection belongs to, such as a room or a user. `sockets(tag)` finds it again. The body of your response is the first message to the browser. The last value of `serveHttp` names the function that gets every message.

```duoryn check
use http
use web

fn handle(req: Request) -> Response uses net {
    if !sameOrigin() { return Response { status: 403 } }
    if openSocket(req, "echo") { return Response { body: "Connected" } }
    return Response { status: 426, body: "Please come with a WebSocket\n" }
}

fn received(message: Message) uses net { sendSocket(message.socket, "You said " + lossyText(message.data)) }

fn main() uses net {
    listen(8080)?
    serveHttp(handle, 4, 30, received)
}
```

```text
$ curl http://localhost:8080
Please come with a WebSocket
```

In a page, `new WebSocket("ws://localhost:8080/")` opens the connection. In a Duoryn program, `connectSocket` from [WebSocket](/docs/libraries/websocket) does.

```edges
use http
uses net
> openSocket(Request { path: "/" }, "chat")
# A request that asks for no WebSocket.
= false
> openSocket(Request { path: "/" })
# The tag belongs to every connection. It may be the same for all.
x E206  wrong arguments to openSocket: got (Request), it is declared as fn openSocket(req: Request, tag: Text) -> Bool
> openSocket(Request { method: "POST", path: "/" }, "")
= false
```
