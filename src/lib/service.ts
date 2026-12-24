// A small web service in seven steps. The unit tests check and test each program,
// and every part shown on the page is a piece of one of them.
const records = `record Item { name: Text, cents: Int, count: Int = 1 }
record Order { customer: Text, items: List<Item> }`

const reading = `fn total(order: Order) -> Int { return order.items.sum(item => item.cents * item.count) }

fn readOrder(body: Bytes) -> Result<Order> {
    let text = tryText(body)?
    let order = fromJson<Order>(text)?
    if order.items.len == 0 { return Err("an order needs an item") }
    return Ok(order)
}`

const start = `fn main() uses net, args {
    listen(parseInt(arg(0))?)?
    serveHttp(handle, 4)
}`

const first = `use http

fn handle(req: Request) -> Response {
    if req.path == "/health" { return jsonResponse(200, toJson("ok")) }
    return jsonResponse(404, toJson("not found"))
}

${start}`

const answering = `fn handle(req: Request) -> Response {
    if req.path == "/health" { return jsonResponse(200, toJson("ok")) }
    if req.method == "POST" && req.path == "/orders" {
        match readOrder(req.body) {
            Ok(order) { return jsonResponse(200, toJson(total(order))) }
            Err(reason) { return jsonResponse(400, toJson(reason)) }
        }
    }
    return jsonResponse(404, toJson("not found"))
}`

const checks = `test "the total counts every item" {
    let order = """{"customer": "Ada", "items": [{"name": "tea", "cents": 250, "count": 2}]}"""
    let answer = handle(Request { method: "POST", path: "/orders", body: order.asBytes() })
    assert(answer.status == 200)
    assert(answer.body == "500")
}

test "an order needs an item" {
    let order = """{"customer": "Ada", "items": []}"""
    assert(readOrder(order.asBytes()) == Err("an order needs an item"))
}`

const storing = `record Saved { id: Text, total: Int }

fn create(store: Text, body: Bytes) -> Result<Saved> uses database, random, clock {
    let order = readOrder(body)?
    let id = timeUuid()
    dbPut(store, "order/" + id, toJson(order))?
    return Ok(Saved { id: id, total: total(order) })
}

fn show(store: Text, id: Text) -> Response uses database {
    match dbGet(store, "order/" + id) {
        Ok(found) { return jsonResponse(if found.isSome() { 200 } else { 404 }, found.getOr("null")) }
        Err(reason) { return jsonResponse(500, toJson(reason)) }
    }
}`

const routes = `fn handle(req: Request) -> Response uses database, random, clock {
    if req.path == "/health" { return jsonResponse(200, toJson("ok")) }
    if req.method == "GET" && req.path.startsWith("/orders/") {
        return show("orders.db", req.path.slice(8, req.path.len))
    }
    if req.method == "POST" && req.path == "/orders" {
        match create("orders.db", req.body) {
            Ok(saved) { return jsonResponse(201, toJson(saved)) }
            Err(reason) { return jsonResponse(400, toJson(reason)) }
        }
    }
    return jsonResponse(404, toJson("not found"))
}`

const again = `test "an order can be read again" uses files, database, random, clock {
    let store = testFolder() + "/orders.db"
    let order = """{"customer": "Ada", "items": [{"name": "tea", "cents": 250, "count": 2}]}"""
    match create(store, order.asBytes()) {
        Ok(saved) {
            assert(saved.total == 500)
            assert(show(store, saved.id).status == 200)
        }
        Err(reason) { assert(false, reason) }
    }
    assert(show(store, "unknown").status == 404)
}`

const startWithStore = start.replace('uses net, args', 'uses net, args, database, random, clock')

export const curlOrder =
  'curl -d \'{"customer": "Ada", "items": [{"name": "tea", "cents": 250, "count": 2}]}\' localhost:8080/orders'

export type Step = {
  id: string
  title: string
  text: string[]
  shell?: string
  output?: string
  parts?: { label: string; code: string }[]
  program?: string
  after?: string[]
}

