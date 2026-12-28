---
title: Sending mail
group: Web and network
summary: Send mails with text, HTML and files through your mail server.
module: mail
guide: Sending mail
---

A program hands a mail to a mail server, which delivers it. You get the address of the server, a user and a password from your mail provider. This module sends mails. It does not read them.

## Send a mail

### mailServer
Read the address of your mail server, with the user and the password.
Words: smtp, smtps, starttls, mail settings, login, port 587, port 465

Write `smtps://` for a server with encryption from the start, usually on port 465, and `smtp://` for one that begins without it and then turns it on, usually on port 587. A mail provider tells you which one it has. An `@` in the user or the password is `%40`.

```duoryn
use mail

fn main() uses console {
    let server = mailServer("smtps://ada%40shop.example:secret@mail.shop.example")?
    print(server.host, server.port)
    print(server.user)
}
```

```output
mail.shop.example 465
ada@shop.example
```

Do not write a password into the program. Put the whole address into a variable of the environment, and read it with `environment("MAIL_URL")?`.

```edges
> mailServer("smtps://mail.shop.example")?.port
= 465
> mailServer("smtp://mail.shop.example")?.port
= 587
> mailServer("smtp://mail.shop.example?tls=none")?.port
# Nothing is encrypted then.
= 25
> mailServer("smtp://ada:tea%2Fcake%40home@mail.shop.example")?.password
= "tea/cake@home"
> mailServer("smtps://mail.shop.example")?.user
= ""
> mailServer("")
= Err("expected a URL that starts with smtps:// or smtp://, found something else")
> mailServer("mail.shop.example")
= Err("expected a URL that starts with smtps:// or smtp://, found something else")
> mailServer("https://mail.shop.example")
= Err("expected a URL that starts with smtps:// or smtp://, found \"https:\"")
> mailServer("smtps://")
= Err("expected a host, or a host with a port from 1 to 65535 in the mail URL, such as smtp://user:password@mail.example.org:587")
> mailServer("smtps://ada@shop.example:secret@mail.shop.example")
= Err("expected smtps://user:password@host:465, write an @ or a ? of a user or a password as %40 or %3F")
> mailServer("smtps://:secret@mail.shop.example")
= Err("the mail URL has an @ but no user in front of it")
> mailServer("smtps://ada:50%@mail.shop.example")
= Err("a % in the mail URL stands in front of two hexadecimal digits, write %25 for the character itself")
> mailServer("smtps://mail.shop.example:99999")
= Err("expected a host, or a host with a port from 1 to 65535 in the mail URL, such as smtp://user:password@mail.example.org:587")
> mailServer("smtps://mail.shop.example?tls=none")
= Err("the option tls of the mail URL can only be tls=none behind smtp://")
> mailServer("smtps://mail.shop.example?timeout=5")
# Change the field `timeoutMillis` of the record for this.
= Err("unknown option \"timeout\" in the mail URL, there are tls, login, roots and name")
```

### sendMail
Send a mail, also with files.
Words: email, smtp, send, attachment, html mail, newsletter, cc, bcc

`Ok` means that the mail server has taken the mail. Whether it reaches its reader is not known at this moment. `rejected` names the addresses that the server has refused.

```duoryn check
use mail

fn main() uses connect, files, clock, random, env, console {
    let server = mailServer(environment("MAIL_URL")?)?
    let receipt = sendMail(server, MailMessage {
        from: "Tea shop <hello@shop.example>",
        to: ["Ada Lovelace <ada@example.org>"],
        subject: "Your order 17",
        text: "Two cups are on their way.",
        files: [MailFile { name: "bill.txt", contentType: "text/plain", data: "2 cups: 24.00 EUR" }],
        id: "order-17@shop.example",
    })?
    print(receipt.rejected.len)
}
```

```text
$ MAIL_URL="smtps://ada%40shop.example:secret@mail.shop.example" duoryn run order.duo
0
```

Most mail servers recognise a mail with the same `id` and drop the second copy. So give one when you may send a mail again after an error.

An address with a line break, for example from a form, could add more readers. It is an error, and nothing is sent:

```duoryn
use mail

fn main() uses connect, files, clock, random, console {
    let server = MailServer { host: "mail.shop.example" }
    let message = MailMessage { from: "hello@shop.example", to: ["ada@example.org\r\nBcc: everybody@example.org"], subject: "Hello", text: "Good to have you here." }
    match sendMail(server, message) {
        Ok(receipt) { print(receipt.answer) }
        Err(reason) { print(reason) }
    }
}
```

