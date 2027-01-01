# http
## Request
method: The method, such as `GET` or `POST`.
path: The path without the query, such as `/orders/17`.
body: Everything that the client has sent behind the headers.
## Response
status: The status code, such as 404.
contentType: What the body is, such as `application/json`.
body: A text or any other bytes.
## Message
socket: The number of the connection. `sendSocket(message.socket, answer)` answers it.
tag: The tag that this connection got in `openSocket`.
text: Whether the client has sent text and not binary data.
data: The content. `data.asText()` gives it as text.

## ServerState
workers: Processes for requests, with those that stand in for waiting ones.
busy: Processes with a request, also one that waits.
waiting: Requests that wait or compute for long, as `waitingRequests()` gives them.
held: Requests that wait in their connections because of `holdRequests`, as `heldRequests()` gives them.
mostProcesses: The most processes that there can be, with those of `runEvery`.
connections: Open connections, to clients and to other servers.
connectionPlaces: How many there can be, see `connectionLimit`.
webSockets: WebSockets that `openSocket` has accepted.
joined: Visitors that `passOn` or `joinConnection` has joined with another server. Each takes two connections.
socketPlaces: The most connections of `webSockets` and `joined`. The rest stays for requests.
died: Workers that have died.
answered: How often the server itself has answered with 400, 408, 413, 431, 500, 503 and 504.
cutSlow: Clients that lost their connection because they took nothing in time, see `slowLimit`.
cutMemory: The same because too much waited for slow clients, see `bufferLimit`.
cutSilent: WebSocket clients that did not answer a ping.
handshakes: TLS handshakes that were finished.
handshakesFailed: TLS handshakes that failed.

# web
## Cookie
name: The name of the cookie.
value: What it holds.
seconds: How long it lasts. 0 keeps it until the browser closes, and a negative number deletes it.
path: The part of the site that gets it.
domain: Extends the cookie to all names below this domain.
sameSite: `Strict`, `Lax` or `None`: whether it comes along when another site links here.
secure: Sends it over an encrypted connection only.
httpOnly: Hides it from scripts in the page.
## FormPart
name: The name of the field in the form.
fileName: The name of the uploaded file, or `None` for an ordinary field. Never use it as a path.
contentType: What the browser says about the content.
data: The content of the field or the file.

# client
## FetchRequest
method: The method, such as `POST`.
url: The full address, with `http://` or `https://`.
headers: Further lines such as `Accept: text/plain`.
body: What you send.
timeoutMillis: The time for everything up to the end of the answer.
maxBytes: The largest body of an answer. A larger one is an error.
gateway: A local proxy that adds the encryption, such as `unix:/run/egress.sock`.
roots: A PEM file with certificates to trust besides those of the system.
onlyPublic: Refuses every address of this machine and its network. Set it when a visitor chooses the URL.
onlyTls13: Sends nothing to a server that knows only TLS 1.2.
http2: Speaks HTTP/2 with a server that knows it. Requests of one `fetchAll` then share a connection.
## FetchResponse
status: The status code. Any status is a success here, also 404.
headers: All header lines as they came. `fetchedHeader(response, name)` finds one.
body: The content of the answer.
trailers: Header lines behind the body, which only HTTP/2 passes on here.
## OpenFetch
status: The status code, as soon as the answer has begun, and 0 before that.
headers: The header lines of the answer.
part: What came since the last `nextFetch`.
over: Whether the answer has ended.
trailers: The header lines behind the body.
own: errand

# certificates
## NewCertificate
chain: The certificate as the PEM text of a file.
key: Its private key as PEM text. Nobody but the service may read it.

# grpc
## GrpcService
url: Where the service is, such as `http://127.0.0.1:50051`.
headers: Lines for every call, such as `Authorization: Bearer ...`.
timeoutMillis: The time for a whole call, and with a stream for each step.
maxBytes: The largest message.
roots: A PEM file with the authorities to trust, or empty for those of the system.
## GrpcCall
message: The last message that `grpcNext` has found, or `None`.
over: Whether there are no more messages.
own: rest, service, open

# protobuf
## ProtoField
number: The number of the field in the .proto file.
kind: 0 for a number, 1 for 64 bits, 2 for data and 5 for 32 bits.
value: The content of every kind but data.
data: The content of a text, bytes or a message inside.

# hpack
own: HpackField, HpackTable, HpackHead

# http2line
own: Http2Call, Http2Line

# proxy
## PassTo
server: Where the request goes, such as `127.0.0.1:3000` or `unix:/run/app.sock`.
headers: Lines that you add. Each replaces what the visitor has sent under this name.
timeoutMillis: The time within which the answer has to begin.
forwarded: Whether the other server hears about the address of the visitor.

# websocket
## SocketRequest
url: The address, with `ws://` or `wss://`.
headers: Further lines for the first request.
protocols: Protocols to offer. The server picks one at most.
timeoutMillis: The time for opening the connection, and later for each message that you send.
maxBytes: The largest message that you accept.
roots: A PEM file with certificates to trust besides those of the system.
## SocketEvent
Quiet: No complete message came within the time.
Message: A text message.
Binary: A message of bytes.
Closed: The server has closed the connection, with its code and reason.
## ClientSocket
protocol: The protocol that the server has picked, or an empty text.
event: What the last `nextMessage` has found.
heardAt: When the server last sent anything, on the clock of `monotonicNanos()`.
own: id, place, timeoutMillis, maxBytes, turn, raw, at, kind, whole, pong, closing

