// Edge cases of a function: one line of Duoryn each, with what really comes out.
//
//     ```edges
//     let list = [3, 1]
//     > list[1]
//     = 1
//     > list[7]
//     # The first item has the index 0.
//     ! list index 7 outside range, the list has 2 items
//     ```
//
// Lines in front of the first case are there for all of them. A `let` is only taken along where
// something uses it. A case can have more lines, indented by two spaces, and its last line is the
// value. `#` adds a note. `=` is the value, `!` the message of a program that stops and `x` that
// of a program that the compiler refuses. The checker writes these three.
export type Case = { code: string; note?: string; mark?: '=' | '!' | 'x'; result?: string }
export type Edges = { setup: string[]; cases: Case[] }

export function readEdges(body: string, place: string): Edges {
  const setup: string[] = []
  const cases: Case[] = []
  for (const line of body.trimEnd().split('\n')) {
    const last = cases.at(-1)
    if (line.startsWith('> ')) cases.push({ code: line.slice(2) })
    else if (!last) {
      // A record, an enum or a function goes on until its closing brace.
      if (setup.length && /^(\s|\})/.test(line)) setup[setup.length - 1] += '\n' + line
      else setup.push(line)
    } else if (line.startsWith('  ') && last.mark === undefined) last.code += '\n' + line.slice(2)
    else if (line.startsWith('# ')) last.note = line.slice(2)
    else if (/^[=!x] /.test(line) && last.mark === undefined) {
      last.mark = line[0] as '=' | '!' | 'x'
      last.result = line.slice(2)
    } else throw Error(`${place}: unknown line in the edge cases: ${line}`)
  }
  if (!cases.length) throw Error(place + ': no edge cases')
  return { setup, cases }
}
export const writeEdges = ({ setup, cases }: Edges) =>
  [
    ...setup,
    ...cases.flatMap(({ code, note, mark, result }) => [
      '> ' + code.replaceAll('\n', '\n  '),
      ...(note ? ['# ' + note] : []),
      ...(mark ? [`${mark} ${result}`] : []),
    ]),
  ].join('\n') + '\n'

const outside = /^(use|record|enum|(private )?fn|const|test) /
// The program around one case. `last` gets the value and gives the last line.
export function edgeProgram(
  { setup }: Edges,
  { code }: Case,
  modules: string[],
  last: (value: string) => string,
) {
  const lines = code.split('\n')
  const body = [...lines.slice(0, -1), last(lines.at(-1)!)]
  const kept: string[] = []
  for (const part of [...setup].reverse()) {
    if (part.startsWith('uses ')) continue
    const name = /^(?:let|var|const) (\w+)/.exec(part)?.[1]
    if (!name || new RegExp(`\\b${name}\\b`).test([...kept, ...body].join('\n'))) kept.unshift(part)
  }
  // Showing the value needs the console.
  const asked = setup.find((part) => part.startsWith('uses '))
  const uses = asked && !/\bconsole\b/.test(asked) ? asked + ', console' : asked
  const indent = (part: string) => part.replace(/^/gm, '    ')
  const top = kept.filter((part) => outside.test(part))
  return [
    ...modules.map((name) => 'use ' + name),
    ...top,
    `fn main() ${uses ? uses + ' ' : ''}{`,
    ...[...kept.filter((part) => !outside.test(part)), ...body].map(indent),
    '}',
    '',
  ].join('\n')
}

// No case has this type, so the compiler answers with the real one.
const probe = 'Map<Text, List<Option<Bool>>>'
function show(value: string, type: string): string {
  if (type === 'Decimal') return `${value}.decimalText()`
  return `toJson(${value})`
}
function printer(value: string, type: string) {
  const inner = /^(Option|Result)<(.+)>$/.exec(type)
  if (inner) {
    const [, kind, of] = inner
    const good = kind === 'Option' ? 'Some' : 'Ok'
    const within = kind === 'Result' && /^Option<(.+)>$/.exec(of!)?.[1]
    const some = within
      ? `Ok(v) { match v { Some(w) { print("Ok(Some(" + ${show('w', within)} + "))") } None { print("Ok(None)") } } }`
      : of === 'Unit'
        ? `${good}(_) { print("Ok") }`
        : `${good}(v) { print("${good}(" + ${show('v', of!)} + ")") }`
    const none =
      kind === 'Option' ? 'None { print("None") }' : 'Err(why) { print("Err(" + toJson(why) + ")") }'
    return `match ${value} { ${some} ${none} }`
  }
  if (type === 'Float') return `print(${value})`
  return `print(${show(value, type)})`
}

type Run = (program: string) => Promise<{ code: number; out: string; err: string }>
// What comes out of a case: the mark and the text behind it.
// Whoever knows the type already, from another edition, saves a question.
export async function tryCase(edges: Edges, one: Case, modules: string[], run: Run, known?: string) {
  const first = (text: string) => text.split('\n')[0]!.trim()
  const failed = (err: string) => {
    const [, column, message] = /^[\w./-]+\.duo:\d+:(\d+ +)?(.*)$/.exec(first(err)) ?? []
    if (message === undefined) throw Error('no message of the compiler: ' + err)
    return { mark: column ? ('x' as const) : ('!' as const), result: message.trim(), type: '' }
  }
  let type = known
  let answer = ''
  if (type === undefined) {
    const asked = await run(edgeProgram(edges, one, modules, (value) => `let _value: ${probe} = ${value}`))
    answer = first(asked.err)
    type = new RegExp(`expected ${probe}, got ([\\w<>, ]+?)(?:, (?=[a-z]).*)?$`).exec(answer)?.[1]
  }
  if (type === 'Unit') throw Error('the last line of a case needs a value')
  if (!type) {
    const plain = await run(edgeProgram(edges, one, modules, (value) => `let _value = ${value}`))
    if (!plain.code) throw Error('the type is not clear: ' + (answer || first(plain.out)))
    return failed(plain.err)
  }
  const done = await run(edgeProgram(edges, one, modules, (value) => printer(value, type)))
  if (done.code) return { ...failed(done.err), type }
  // What the case itself prints stands in front of its value.
  const lines = done.out.trimEnd().split('\n')
  if (lines.length !== 1) throw Error('a case prints one line, this one ' + lines.length)
  return { mark: '=' as const, result: lines[0]!, type }
}
