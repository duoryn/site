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