# udp
## Packet
sender: The address it came from. `packetPlace(packet.sender)` shows it, and `sendPacket` answers it.
data: What was in it.

# mail
## MailSecurity
Tls: Encrypted from the first byte, usually on port 465.
StartTls: Encrypted after a short greeting, usually on port 587. It never goes on without encryption.
Plain: Without encryption.
## MailServer
host: The name of the mail server.
port: Its port.
security: How the connection is protected.
user: The name for the login. Without one there is no login.
password: The password for it.
token: A token of OAuth 2 in place of the password.
plainLogin: Allows a login over a connection without encryption.
roots: A PEM file with certificates to trust besides those of the system.
name: How this computer calls itself.
timeoutMillis: The time for one whole call of `sendMail`.
## MailFile
name: The name that the reader sees.
contentType: What the file is. `mimeType(name)` of the library `web` finds it.
data: The content.
## MailMessage
from: The sender, as `ada@example.org` or `Ada <ada@example.org>`.
to: The receivers.
cc: Receivers of a copy that everybody sees.
bcc: Receivers of a copy that nobody sees.
replyTo: Where answers go.
subject: The subject.
text: The content as plain text.
html: The content as HTML. With both, the program of the reader chooses.
files: Files that come along.
headers: Further lines, each as `Name: value`.
id: An identifier of your own. With the same one, many servers drop a second copy.
## MailReceipt
id: The identifier of the mail.
answer: What the server has said.
rejected: Addresses that the server has refused.
## MailRejection
address: The refused address.
answer: The reason of the server.

# tls
own: TlsExtension, TlsTask, TlsKeys, TlsCertificate

# postgres
## Postgres
host: The name of the server, or the folder of its local socket.
port: Its port.
user: The name for the login.
password: The password for it.
database: The database to use.
connections: The most connections of all workers together.
timeoutMillis: The time for one whole call.
sslmode: `disable`, `verify-ca` or `verify-full`.
roots: A PEM file with the authorities to trust, or empty for those of the system.
channelBinding: Ties the login to the certificate: `prefer`, `require` or `disable`.
prepare: Whether the server remembers statements, which makes repeated ones faster.
## Rows
columns: The names of the columns.
rows: The values as text, with `None` for `NULL`.
affected: How many rows the statement has selected or changed.
open: Whether a transaction is in progress.
types: The number that PostgreSQL gives to the type of each column.
## PgStatement
sql: The statement, with `$1` for the first value.
values: The values, with `None` for `NULL`.

# mysql
## MySql
host: The name of the server, or the path of its local socket.
port: Its port.
user: The name for the login.
password: The password for it.
database: The database to use.
connections: The most connections of all workers together.
timeoutMillis: The time for one whole call.
security: `auto`, `verify-full`, `verify-ca` or `disable`. `auto` encrypts to every host but this machine.
roots: A PEM file with the authorities to trust, or empty for those of the system.
maxRows: The most rows of one answer.
maxBytes: The most bytes of one answer, where each value counts 16 more.
## MySqlRows
columns: The names of the columns.
rows: The values as text, with `None` for `NULL`.
affected: How many rows the statement has selected, added, deleted or found for an update.
lastId: The first number that `AUTO_INCREMENT` has given, or 0.
open: Whether a transaction is in progress.

# redis
## Redis
host: The name of the server.
port: Its port.
user: The name for the login, where the server has users.
password: The password for it.
database: The number of the database.
connections: The most connections of all workers together.
timeoutMillis: The time for one whole call.
maxBytes: The most bytes of all answers of one call.
secure: Encrypts the connection.
roots: A PEM file with the authorities to trust, or empty for those of the system.
protocol: 2 suits every server, and 3 asks for the newer RESP3.
## RedisAnswer
Nothing: There is no value.
Number: A whole number.
Data: A text or other bytes, also a status such as `OK`.
Items: A list, a set or a map.
Refused: An error of the server with its text.
## RedisMessage
channel: The channel it came on.
data: What was sent.

# kafka
## Kafka
servers: One or more servers, such as `one:9092,two:9092`. The others are found from there.
user: The name for the login, or empty when the servers want none.
password: The password for it.
login: `SCRAM-SHA-512`, `SCRAM-SHA-256` or `PLAIN`. PLAIN sends the password itself, so use it with `secure` only.
secure: Encrypts the connection with TLS.
roots: A PEM file with the authorities to trust, or empty for those of the system.
timeoutMillis: The time for each step.
maxBytes: The most that one server sends at once, and that a batch has unpacked.
connections: The most connections of all workers together to each server.
gzip: Packs the records that you send.
batchBytes: The largest batch that goes out in one piece.
fromStart: Whether a new group begins with the oldest records or with what comes from now on.
atOnce: The most records that one `kafkaNext` gives.
awayMillis: After this time in silence a reader loses its share to the others of its group.
## KafkaRecord
topic: The topic of the record.
value: The content.
key: Records with the same key stay in their order.
headers: Names with values beside the content.
partition: The part of the topic. -1 lets the key or chance choose one.
offset: The number of the record in its partition.
at: The time in milliseconds since 1970, or 0 for now.
deleted: Stands for a record without a value, which removes the older ones of its key in a compacted topic.
## KafkaHeader
name: The name.
value: The value, any bytes.
## KafkaReader
records: What the last `kafkaNext` has found.
own: server, group, topics, home, turn, member, generation, joins, beatAt, hosts, links, parts, others, sizes, seenAt, stale, held, from, spin, trouble, troubleAt, pauseTo, fault

