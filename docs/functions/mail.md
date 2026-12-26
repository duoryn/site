---
title: E-mail
group: Web and network
summary: Send mails with text, HTML and files through your mail server.
module: mail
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
    print(server.host + " " + intText(server.port))
    print(server.user)
}
```

```output
mail.shop.example 465
ada@shop.example
```

Do not write a password into the program. Put the whole address into a variable of the environment, and read it with `environment("MAIL_URL")?`.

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
