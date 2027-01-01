import { readFileSync } from 'node:fs'
import { words } from '../src/lib/code'
import { topics, type Section, type TopicInfo } from '../src/lib/topics'
import { readEdges, writeEdges, type Edges } from './edges'
import { hash } from './release'

// The pages about the language, its functions and its libraries. docs/SECTION/KEY.md holds the text
// and the examples of one page. The types and the exact meaning come from the release, by way of
// release/functions.json, which scripts/check-functions.ts writes.
export type Known = { name: string; signature: string; text: string }
export type Release = {
  version: string
  /** The checksum of the compiler that has run the examples. */
  compiler: string
  sections: Record<string, Known[]>
  modules: Record<string, { functions: Known[]; types: Known[] }>
  // Every example that ran, and whether the portable edition gives the same output.
  examples: Record<string, { portable: boolean }>
}
export type Example = {
  code: string
  input?: string
  output?: string
  kind: 'run' | 'check' | 'stops' | 'test'
}
// A file and a session in a terminal. The sessions of one page run after each other in one folder.
export type File = { file: string; text: string }
export type Shell = { shell: string }
export type Part = string | Example | Edges | File | Shell
export const isFile = (part: Part): part is File => typeof part === 'object' && 'file' in part
export const isShell = (part: Part): part is Shell => typeof part === 'object' && 'shell' in part
export const isExample = (part: Part): part is Example => typeof part === 'object' && 'code' in part
export const isEdges = (part: Part): part is Edges => typeof part === 'object' && 'cases' in part
export type Entry = {
  names: string[]
  purpose: string
  words: string[]
  form: string
  known: Known[]
  // Markdown and examples in their order.
  parts: Part[]
}
export type Topic = {
  id: string
  key: string
  section: Section
  path: string
  title: string
  group: string
  summary: string
  module: string[]
  // Chapters of the language guide that stand on this page, and complete programs of the release.
  guide: string[]
  programs: string[]
  intro: Part[]
  types: Type[]
  chapters: { title: string; parts: Part[]; entries: Entry[] }[]
  // Functions of its modules and sections that it does not describe.
  missing: string[]
}
// One field of a record, or one variant of an enum with the types of its values.
export type Field = { name: string; type: string; usual?: string; text: string }
export type Type = Known & { kind: 'record' | 'enum'; fields: Field[]; hidden: boolean }
export const usesOf = ({ id }: Pick<TopicInfo, 'id'>) => topics.find((topic) => topic.id === id)!.uses
export const fileOf = ({ section, key }: Pick<TopicInfo, 'section' | 'key'>) => `docs/${section}/${key}.md`
export const exampleHash = (e: Example) =>
  hash(new TextEncoder().encode([e.kind, e.code, e.input ?? '', e.output ?? ''].join('\0'))).slice(0, 24)

const fence =
  /^```(duoryn(?: check| stops| test)?|input|output|text|edges|file [\w./-]+|console)\n([\s\S]*?)^```$/gm

// Splits a text at its fences. An input stands before its program and an output behind it.
function partsOf(text: string, place: string) {
  const parts: Part[] = []
  let at = 0
  let input: string | undefined
  const words = (part: string) => {
    if (part.includes('```')) throw Error(`${place}: unknown fence in ${part.slice(0, 80)}`)
    if (part.trim()) parts.push(part.trim())
  }
  for (const match of text.matchAll(fence)) {
    const [all, kind, body] = match
    const last = parts.at(-1)
    words(text.slice(at, match.index))
    at = match.index + all.length
    if (kind === 'input') input = body
    else if (kind === 'console') parts.push({ shell: body! })
    else if (kind!.startsWith('file ')) parts.push({ file: kind!.slice(5), text: body! })
    else if (kind === 'edges') parts.push(readEdges(body!, place))
    else if (kind!.startsWith('duoryn')) {
      const mode = kind!.slice(7) as 'check' | 'stops' | 'test' | ''
      parts.push({ code: body!, kind: mode || 'run', ...(input === undefined ? {} : { input }) })
      input = undefined
    } else if (kind === 'output') {
      const example = parts.at(-1)
      if (!example || !isExample(example) || example !== last || example.output !== undefined)
        throw Error(place + ': an output stands directly behind its program')
      example.output = body!
    } else parts.push(all)
  }
  words(text.slice(at))
  return parts
}