# mqtt
## MqttServer
url: The address, such as `mqtt://user:password@host:1883`, or `mqtts://` with TLS.
name: The name of this program at the server, which no other one may use. Without it the name is random.
keepsSeconds: How long the server keeps topics and messages for this name while it is away.
alive: After how many quiet seconds both sides look whether the other one is still there.
timeoutMillis: The time for each step.
maxBytes: The largest message.
farewell: What the server publishes when this program goes without `mqttClose`.
roots: A PEM file with the authorities to trust, or empty for those of the system.
version: 5, or 4 for MQTT 3.1.1.
connections: The most connections that `mqttPublish` of all workers together keeps open.
inFlight: How many messages of quality 1 or 2 are on their way at once. 0 leaves it to the server.
## MqttMessage
topic: The topic of the message.
data: The content.
quality: 0 may get lost, 1 arrives at least once, and 2 exactly once while the connection stands.
retained: The server keeps this message for those who come later.
again: It may have come before.
answerTo: The topic for an answer, only with version 5.
about: What the answer belongs to, only with version 5.
## MqttClient
id: The number of the connection.
message: What the last `mqttNext` has found, or `None`.
known: Whether the server still had the topics and messages of this name.
own: place, version, timeoutMillis, maxBytes, alive, turn, out, sent, confirms, lost, fault, raw, spokeAt, askedAt, waiting, from, held, owed, owedQuality, open, flight, next, asked, answer, most, largest, quality, retains

# s3
## S3Bucket
endpoint: The address of the store, such as `https://s3.eu-central-1.amazonaws.com`.
region: Its region.
name: The name of the bucket.
keyId: The public part of your key.
secret: The secret part. It never leaves this computer.
sessionToken: Belongs to keys that hold only for a while.
hostStyle: Puts the name of the bucket in front of the host, which some stores want.
timeoutMillis: The time for one whole request.
maxBytes: The largest object that you read into memory.
roots: A PEM file with an authority to trust, or empty for those of the system.
## S3Object
data: The content. After `s3Head` it is empty.
size: The size of the whole object, also when you read a part.
contentType: What the object is.
etag: The mark of this version.
modified: When it was stored, in milliseconds since 1970.
headers: All header lines of the answer.
## S3Entry
key: The name of the object.
size: Its size in bytes.
etag: The mark of this version.
modified: When it was stored, in milliseconds since 1970.
## S3Page
objects: Up to 1,000 objects in the order of their keys.
next: Give it to `s3List` for more. It is empty at the end.

# jobs
## JobQueue
store: The store file.
name: The name of the queue.
attempts: How often a job is tried.
delay: The pause after the first failure in milliseconds. It doubles each time.
maxDelay: The longest pause.
timeout: How long one attempt may take in milliseconds.
maxBytes: The largest payload of a job in bytes, 1 MiB without it.
own: JobEntry

# pgjobs
## JobQueue
db: The database.
name: The name of the queue.
table: The table that holds the jobs.
attempts: How often a job is tried.
delay: The pause after the first failure in milliseconds. It doubles each time.
maxDelay: The longest pause.
timeout: How long one attempt may take in milliseconds.
maxBytes: The largest payload of a job in bytes, 1 MiB without it.

# jobrules
## Job
payload: The work as text, often from `toJson`.
key: Only one waiting or running job of the queue has this key.
runAt: Not before this time, in milliseconds since 1970.
requestId: The request that has caused it, for your logs.
id: The identifier. The queue gives one.
name: The name of its queue. The queue fills it in.
attempt: Which attempt this is.
createdAt: When it was added.
heldUntil: Until when the process that works on it may take.
heldTicks: The same on a clock that nobody can set.
failedAt: When it failed for good, or 0.
error: The reason of the last failure.
## JobCounts
waiting: Jobs that wait.
due: Those of them that could run now.
running: Jobs that somebody works on.
failed: Jobs that have failed for good.
oldest: The time of the first that could run, or 0.

# cron
own: Cron

# process
## Command
program: The name or the path of the program.
arguments: Its arguments. No shell reads them, so nothing in them is special.
input: What it can read from its standard input.
folder: The folder it runs in, or empty for the current one.
variables: Further environment variables, each as `NAME=value`.
onlyVariables: Gives the program only these variables and none of yours.
timeoutMillis: The time after which it is stopped.
maxBytes: The most bytes of each of its two outputs.
outlives: For `startCommand` and `startTalk`: the program goes on when yours ends.
## CommandResult
status: The exit status, or 128 plus the number of the signal that ended it.
output: What it has written to its standard output.
errors: What it has written to its standard error.
## Talk
program: The number of the program, for `statusOf` and `stopCommand`.
connection: The connection to its input and its output.
## Room
reads: Files and folders that can be read, with all that is in them.
programs: The same, and programs in them can be started.
writes: The same, and they can be changed.
listens: TCP ports on which programs can listen.
connects: TCP ports to which they can connect.
anyConnection: Lets them connect to every port.
memory: The most that each process can have for its data, in bytes, or 0.
keepsRights: Refuses every change to the rights, owner, times and attributes of a file by its path.

