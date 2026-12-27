import { readdirSync, readFileSync } from 'node:fs'
import { words } from '../src/lib/code'
import { readEdges, writeEdges, type Edges } from './edges'
import { hash } from './release'

// The reference of all functions. docs/functions/KEY.md holds the text and the examples of
// one topic. The types and the exact meaning come from the release, by way of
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
export type Part = string | Example | Edges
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
  key: string
  title: string
  group: string
  summary: string
  module: string[]
  intro: string
  types: Known[]
  chapters: { title: string; text: string; entries: Entry[] }[]
  // Functions that nobody has described yet.
  missing: string[]
}
export const folder = 'docs/functions'
export const topicFiles = () =>
  readdirSync(folder)
    .filter((name) => /^[a-z0-9-]+\.md$/.test(name))
    .map((name) => name.slice(0, -3))
export const exampleHash = (e: Example) =>
  hash(new TextEncoder().encode([e.kind, e.code, e.input ?? '', e.output ?? ''].join('\0'))).slice(0, 24)

const fence = /^```(duoryn(?: check| stops| test)?|input|output|text|edges)\n([\s\S]*?)^```$/gm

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

export function readTopic(key: string, release: Release): Topic {
  const source = readFileSync(`${folder}/${key}.md`, 'utf8').replaceAll('\r\n', '\n')
  const [, header, body] = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(source) ?? []
  if (!header || !body) throw Error(key + ': the file starts with a header between two lines of ---')
  const fields = Object.fromEntries(
    header.split('\n').map((line) => {
      const [, name, value] = /^(title|group|summary|from|module|hidden): (.+)$/.exec(line) ?? []
      if (!name) throw Error(`${key}: unknown line in the header: ${line}`)
      return [name, value!.trim()]
    }),
  )
  const { title, group, summary } = fields
  if (!title || !group || !summary) throw Error(key + ': title, group and summary are needed')
  const list = (name: string) => (fields[name] ? fields[name].split(',').map((s: string) => s.trim()) : [])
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
  const [intro = '', ...rest] = body.split(/^## /m)
  const chapters = rest.map((chapter) => {
    const [head = '', ...items] = chapter.split(/^### /m)
    const end = head.indexOf('\n')
    return {
      title: head.slice(0, end).trim(),
      text: head.slice(end).trim(),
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
        if (!parts.some(isExample)) throw Error(place + ': has no example')
        return { names, purpose: purpose.trim(), words, form, known: matching, parts }
      }),
    }
  })
  const types = module.flatMap((name) => release.modules[name]!.types)
  return { key, title, group, summary, module, intro: intro.trim(), types, chapters, missing: [...missing] }
}

export const examplesOf = (topic: Topic) =>
  topic.chapters.flatMap((c) =>
    c.entries.flatMap((entry) => entry.parts.filter(isExample).map((example) => ({ entry, example }))),
  )
// The programs in front of the first function of a page or of a chapter.
export const looseExamplesOf = (topic: Topic) =>
  [topic.intro, ...topic.chapters.map((c) => c.text)].flatMap((text) =>
    partsOf(text, topic.key).filter(isExample),
  )
export const edgesOf = (topic: Topic) =>
  topic.chapters.flatMap((c) =>
    c.entries.flatMap((entry) => entry.parts.filter(isEdges).map((edges) => ({ entry, edges }))),
  )
export const edgesHash = (edges: Edges) =>
  hash(new TextEncoder().encode('edges\0' + writeEdges(edges))).slice(0, 24)
export const readRelease = (): Release => JSON.parse(readFileSync('release/functions.json', 'utf8'))