// Cuts the inside of a record or an enum at its commas, ends of lines and, in an enum, blanks.
function membersOf(signature: string, blanks: boolean) {
  const inside = signature.slice(signature.indexOf('{') + 1, signature.lastIndexOf('}'))
  const members: string[] = []
  let depth = 0
  let quoted = false
  let member = ''
  const end = () => {
    if (member.trim()) members.push(member.trim())
    member = ''
  }
  for (const line of inside.split('\n')) {
    if (line.trim().startsWith('//')) continue
    for (const [i, sign] of Array.from(line).entries()) {
      if (sign === '"' && line[i - 1] !== '\\') quoted = !quoted
      if (!quoted && '([{<'.includes(sign)) depth++
      if (!quoted && ')]}>'.includes(sign) && !(sign === '>' && line[i - 1] === '-')) depth--
      if (!quoted && !depth && (sign === ',' || (blanks && sign === ' '))) end()
      else member += sign
    }
    if (!depth) end()
  }
  return members
}
// docs/types.md says what each field means. A line `own: a, b` names what belongs to the library
// itself: fields of the type above it, or whole types of the library.
type Meanings = Record<string, { own: string[]; types: Record<string, Map<string, string>> }>
let meanings: Meanings | undefined
function readMeanings() {
  const found: Meanings = {}
  for (const part of readFileSync('docs/types.md', 'utf8').split(/^# /m).slice(1)) {
    const [head = '', ...types] = part.split(/^## /m)
    const [name = '', ...lines] = head.trim().split('\n')
    const module = { own: [] as string[], types: {} as Record<string, Map<string, string>> }
    const read = (line: string) => {
      const [, field, text] = /^(\w+): (.+)$/.exec(line) ?? []
      if (!field) throw Error(`docs/types.md, ${name}: unknown line ${line}`)
      if (field === 'own') module.own.push(...text!.split(', '))
      return [field, text!] as const
    }
    lines.filter(Boolean).forEach(read)
    for (const type of types) {
      const [id = '', ...fields] = type.trim().split('\n')
      module.types[id] = new Map(fields.map(read).filter(([field]) => field !== 'own'))
    }
    found[name] = module
  }
  return found
}
export function typesOf(module: string, release: Release): Type[] {
  meanings ??= readMeanings()
  const { own, types } = meanings[module] ?? { own: [], types: {} }
  const all = release.modules[module]!.types
  const unknown = Object.keys(types).filter((name) => !all.some((type) => type.name === name))
  if (unknown.length) throw Error(`docs/types.md, ${module}: there is no type ${unknown.join(', ')}`)
  return all.map((type) => {
    const kind = type.signature.startsWith('enum') ? 'enum' : 'record'
    const texts = types[type.name]
    const place = `docs/types.md, ${module}, ${type.name}`
    if (!texts && !own.includes(type.name)) throw Error(place + ' is missing')
    const fields = texts
      ? membersOf(type.signature, kind === 'enum').flatMap((member): Field[] => {
          const [, name = '', rest = ''] = /^(\w+)([\s\S]*)$/.exec(member) ?? []
          const text = texts.get(name)
          if (!text) {
            if (own.includes(name)) return []
            throw Error(`${place}: say what ${name} means`)
          }
          if (kind === 'enum') return [{ name, type: rest.slice(1, -1), text }]
          const [, of = '', usual] = /^: (.+?)(?: = ([\s\S]+))?$/.exec(rest) ?? []
          return [{ name, type: of, text, ...(usual === undefined ? {} : { usual }) }]
        })
      : []
    const wrong = [...(texts?.keys() ?? [])].filter((name) => !fields.some((field) => field.name === name))
    if (wrong.length) throw Error(`${place} has no ${wrong.join(', ')}`)
    // Some types only pass between the libraries themselves.
    const hidden = !texts && (!type.text || type.text.startsWith('For the module'))
    return { ...type, kind, fields, hidden }
  })
}

// Cuts a text at its headings. A line of an output can look like one.
function splitAt(text: string, mark: string) {
  const parts: string[][] = [[]]
  let inside = false
  for (const line of text.split('\n')) {
    if (line.startsWith('```')) inside = !inside
    if (!inside && line.startsWith(mark)) parts.push([line.slice(mark.length)])
    else parts.at(-1)!.push(line)
  }
  return parts.map((lines) => lines.join('\n'))
}
export function readTopic(info: TopicInfo, release: Release): Topic {
  const { id, key, section, path } = info
  const source = readFileSync(fileOf(info), 'utf8').replaceAll('\r\n', '\n')
  const [, header, body = ''] = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(source) ?? []
  if (!header) throw Error(key + ': the file starts with a header between two lines of ---')
  const fields = Object.fromEntries(
    header.split('\n').map((line) => {
      const [, name, value] =
        /^(title|group|summary|from|module|hidden|guide|programs|types): (.+)$/.exec(line) ?? []
      if (!name) throw Error(`${key}: unknown line in the header: ${line}`)
      return [name, value!.trim()]
    }),
  )
  const { title, group, summary } = fields
  if (!title || !group || !summary) throw Error(key + ': title, group and summary are needed')
  const list = (name: string, sign = ',') =>
    fields[name] ? fields[name].split(sign).map((s: string) => s.trim()) : []
  const module = list('module')
  // The name of a section can have commas itself.
  const from: string[] = []
  for (let rest = fields.from ?? ''; rest; ) {
    const name = ['Syntax', ...Object.keys(release.sections)]
      .filter((n) => rest === n || rest.startsWith(n + ','))
      .sort((a, b) => b.length - a.length)[0]
    if (!name) throw Error(`${key}: the reference has no section ${rest}`)
    from.push(name)
    rest = rest.slice(name.length + 1).trim()
  }
  const known = [
    ...from.flatMap((name) =>
      name === 'Syntax'
        ? words.map((word) => ({ name: word, signature: '', text: '' }))
        : release.sections[name]!,
    ),
    ...module.flatMap((name) => {
      if (!release.modules[name]) throw Error(`${key}: there is no module ${name}`)
      return release.modules[name].functions
    }),
  ]
  const missing = new Set(known.map((k) => k.name))
  for (const name of list('hidden'))
    if (!missing.delete(name)) throw Error(`${key}: hidden names ${name}, which does not exist`)
  const used = new Set<string>()
  const [intro = '', ...rest] = splitAt(body, '## ')
  const chapters = rest.map((chapter) => {
    const [head = '', ...items] = splitAt(chapter, '### ')
    const end = head.indexOf('\n')
    return {
      title: head.slice(0, end).trim(),
      parts: partsOf(head.slice(end), key),
      entries: items.map((item) => {
        const [first = '', purpose = '', ...lines] = item.split('\n')
        const names = first.split(',').map((name) => name.trim())
        const place = `${key}, ${first}`
        for (const name of names) {
          if (used.has(name)) throw Error(place + ': stands there twice')
          used.add(name)
          missing.delete(name)
        }
        if (!purpose.trim() || purpose.length > 140)
          throw Error(place + ': the line below the name says in up to 140 characters what it is for')
        let words: string[] = []
        let form = ''
        while (/^(Words|Form): /.test(lines[0] ?? '')) {
          const [, kind, text] = /^(Words|Form): (.+)$/.exec(lines.shift()!)!
          if (kind === 'Form') form = text!.trim()
          else words = text!.split(',').map((w) => w.trim())
        }
        const matching = known.filter((k) => names.includes(k.name) && k.signature)
        if (!matching.length && !form) throw Error(place + ': the release has no such function')
        const parts = partsOf(lines.join('\n'), place)
        if (section !== 'tools' && !parts.some(isExample)) throw Error(place + ': has no example')
        return { names, purpose: purpose.trim(), words, form, known: matching, parts }
      }),
    }
  })
  return {
    ...{ id, key, section, path, title, group, summary, module },
    guide: list('guide', ';'),
    programs: list('programs'),
    intro: partsOf(intro, key),
    // `types: PATH` names the page of the same module that has its types.
    types: fields.types ? [] : module.flatMap((name) => typesOf(name, release)),
    chapters,
    missing: [...missing],
  }
}

export const examplesOf = (topic: Topic) =>
  topic.chapters.flatMap((c) =>
    c.entries.flatMap((entry) => entry.parts.filter(isExample).map((example) => ({ entry, example }))),
  )
// The programs in front of the first function of a page or of a chapter.
export const looseExamplesOf = (topic: Topic) =>
  [...topic.intro, ...topic.chapters.flatMap((c) => c.parts)].filter(isExample)
// The files and sessions of a page in their order.
export const sessionOf = (topic: Topic) =>
  [
    ...topic.intro,
    ...topic.chapters.flatMap((c) => [...c.parts, ...c.entries.flatMap((entry) => entry.parts)]),
  ].filter((part) => isFile(part) || isShell(part))
export const sessionHash = (session: (File | Shell)[]) =>
  hash(new TextEncoder().encode('session\0' + JSON.stringify(session))).slice(0, 24)
export const edgesOf = (topic: Topic) =>
  topic.chapters.flatMap((c) =>
    c.entries.flatMap((entry) => entry.parts.filter(isEdges).map((edges) => ({ entry, edges }))),
  )
export const edgesHash = (edges: Edges) =>
  hash(new TextEncoder().encode('edges\0' + writeEdges(edges))).slice(0, 24)
// Several pages can share a section of the reference or a module. A name is forgotten when none of them has it.
export function forgotten(read: Topic[]) {
  const described = new Set<string>()
  const source = (topic: Topic) => topics.find(({ id }) => id === topic.id)!.from || topic.module.join()
  for (const topic of read)
    for (const { entries } of topic.chapters)
      for (const { names } of entries) for (const name of names) described.add(source(topic) + '/' + name)
  return read.flatMap((topic) =>
    topic.missing
      .filter((name) => !source(topic) || !described.has(source(topic) + '/' + name))
      .map((name) => `${topic.path}: ${name}`),
  )
}
export const readRelease = (): Release => JSON.parse(readFileSync('release/functions.json', 'utf8'))