# json
## Json
Null: `null`.
Bool: `true` or `false`.
Int: A whole number.
Float: Any other number.
Text: A text.
List: A list of values.
Map: Names with their values, in their order.

# compress
## Compression
data: The bytes to send next.
own: encoding, checksum, size

# pattern
## PatternMatch
start: Where the match begins, as a position of bytes.
end: The position behind it.
groups: The matched text, and then that of each pair of parentheses.
places: Where each group starts and ends, two numbers for each, and -1 for one that took no part.
own: Pattern

# decimal
## Rounding
HalfEven: To the nearest one, a half to the even digit. 2.5 gives 2 and 3.5 gives 4.
HalfUp: To the nearest one, a half away from zero. 2.5 gives 3.
HalfDown: To the nearest one, a half towards zero.
Up: Away from zero.
Down: Towards zero, which cuts the digits off.
Ceiling: To the larger number.
Floor: To the smaller number.
own: Decimal

# time
## Moment
year: The year.
month: 1 to 12.
day: 1 to 31.
hour: 0 to 23.
minute: 0 to 59.
second: 0 to 59.
milli: 0 to 999.
## Zone
name: The name, such as `Europe/Berlin`.
own: changes, offsets, usual, other, begin, end

# crypto
## TokenRules
issuer: Who has to have made the token.
audience: Whom it has to be made for, which is your service.
skew: How many seconds the clocks may differ.
anyAudience: Accepts tokens that name no audience.
## PrivateKey
algorithm: What signed tokens call it: `RS256`, `ES256` or `EdDSA`.
own: secret, modulus, exponent

# quantum
## WrappedSecret
sent: What goes to the owner of the key.
shared: The secret that both sides then have.