```output
the address in to has a line break or another control character at position 15: "ada@example.org\r\nBcc: everybody@example.org"
```

In a web server, send mails from a background job of the module `jobs`. The visitor then does not have to wait for the mail server.

```edges
uses connect, files, clock, random
var server = MailServer { host: "127.0.0.1", port: 1 }
var mail = MailMessage { from: "hello@shop.example", to: ["ada@example.org"], subject: "Hello", text: "Good day" }
> sendMail(server, mail)
# No server answers at this address.
= Err("connection refused: 127.0.0.1:1")
> mail.to = []
  sendMail(server, mail)
= Err("the mail has no recipient in to, cc or bcc")
> mail.to = ["ada"]
  sendMail(server, mail)
= Err("expected an address such as \"ada@example.org\" or \"Ada <ada@example.org>\" in to, found \"ada\"")
> mail.to = ["ada@example.org, bo@example.org"]
  sendMail(server, mail)
# Each address is an item of its own.
= Err("expected an address such as \"ada@example.org\" or \"Ada <ada@example.org>\" in to, found \"ada@example.org, bo@example.org\"")
> mail.to = ["Käthe Tee <kaethe@example.org>"]
  sendMail(server, mail)
# The address is fine, only the server is missing.
= Err("connection refused: 127.0.0.1:1")
> mail.from = ""
  sendMail(server, mail)
= Err("expected an address such as \"ada@example.org\" or \"Ada <ada@example.org>\" in from, found \"\"")
> mail.subject = "Hello\nBcc: bo@example.org"
  sendMail(server, mail)
= Err("the header Subject has a line break or another control character at position 5")
> mail.headers = ["Subject: Hello"]
  sendMail(server, mail)
= Err("sendMail() writes the header Subject from the fields of the message, leave it out of headers")
> mail.headers = ["Urgent"]
  sendMail(server, mail)
= Err("expected a header such as \"List-Id: news.example.org\", found a line without a colon")
> mail.id = "order-17"
  sendMail(server, mail)
= Err("expected an id such as \"order-17@example.org\" for the mail, found \"order-17\"")
> mail.files = [MailFile { name: "", data: "2 cups" }]
  sendMail(server, mail)
= Err("expected a file name of 1 to 255 bytes without control characters for the mail, found \"\"")
> mail.files = [MailFile { name: "bill.pdf", contentType: "pdf", data: "2 cups" }]
  sendMail(server, mail)
# `mimeType` of the module `web` finds the type for a name.
= Err("expected a contentType such as \"application/pdf\" for the file \"bill.pdf\", found \"pdf\"")
> server.user = "ada"
  sendMail(server, mail)
= Err("the mail server has a user but no password and no token")
> server.security = MailSecurity.Plain
  server.user = "ada"
  server.password = "secret"
  sendMail(server, mail)
= Err("a login without TLS shows the password to everybody on the way, use StartTls or Tls, or allow it with plainLogin")
> server.timeoutMillis = 0
  sendMail(server, mail)
= Err("expected timeoutMillis from 1 to 3600000, found 0")
> MailMessage { to: ["ada@example.org"], body: "Good day" }
# The fields are called `text` and `html`.
x E210  unknown field body of MailMessage, it has from, to, cc, bcc, replyTo, subject, text, html, files, headers, id
```

### mailUnclear
Find out from an error whether the mail may have been sent all the same.
Words: retry, duplicate, sent twice, error, connection lost

This happens when the connection breaks at the very end. After every other error the mail was not sent, and you can try again.

```duoryn
use mail

fn advice(reason: Text) -> Text { return if mailUnclear(reason) { "ask before you send it again" } else { "send it again" } }

fn main() uses connect, files, clock, random, console {
    let server = MailServer { host: "127.0.0.1", port: 1, timeoutMillis: 2000 }
    match sendMail(server, MailMessage { from: "hello@shop.example", to: ["ada@example.org"], subject: "Hello", text: "Good day" }) {
        Ok(receipt) { print(receipt.answer) }
        Err(reason) {
            print(reason)
            print(advice(reason))
        }
    }
}
```

```output
connection refused: 127.0.0.1:1
send it again
```

```edges
> mailUnclear("connection refused: 127.0.0.1:1")
# The mail was not sent.
= false
> mailUnclear("unclear whether the mail was sent: timed out: mail.shop.example:587")
# The mail can be there. Ask the reader before you send it again.
= true
> mailUnclear("")
= false
> mailUnclear("Unclear")
# It looks for the words of `sendMail`, so give it the whole error.
= false
```