export const steps: Step[] = [
  {
    id: 'project',
    title: 'Create the project',
    text: [
      'The compiler is one file. It creates a folder with a program and a first test, and needs neither a package manager nor the network.',
    ],
    shell: 'duoryn new shop\ncd shop\nduoryn run .',
    output: 'Created shop\nHello, humanity!',
  },
  {
    id: 'answer',
    title: 'Answer the first request',
    text: [
      'Replace the contents of src/main.duo. The function handle turns a request into a response. It declares no permission, so the compiler makes sure that it can neither open files nor reach the network.',
      'serveHttp starts four processes that share the port. If a request fails, only that request ends, with the status 500 and a line in the log.',
    ],
    parts: [{ label: 'The whole file', code: first }],
    program: first,
    shell: 'duoryn run . -- 8080\n\n# in another terminal\ncurl localhost:8080/health',
    output: '"ok"',
  },
  {
    id: 'json',
    title: 'Read an order',
    text: [
      'Describe the JSON as records. fromJson checks every field and returns a Result. The question mark at the end of a line passes a failure on, and handle turns it into the status 400.',
    ],
    parts: [
      { label: 'Add below use http', code: records + '\n\n' + reading },
      { label: 'Replace handle', code: answering },
    ],
    program: ['use http', records, reading, answering, start].join('\n\n'),
    shell: curlOrder + '\ncurl -d \'{"customer": "Ada", "items": [{"name": "tea"}]}\' localhost:8080/orders',
    output: '500\n"missing value at /items/0/cents"',
    after: [
      'You did not write the second message. It names the exact place in the JSON that the client sent.',
    ],
  },
  {
    id: 'tests',
    title: 'Test it without a server',
    text: [
      'A test calls handle with a request, so it needs neither a port nor a running server. When an assert fails, the message shows both values.',
    ],
    parts: [{ label: 'Add at the end', code: checks }],
    program: ['use http', records, reading, answering, start, checks].join('\n\n'),
    shell: 'duoryn test .',
    output: 'PASS the total counts every item\nPASS an order needs an item\n2 passed, 0 failed',
  },
  {
    id: 'store',
    title: 'Keep the orders',
    text: [
      'A store is one file with texts by key. A write is on the disk when dbPut returns, also with several workers. The functions that use the store now say so, and so do handle and main, because they call them.',
      'Try to leave out the question mark behind dbPut. The program no longer compiles, because nobody would notice a full disk.',
    ],
    parts: [
      { label: 'Add above use http', code: 'use crypto' },
      { label: 'Add below readOrder', code: storing },
      { label: 'Replace handle and main', code: routes + '\n\n' + startWithStore },
      { label: 'Replace the first test', code: again },
    ],
    program: [
      'use crypto\nuse http',
      records,
      reading,
      storing,
      routes,
      startWithStore,
      again,
      checks.slice(checks.indexOf('test "an order needs')),
    ].join('\n\n'),
    shell: 'duoryn test .\nduoryn run . -- 8080\n\n# in another terminal\n' + curlOrder,
    output:
      'PASS an order can be read again\nPASS an order needs an item\n2 passed, 0 failed\n\n{"id":"01a2a…","total":500}',
    after: [
      'Ask for the order with curl localhost:8080/orders/ and its id. It is still there after a restart.',
    ],
  },
  {
    id: 'build',
    title: 'Build one file',
    text: [
      'The result is a single program of about 0.17 MB. It needs no runtime, no library and no container image. Copy it to the server and start it.',
    ],
    shell: 'duoryn build . -o shop\nls -l shop\n./shop 8080',
  },
  {
    id: 'operate',
    title: 'Run it as a service',
    text: [
      'systemd starts the program with the machine and again after a failure. The unit in examples/deploy gives it one folder to write and takes everything else away. Put nginx or another proxy with a certificate in front, because the server speaks plain HTTP.',
    ],
    shell:
      'sudo cp shop /usr/local/bin/shop\nsudo cp duoryn-VERSION-linux-x86_64/examples/deploy/service.service /etc/systemd/system/shop.service\nsudo systemctl daemon-reload\nsudo systemctl enable --now shop',
  },
]

export const complete = steps.filter((step) => step.program).at(-1)!.program!