# ui
## Theme
dark: Whether the design is dark. The frame of the window follows it.
fromRight: Turns the whole window for Arabic, Hebrew or Persian: rows, menus and fields begin on the right, and the arrow keys change places.
colors: All colors.
sizes: All sizes, such as those of texts, buttons and round corners.
shadows: The shadows, for each kind of thing a list.
motion: How long movements take, or that there are none.
notices: Where notices stand and how long they stay.
terms: Other words for those that the library writes itself, such as `Copy` or `January`.
## Tone
strong: The color of a button.
hover: The same under the pointer.
press: The same while it is pressed.
on: The color of texts on these three.
fill: A light ground, as in a badge.
text: The color of texts on `fill`.
## Colors
back: The ground of the window.
panel: The ground of cards, fields and menu bars.
float: The ground of menus, popups and notices.
text: Usual texts.
soft: Texts that matter less.
line: Borders of cards and buttons, and dividers.
lineStrong: Borders of fields and of boxes to tick.
hover: What lies under the pointer.
press: What is pressed.
accent: The main color, for buttons with `main` and for what is switched on.
good: For what went well.
warn: For a warning.
danger: For what deletes and for errors.
info: For a fact that is neither good nor bad.
picked: The marked entry of a menu or a list.
onPicked: Texts on `picked`.
chosen: The chosen rows of a table or a tree.
focus: The ring around the control that has the keys.
select: The ground of selected text.
veil: What lies over the window behind a dialog.
tip: The ground of the words from `hint`.
onTip: The texts on it.
track: The way of a switch, a slider or a progress bar.
knob: The knob on it.
offPart: How much stays of the color of a control that is switched off, from 0.0 to 1.0.
## Sizes
text: The size of usual texts.
small: The size of small texts, as in a badge.
heading: The size of `heading`.
line: From one line to the next, as a multiple of the size of the text.
codeLine: The same for a field with `code: true`.
control: The height of buttons and fields.
item: The height of the rows of menus, lists and trees.
icon: The size of the picture in a button.
iconLine: How thick the lines of such pictures are.
tick: The size of a box to tick and of the knob of a slider.
gap: The room between two things in a row or column.
controlPad: The room at the left and right of the text in a button.
fieldPad: The same in a field.
panelPad: The room around the contents of a card or dialog.
floatPad: The room around the contents of a popup.
menuPad: The room around the entries of a menu.
radius: The round corners of buttons and fields.
radiusSmall: Those of the rows of menus and lists.
radiusTick: Those of a box to tick.
radiusPanel: Those of cards and dialogs.
radiusFloat: Those of menus and popups.
border: How thick borders and dividers are.
focusLine: How thick the ring around the control with the keys is.
focusGap: The room between this ring and the control.
bar: The width of the bar of a list, and the height of `progress`.
wheel: How far a list moves with one step of the wheel.
slip: How far a finger may move and still counts as a click.
notice: The greatest width of a notice.
## Shade
x: How far the shadow lies to the right.
y: How far it lies below.
blur: How soft its edge is. 0.0 gives a sharp edge, as for a ring.
spread: How much larger than the box it is on each side.
color: Its color, best one that lets something through, as from `faded`.
inside: Lets it fall into the box instead of around it.
## Shadows
control: Of buttons.
field: Of fields for texts, numbers and days, and of `dropDown`.
panel: Of cards.
float: Of menus, popups and notices.
dialog: Of dialogs.
tip: Of the words from `hint`.
knob: Of the knob of a switch or a slider, and of the chosen word in `choice`.
## Motion
on: `false` switches all movements off.
always: Moves also for somebody who has asked the system for less motion.
state: Milliseconds for a change of a control, such as under the pointer. `eased` takes this time.
open: Milliseconds for what opens or closes.
rise: How many points something rises while it opens.
slow: How much an opening slows down at its end. 1 is the same speed all the way.
curve: Four numbers instead of `slow`, as `curved` takes them.
menuDelay: Milliseconds until a menu inside of a menu opens under the pointer.
tipDelay: Milliseconds until the words from `hint` appear.
tipStay: Milliseconds until they go.
longPress: Milliseconds until a finger that stays is a long press.
blink: Milliseconds between two changes of the blinking cursor.
## Corner
TopStart: At the top, on the side where lines begin. That is the left one, or the right one with `fromRight`.
Top: In the middle of the upper edge.
TopEnd: At the top, on the other side.
BottomStart: At the bottom, on the side where lines begin.
Bottom: In the middle of the lower edge.
BottomEnd: At the bottom, on the other side.
## Notices
corner: Where they stand.
most: How many can be seen at once.
time: Milliseconds until one goes, when it has no time of its own.
## Stand
Usual: Boxes are as high as the row, and everything else stands in the middle.
Top: Everything stands at the upper edge.
Middle: Everything stands in the middle.
Bottom: Everything stands at the lower edge.
Baseline: The first lines of all texts stand on one line, whatever their size.
## Track
width: A fixed width in points.
grow: The share of the room that is left. Without both the column is as wide as its contents.
least: It never gets smaller than this.
## Look
width: The width. 0.0 takes what the contents need, or what the box around it gives.
height: The height, in the same way.
leastWidth: It never gets narrower than this.
mostWidth: It never gets wider than this. 0.0 is no limit.
leastHeight: It never gets lower than this.
mostHeight: It never gets higher than this. A `scroll` is then only as high as its contents, up to this limit.
grow: The share of the room that is left in the row or column around it.
pad: The room around the contents on all sides.
padY: Another one above and below. Below 0.0 it is that of `pad`, as for the next four.
padLeft: Another one only on the left.
padRight: Another one only on the right.
padTop: Another one only above.
padBottom: Another one only below.
gap: The room between the contents. Below 0.0 it is that of the theme.
align: Where contents stand from left to right when they do not fill the room.
stand: Where the contents of a row stand from top to bottom.
wraps: A row that is too long goes on below.
color: The ground. 0 is none.
until: A second color at the lower edge, to which the ground changes.
paints: Layers of colors that change, each over the one before.
radius: How round the corners are.
corners: A radius for each corner: upper left, upper right, lower right, lower left.
line: How thick the border is. In a `card`, `dialog` or `popup` 0.0 is that of the theme, and below 0.0 there is none.
lineColor: The color of the border.
shadows: Its shadows, such as `theme().shadows.panel`.
solid: How much the box and everything in it cover what lies below, from 0.0 to 1.0.
ring: Shows the ring of the theme when a control of your own has the keys.
## Unseen
width: The width in points.
height: The height in points.
scale: How many pixels one point has.
fonts: The fonts, as for `useFonts`. Without them it takes those of the system.
time: The time at the start in milliseconds, as `uiMillis` gives it.
moves: Lets movements take their time. Without it they are over at once.
## Act
Click: Clicks the control with this name.
RightClick: Clicks it with the right button.
Over: Moves the pointer there.
Drag: Presses there, moves so many points to the right and down, and lets go.
Type: Writes these letters. `\n` is the key Enter.
Press: Presses a key such as `Tab` or `Control+s` and lets it go.
Hold: Presses a key and keeps it down.
LetGo: Lets it go.
Wheel: Turns the wheel so many steps down there, or up below zero.
Clipboard: Puts this text into the clipboard.
Files: Drops files with these paths on the control with this name. An empty name stands for the whole window.
Wait: Lets so many milliseconds go by.
Happen: Any other event, with places in pixels.
## Type
size: The size of the letters. 0.0 is that of the theme.
bold: Bold letters.
code: Letters of equal width.
font: The number of another font from `useFonts`, such as 3 for the fourth one.
weight: How thick the letters are, such as 500. Without a font for it, it is the usual or the bold one.
spacing: More room between the letters as a part of the size, such as 0.05, or less below 0.0.
even: All digits have the same width, for a number that counts or stands below others.
line: From one line to the next as a multiple of the size. 0.0 is that of the theme.
color: The color. 0 is that of the theme.
wrap: Goes on in the next line instead of ending with three dots.
lines: The same for at most so many lines. The last one ends with the dots.
width: A fixed width.
grow: The share of the room that is left.
align: Where the text stands in its room.
## Push
main: Stands out as what most people want next. In a dialog Enter presses it.
danger: Has the color for what deletes.
quiet: Has no border and no ground.
off: Cannot be used now.
busy: Work is not done yet. It does nothing, but the keys stay at it.
on: Looks pressed, for a mode that is switched on.
icon: A picture in front of the text, as an SVG path of 24 by 24 points.
width: A fixed width.
grow: The share of the room that is left.
## Ink
from: The byte of the text where the color begins.
to: The byte where it ends.
color: The color.
bold: Bold letters.
## Entry
hint: Stands there while the field is empty.
secret: Shows dots instead of letters.
lines: The height in lines. With more than 1 Enter begins a new line.
most: The field gets higher with its text, up to so many lines, and scrolls after that.
width: A fixed width.
grow: The share of the room that is left.
wrap: Long lines go on below. Otherwise they go on to the right.
code: For the text of a program: letters of equal width, and the Tab key moves lines in. Control+Tab leaves the field.
numbers: Shows the number of each line.
wrong: Gives the border the color of an error.
fixed: Can be selected and copied, but not changed.
off: Cannot be used now.
bare: Only the text, without a border, a ground and room around it.
size: The size of the text. 0.0 is that of the theme.
color: The color of the text. 0 is that of the theme.
align: Where the text stands in a field of one line, such as `Align.Right` for amounts.
even: All digits have the same width.
indent: How many blanks one step of the Tab key has with `code`.
colors: A function that gives colors for a part of the text. It gets the whole text, the first byte of the part and its end.
## Item
key: The keys that do the same at any time, such as `Control+s` or `F5`.
icon: A picture in front, as an SVG path of 24 by 24 points.
on: Has a tick in front.
dot: Has a dot instead of the tick, for one of several.
danger: Has the color for what deletes.
off: Cannot be chosen now.
stays: The menu stays open after a click.
## Side
Below: Below the control.
Above: Above it.
Start: Beside it, on the side where lines begin. That is the left one, or the right one with `fromRight`.
End: Beside it, on the other side.
## Place
side: The side of the control. Without room there it is the other one.
align: At which edge of the control it stands.
distance: How many points lie between the two.
## Says
role: The kind, such as `button`, `field` or `heading`.
name: The name as the user reads it.
value: What it holds, such as the text of a field. A field with `secret` tells nothing.
on: Ticked, switched on or chosen.
partly: This holds only for some of its parts.
off: Cannot be used now.
fixed: Can be read but not changed.
wrong: Its value cannot be right.
busy: Its work is not done yet.
opens: Something belongs to it that can be opened, such as a menu.
open: That is open now.
at: Its place among others, such as 3 for the third. 0 is none.
of: How many others there are.
level: How deep a heading or a branch lies, from 1 on.
least: For a number that can be changed: the smallest one. This and the next two are 0.0 for everything else.
most: The largest one.
step: How far the keys Up and Down go.
about: More words about it. Without them it is the text of `hint`.
focused: The keys go to it. Only `described` tells this and the next four.
ring: It shows that it has the keys.
hot: The pointer is on it.
held: It looks pressed.
frame: Its place and size in points.
## Touch
clicked: Pressed and let go on it, or Enter or the space bar.
clicks: How many quick clicks it were, 2 for a double click.
right: Pressed with the right button, or with a long press of a finger.
hot: The pointer is on it.
held: It was pressed here, and the button is still down.
down: It should look pressed.
focused: The keys go to it.
key: The key that was just pressed, with an empty name for none.
byKeys: The keys go to it and the user works with keys, so show a ring.
x: Where the pointer is, from the left edge.
y: Where it is, from the upper edge.
heldX: Where it was when it was pressed, from the left edge.
heldY: The same from the upper edge.
goneX: How far it has moved to the right since then.
goneY: How far it has moved down since then.
width: The width in the last picture.
height: The height in the last picture.
## Drop
hint: Stands there while nothing is chosen.
width: A fixed width.
grow: The share of the room that is left.
off: Cannot be used now.
most: How many entries can be seen at once.
searchFrom: From so many entries on there is a field to search.
## Notice
color: The color of its edge, such as `theme().colors.good.strong`.
millis: Milliseconds until it goes. 0 is the time of the theme.
action: The text of a button in it, such as `Undo`.
sign: A path of 24 x 24 points before the text, so that good and bad differ by more than their color.
name: Its name for `noticeUsed` and `closeNotice`. Without one it is the text of the action.
## BarIcon
picture: The picture, from `readPng` or `imageOf`. A square fits best.
hint: What the pointer shows there.
choices: The entries of its menu. An empty text is a line between two parts.
## Outside
name: Its name for `outsideUsed`. A later one with the same name takes the place of this one.
text: More words below the title.
buttons: The texts of its buttons. Windows shows none.
urgent: It stays until the user has seen it, also when nobody wants to be disturbed.

# uiparts
## Tabs
at: The number of the tab that is shown.
closes: Gives each tab a cross.
closed: The tab that the user has just closed, or -1.
## Bar
least: The smallest size that the user can pull to.
most: The largest one.
lies: The bar lies between two parts that stand below each other.
behind: The size is that of the part after the bar.
## Range
from: The smallest number.
to: The largest number.
step: How far one key or one click goes.
width: A fixed width.
grow: The share of the room that is left.
align: Where the number stands in a `numberField`.
off: Cannot be used now.
## Days
from: The first day that is allowed, such as `2027-01-31`, or empty.
to: The last one, or empty.
monday: The week begins on Monday. Otherwise on Sunday.
width: A fixed width.
hint: Stands there while the field is empty.
off: Cannot be used now.

# uitable
## Column
title: The text at the top.
width: The width in points, which the user can change.
grow: The share of the room that is left.
align: Where the contents of its cells stand.
sorts: A click on the title asks for this order.
least: The user cannot make it narrower than this.
## Table
own: from, held
columns: Its columns from left to right.
sort: The number of the column by which it is sorted, or -1.
down: The largest comes first.
sorted: The user has just asked for another order. Give it with `inOrder`.
order: The numbers of the items in the order of the rows. Empty stands for 0, 1, 2 and so on.
picked: The chosen items. `pickedItems` gives them as a list.
at: The item that was chosen last, or -1.
opened: The item that the user has just opened with a double click or Enter, or -1.
single: Only one row can be chosen at a time.
tall: The height of a row. 0.0 is that of the theme.

# uifiles
## Wish
Open: A file that is there.
Save: A place for a file. The dialog asks before it gives one that is there already.
Folder: A folder.
## Ask
wish: What the user chooses.
title: The heading of the dialog. Without it, it fits the wish.
folder: Where it begins. Without it, it is the folder of the last time or that of the user.
name: The name that stands there first with `Wish.Save`.
endings: Shows only files with one of these endings, such as `.png`. Empty shows all.
many: Several files at once, for `chosenFiles`.

# window
## WindowOptions
title: What stands in the frame of the window.
width: The width of the inside in points.
height: The height of the inside in points.
leastWidth: The user cannot make it narrower than this.
leastHeight: The user cannot make it lower than this.
display: Another display than that of the user, such as `:1`. Only on Linux.
scale: Pixels for each point. 0 takes what the user has chosen for the screen.
fingers: Gives each finger on a touch screen as `Event.Finger`. Without it the first one works like a mouse. Only on Linux.
like: The place, the size and the form of the last time, as `windowMemory` gives them. When this place is not on the screen any more, the desktop chooses one.
## Window
width: The width at the start in pixels. Later ones come as `Event.Resize`.
height: The height at the start in pixels.
scale: Pixels for each point.
screenWidth: The width of the whole screen in pixels.
screenHeight: The height of the whole screen in pixels.
own: id, number, root, theme, atoms
## Key
name: The character of the key without Shift, such as `a` or `7`, or a name such as `Enter`, `Left` or `F1`.
text: What the key writes, with Shift and accents. Empty when it writes nothing.
shift: Shift was down.
control: Control was down.
alt: Alt was down.
## Event
Press: A key goes down. One that the user holds comes again and again.
Release: A key goes up.
Move: The mouse pointer is at this place now.
Leave: The pointer leaves the window.
Down: A button of the mouse goes down: 1 is the left one, 2 the middle and 3 the right one. `clicks` is 2 for a double click.
Up: A button of the mouse goes up.
Finger: A finger on a touch screen, with a number of its own as long as it stays there. Only with `fingers: true`.
Wheel: The wheel turns. `down` and `right` count its steps, below zero for up and left.
Resize: The inside of the window has this size in pixels now.
Expose: This part of the window has lost its picture, show it again.
Focus: The window has the keys now, or with `false` no longer.
Paste: The text that `askClipboard` has asked for.
Compose: What an input method writes, as for Chinese, Japanese and Korean. With `done` it is finished. Before that it only shows what the text may become, and `at` is the place of the cursor in it. Only after `typeAt`.
Close: The user wants to close the window. It stays until you close it or the program ends.
Start: Somebody has started the program once more, with these arguments in this folder. Only after `firstStart`.
## FingerStep
Down: It touches the screen.
Move: It is at another place.
Up: It leaves the screen.
Gone: The system has taken it away for a gesture of its own. It is not a click.
## WindowForm
Usual: The size and the place that the user has given it.
Maximized: As large as the desktop allows, with its frame.
FullScreen: Over the whole screen, without a frame.
Minimized: Only an entry in the bar of the desktop.
Hidden: Nowhere, until the program shows it again.

# dbus
## Bus
id: The number of the connection, for `waitBeside` of the module `window`.
name: The name of this program on the bus, such as `:1.42`.
## BusCall
to: The name of the other program.
path: The thing in it, such as `/org/example/Notes`.
of: What this thing can do, a group of functions.
name: The function.
values: What the function wants, in its order.
## BusMessage
kind: Whether it is a call or a signal.
path: The thing that is called, or from which the signal comes.
of: The group to which the function or the signal belongs.
name: The function or the signal.
from: Who has sent it, as the name that the bus has given.
values: What it brings.
number: Its number. `answerBus` uses it.
answers: The number of the call that it answers. In `busNews` always 0.
waits: The other side waits for an answer.
## BusKind
Call: Somebody calls a function of this program.
Answer: The answer to a call. `askBus` takes it.
Failure: The answer that a call has failed. `askBus` takes it too.
Signal: Something has happened.
## BusValue
Number: A whole number. Its type is one of the letters `y`, `n`, `q`, `i`, `u`, `x` and `t`.
Real: A number with a point.
Truth: Yes or no.
Words: A text with the type `s`, a path with `o` or a type with `g`.
List: A list, with the type of its items. A table is a list of `Pair`.
Group: Several values of different types as one.
Pair: A name and its value in a table.
Any: A value that brings its type along.

# draw
## Area
x: Pixels from the left.
y: Pixels from the top.
width: The width in pixels.
height: The height in pixels.
## Frame
x: Points from the left.
y: Points from the top.
width: The width in points.
height: The height in points.
## Align
Left: At the left edge of its box.
Center: In the middle.
Right: At the right edge.
## Flow
ByText: After the first letter of the line, which is right for a whole paragraph.
ToRight: From left to right.
ToLeft: From right to left, as for Arabic and Hebrew.
## Paint
colors: The colors in their order.
at: Where each color stands, from 0.0 to 1.0. Without it all are equally far apart.
angle: The direction in degrees: 0 is up, 90 to the right and 180 down.
round: From one place outwards in all directions.
x: For `round`: where it begins, as a part of the width. 0.5 is the middle.
y: The same as a part of the height.
wide: For `round`: how far the last color is away, as a part of the width. 0 reaches the farthest corner.
high: The same as a part of the height.
## Shape
x: Points from the left.
y: Points from the top.
width: The width of the box in points.
height: The height of the box in points.
radius: How round all corners are, in points.
corners: A radius for each corner: upper left, upper right, lower right and lower left.
color: What fills the box or the path, from `rgb`. 0 fills nothing.
until: A second color for a simple gradient from `color` to this one.
across: The gradient goes from left to right and not from top to bottom.
paints: Gradients on top of the color, each over the one before.
line: The thickness of a line around the box, inside of it, or along the path.
lineColor: The color of that line.
shadow: How soft the shadow is and how far it reaches, in points.
shadowColor: The color of the shadow, a quarter of black without this.
drop: How far the shadow lies below the box.
side: How far the shadow lies to the right of the box.
spread: How much larger than the box the shadow is.
inside: The shadow falls into the box.
image: A picture that fills the box. What does not fit is cut off on both sides.
shapes: Several shapes as one. Their places count from the corner of the whole picture.
solid: How much the `image` or the `shapes` cover what lies below, from 0.0 to 1.0.
path: A form as SVG files write it, such as `M4 12 L10 18 L20 6`. It counts from `x` and `y`.
zoom: How many times as large the path is.
text: One line of text, in the middle of the height.
size: The size of the text in points.
ink: The color of the text, black without this.
align: Where the text stands in its box.
flow: Which way the text runs.
font: Which font of the painter to take, counted from 0.
within: Draws only what lies in this frame.
## Painter
width: The width of the picture in pixels.
height: The height of the picture in pixels.
scale: Pixels for each point.
fonts: The fonts for texts. The first one is the usual one.
spare: Fonts for characters that the others do not have.
back: The color where no shape is, white without this. 0 leaves the picture clear there.
pixels: The picture after `paint`: blue, green, red and how solid, one byte each.
changed: The parts that the last `paint` has drawn.
keeps: How many bytes of drawn letters and paths it keeps for the next time.
own: shown, masks, glyphs, emoji, kept
## Image
width: The width in pixels.
height: The height in pixels.
own: levels
## Mask
x: Where it starts, in pixels from the left. It can be below zero.
y: Where it starts, in pixels from the top.
width: The width in pixels.
height: The height in pixels.
cover: One byte for each pixel, from 0 for outside to 255 for inside.
## Letter
glyph: The number of its picture in the font. 0 when no font has it, and in the last one.
font: The number of its font. Those of `spare` count on behind `fonts`. -1 marks the end of the line.
x: Where it stands, in points from the left.
at: The byte of the text where it begins.
y: How far it stands below the line, for marks under a letter.
## TextLine
letters: The same as from `lineLetters`.
cells: Every letter as readers count them, in the order of the text.
width: How long the line is in points.
back: The line begins on the right.
## Cell
at: The byte of the text where it begins.
end: The byte behind it.
left: Its left edge in points.
right: Its right edge in points.
back: It runs from right to left.
## Stretch
left: Where it begins, in points from the left of the line.
right: Where it ends.

# font
## Font
units: How many units of the font are as long as the size of the text.
above: How far letters reach above the line on which they stand, in units.
below: How far they reach below it.
small: The height of an x.
capital: The height of an H.
glyphs: How many pictures of letters it has.
own: data, places, shape, widths, letters, pairs, oldPairs, thickness, changes, usual, near, gsub, gpos, kinds, markKinds, markSets, plans, even, strike, pictures, pixels, layers, colors
## Glyph
glyph: The number of the picture in the font.
at: The first byte of the letters for which it stands.
width: How far the next one stands behind it, in units of the font.
x: How far it moves to the right.
y: How far it moves up.
## Picture
data: The picture as a PNG file. Empty when the font has none for this glyph.
size: How many of its pixels are as large as the text.
left: How far its left edge stands from the place of the letter, in its pixels.
top: How far its upper edge stands above the line.
## Layer
glyph: The number of its outline in the font.
color: Its color. 0 stands for the color of the text.
