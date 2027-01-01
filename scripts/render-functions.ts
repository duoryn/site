import { codeHtml, escapeText, highlight } from '../src/lib/code'
import { explanations, site, titles, type Sample } from '../src/lib/site'
import type { Chapter as GuideChapter } from './chapters'
import { writeEdges, type Edges } from './edges'
import {
  edgesHash,
  edgesOf,
  exampleHash,
  isEdges,
  isExample,
  isFile,
  isShell,
  sessionHash,
  sessionOf,
  usesOf,
} from './functions'
import type { Entry, Example, File, Part, Release, Topic, Type } from './functions'
import { breakableCode, relink, render, slug } from './pages'

// The list "On this page": the headings, and what stands below them.
export type Chapter = { id: string; label: string; entries: { id: string; label: string; plain?: boolean }[] }
export type Extra = {
  chapters: GuideChapter[]
  /** The source, the output and, for a server, the requests of a complete program. */
  program: (name: string) => { source: string; output: string }
}
// Signs such as && need a name for their address, and the page itself has an element called main.
const signs: Record<string, string> = {
  '+': 'plus',
  '-': 'minus',
  '*': 'star',
  '/': 'slash',
  '%': 'percent',
  '=': 'equals',
  '<': 'less',
  '>': 'greater',
  '&': 'and',
  '|': 'or',
  '!': 'not',
  '?': 'question',
  '"': 'quote',
  '[': 'open',
  ']': 'close',
}
export function anchor(name: string) {
  if (['main', 'search', 'theme'].includes(name)) return name + '-function'
  if (/\w/.test(name)) return name.replace(/[^\w-]+/g, '-').replace(/^-+|-+$/g, '')
  return Array.from(name.replaceAll(' ', ''), (sign) => {
    if (!signs[sign]) throw Error('Give the sign ' + sign + ' a name')
    return signs[sign]
  }).join('-')
}

// A part of the guide can have the name of a function, which stands on the same page.
const partId = (topic: Topic, title: string) =>
  (topic.chapters.flatMap((c) => c.entries).some((entry) => entry.names.map(anchor).includes(slug(title)))
    ? 'about-'
    : '') + slug(title)

const programs = (entry: Entry) => entry.parts.filter(isExample)
// The name of an example in the address of the playground, such as text.split.
const exampleKey = (topic: Topic, entry: Entry, i: number) =>
  `${topic.id}.${anchor(entry.names[0]!)}${i ? '.' + (i + 1) : ''}`

// The examples that run in a browser. The playground loads the file of one topic.
export const playable = (topic: Topic, release: Release) =>
  Object.fromEntries(
    topic.chapters.flatMap(({ entries }) =>
      entries.flatMap((entry) =>
        programs(entry).flatMap((example, i) =>
          release.examples[exampleHash(example)]!.portable
            ? [
                [
                  exampleKey(topic, entry, i),
                  { code: example.code, input: example.input ?? '', title: entry.names[0]! },
                ],
              ]
            : [],
        ),
      ),
    ),
  )

const box = (label: string, of: string, text: string) =>
  `<p class="fn-label">${label}</p><pre class="fn-output" tabindex="0" role="region" aria-label="${escapeText(`${label}, ${of}`)}"><code>${escapeText(text.trimEnd()) || '(nothing)'}</code></pre>`

// Screen readers list the boxes of a page by their names, so no two of them have the same one.
function ownNames(html: string) {
  const seen = new Map<string, number>()
  return html.replace(/role="region" aria-label="([^"]*)"/g, (all, name: string) => {
    const times = (seen.get(name) ?? 0) + 1
    seen.set(name, times)
    return times === 1 ? all : `role="region" aria-label="${name}, number ${times}"`
  })
}

// A program in front of all functions, or the first one of the guide, shows how to begin.
const firstProgram = /^```duoryn\n([\s\S]*?)^```$/m
export function quickStart(
  topic: Topic,
  chapters: GuideChapter[],
): { example?: Example; code?: string } | undefined {
  if (topic.section !== 'libraries') return
  const at = topic.intro.findIndex(isExample)
  if (at >= 0) return { example: topic.intro[at] as Example }
  const code = firstProgram.exec(chapters[0]?.text ?? '')?.[1]
  if (!code) throw Error(topic.path + ': write a program for the quick start')
  return { code }
}
// Which permissions a program needs for the functions of a library.
export const permissionsOf = (topic: Topic) =>
  [
    ...new Set(
      topic.chapters.flatMap(({ entries }) =>
        entries.flatMap(({ known }) =>
          known.flatMap(({ signature }) => (/ uses ([^()]+)$/.exec(signature)?.[1] ?? '').split(', ')),
        ),
      ),
    ),
  ].filter((name) => name && name !== 'none')
export const typeText = (type: Type) => type.text.replace(/^For [^.:]+: /, '')

export function topicPage(topic: Topic, release: Release, extra: Extra) {
  const markdown = (text: string, label = topic.title) =>
    render(relink(text, true), label).html.replace(/<!--\/?email_off-->/g, '')
  const inline = (text: string) => markdown(text).replace(/^<p>|<\/p>\s*$/g, '')
  const session = sessionOf(topic)
  if (session.length && !release.examples[sessionHash(session)])
    throw Error(topic.path + ': run bun run sync:functions first')
  const terminal = (text: string) => {
    const commands = [...text.matchAll(/^\$ (.+)$/gm)].map((match) => match[1]).join('\n')
    const lines = escapeText(text.trimEnd()).replace(/^\$ .+$/gm, '<b>$&</b>')
    return `<div class="fn-example"><pre class="fn-output fn-shell" tabindex="0" role="region" aria-label="${escapeText('Terminal, ' + commands.split('\n')[0])}"><code>${lines}</code></pre><div class="fn-actions"><span></span><pm-copy-button variant="ghost" label="Copy commands" value="${escapeText(commands)}"></pm-copy-button></div></div>`
  }
  const fileBox = ({ file, text }: File) =>
    `<p class="fn-label">${escapeText(file)}</p><pre class="fn-code" tabindex="0" role="region" aria-label="${escapeText('The file ' + file)}"><code>${file.endsWith('.duo') ? codeHtml(text) : escapeText(text)}</code></pre>`
  const example = (entry: Entry | undefined, item: Example, i: number, of = 'Quick start') => {
    const name = `${entry ? entry.names[0] : of} example${i ? ' ' + (i + 1) : ''}`
    const ran = release.examples[exampleHash(item)]
    if (!ran) throw Error(`${topic.path}, ${name}: run bun run sync:functions first`)
    const output =
      item.kind === 'check'
        ? `<p class="fn-label">${topic.group === 'Desktop' ? 'Shows a window. Save it as main.duo and start it with duoryn run main.duo.' : 'Needs a server or a network, so its output is not shown here.'}</p>`
        : box(
            item.kind === 'stops' ? 'Stops with' : item.kind === 'test' ? 'Output of duoryn test' : 'Output',
            name,
            item.output ?? '',
          )
    const open =
      ran.portable && entry
        ? `<a class="inline-link" href="/playground?example=${exampleKey(topic, entry, i)}">Try it in the playground</a>`
        : item.kind === 'stops'
          ? ''
          : '<span class="fn-native">Runs with the Linux compiler</span>'
    return (
      `<div class="fn-example">${item.input === undefined ? '' : box('Input', name, item.input)}` +
      `<pre class="fn-code" tabindex="0" role="region" aria-label="${escapeText(name)}"><code>${codeHtml(item.code)}</code></pre>` +
      `${output}<div class="fn-actions">${open}<pm-copy-button variant="ghost" label="Copy code" value="${escapeText(item.code)}"></pm-copy-button></div></div>`
    )
  }
  // `uses` belongs to the function around a case.
  const edgeTable = (entry: Entry, edges: Edges) => {
    const name = entry.names[0]!
    if (!release.examples[edgesHash(edges)])
      throw Error(`${topic.path}, ${name}, edge cases: run bun run sync:functions first`)
    const setup = edges.setup.join('\n')
    const rows = edges.cases.map(({ code, note, mark, result }) => {
      const words = mark === '!' ? 'Stops: ' : mark === 'x' ? 'Not accepted: ' : ''
      const value = words
        ? `<span class="fn-bad">${words}${escapeText(result!)}</span>`
        : `<code>${escapeText(result!)}</code>`
      return `<tr><th scope="row"><code>${highlight(code)}</code></th><td>${value}${note ? `<small>${markdown(note).replace(/^<p>|<\/p>\s*$/g, '')}</small>` : ''}</td></tr>`
    })
    return (
      `<div class="fn-edges"><p class="fn-label">Edge cases, each on its own</p>` +
      (setup
        ? `<pre class="fn-types" tabindex="0" role="region" aria-label="In front of the edge cases of ${escapeText(name)}"><code>${highlight(setup)}</code></pre>`
        : '') +
      `<div class="table-wrap pm-table-wrap" data-stack="auto"><table class="pm-table" data-hover aria-label="Edge cases of ${escapeText(name)}"><thead><tr><th scope="col">You write</th><th scope="col">You get</th></tr></thead><tbody>${rows.join('')}</tbody></table></div></div>`
    )
  }
  const entryHtml = (entry: Entry) => {
    const [first, ...others] = entry.names.map(anchor)
    let number = 0
    const types = entry.known.map((k) => highlight(k.signature)).join('\n')
    const meaning = [...new Set(entry.known.map((k) => k.text).filter(Boolean))]
    return [
      `<section class="fn" id="${first}">`,
      ...others.map((id) => `<span id="${id}"></span>`),
      `<h3><a href="#${first}">${entry.names.map((n) => `<code>${escapeText(n)}</code>`).join(', ')}</a></h3>`,
      `<p class="fn-purpose">${markdown(entry.purpose).replace(/^<p>|<\/p>\s*$/g, '')}</p>`,
      entry.form &&
        `<pre class="fn-types" tabindex="0" role="region" aria-label="How to write ${escapeText(entry.names[0]!)}"><code>${highlight(entry.form)}</code></pre>`,
      types &&
        `<pre class="fn-types" tabindex="0" role="region" aria-label="Types of ${escapeText(entry.names[0]!)}"><code>${types}</code></pre>`,
      ...entry.parts.map((part) =>
        typeof part === 'string'
          ? markdown(part, entry.names[0])
          : isShell(part)
            ? terminal(part.shell)
            : isFile(part)
              ? fileBox(part)
              : isEdges(part)
                ? edgeTable(entry, part)
                : example(entry, part, number++),
      ),
      meaning.length &&
        `<div class="fn-exact"><p class="fn-label">Exactly</p>${meaning.map((m) => markdown(m)).join('')}</div>`,
      '</section>',
    ]
      .filter(Boolean)
      .join('')
  }
  const chapters: Chapter[] = []
  const h2 = (id: string, label: string, entries: Chapter['entries'] = []) => {
    chapters.push({ id, label, entries })
    return `<h2 id="${id}"><a href="#${id}">${escapeText(label)}</a></h2>`
  }
  const table = (label: string, heads: string[], rows: string[][], kind = '') =>
    `<div class="table-wrap pm-table-wrap" data-stack="auto"><table class="pm-table" data-hover${kind} aria-label="${escapeText(label)}"><thead><tr>${heads.map((h) => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows
      .map(
        ([first, ...cells]) =>
          `<tr><th scope="row">${first}</th>${cells.map((cell, i) => (heads.length < 3 ? `<td>${cell}</td>` : `<td data-label="${heads[i + 1]}"><span>${cell}</span></td>`)).join('')}</tr>`,
      )
      .join('')}</tbody></table></div>`
  const code = (text: string) => `<code>${escapeText(text)}</code>`
  // A long type or default may go on in the next line behind these signs.
  const breakable = (text: string) =>
    `<code>${text
      .split(/(?<=[<./(,])/)
      .map(escapeText)
      .join('<wbr>')}</code>`
  const types = topic.types.filter((type) => !type.hidden)
  const typeHtml = (type: Type) => {
    const { name, kind, fields } = type
    const lines = type.signature.split('\n').length
    const all = fields.length && !/^\s*\/\//m.test(type.signature) && lines - 2 === fields.length
    const rows = fields.map((field) =>
      kind === 'enum'
        ? [code(field.name), field.type ? breakable(field.type) : '–', breakableCode(inline(field.text))]
        : [
            code(field.name),
            breakable(field.type),
            field.usual === undefined ? '<em>needed</em>' : breakable(field.usual),
            breakableCode(inline(field.text)),
          ],
    )
    const heads = kind === 'enum' ? ['Variant', 'Values', 'Meaning'] : ['Field', 'Type', 'Default', 'Meaning']
    return (
      `<section class="fn" id="type-${name}"><h3><a href="#type-${name}"><code>${name}</code></a> <small>${kind}</small></h3>` +
      (type.text ? markdown(typeText(type), name) : '') +
      (fields.length
        ? table(
            `${kind === 'enum' ? 'Variants' : 'Fields'} of ${name}`,
            heads,
            rows,
            ` data-fields="${kind}"`,
          )
        : '') +
      (all || kind === 'enum'
        ? ''
        : `<p class="fn-label">${fields.length ? 'Its other fields' : 'Its fields'} belong to the library and can change.</p>`) +
      '</section>'
    )
  }
  const chapterHtml = ({ title, id, text, parts }: GuideChapter, begun: boolean) => {
    // The first program of the guide stands at the top of the page.
    const rest = begun
      ? text.replace(
          firstProgram,
          `The program of the [quick start](${topic.path}#quick-start) shows this at work.`,
        )
      : text
    const body = (part: string, label: string) => markdown(part.replaceAll('](#', '](language.md#'), label)
    return (
      `<h3 id="${id}"><a href="#${id}">${escapeText(title)}</a></h3>${body(rest, title)}` +
      parts
        .map(
          (part) =>
            `<h4 id="${partId(topic, part.title)}"><a href="#${partId(topic, part.title)}">${escapeText(part.title)}</a></h4>${body(part.text, part.title)}`,
        )
        .join('')
    )
  }
  const start = quickStart(topic, extra.chapters)
  const intro = topic.intro.filter((part): part is string => typeof part === 'string').join('\n\n')
  const names = topic.chapters.flatMap(({ entries }) => entries)
  const programsHtml = topic.programs.map((name) => {
    const { source, output } = extra.program(name)
    const title = titles[name as Sample | 'service']
    return (
      `<h3 id="program-${name}"><a href="#program-${name}">${title}</a></h3><p>${explanations[name as Sample | 'service']}</p>` +
      `<div class="fn-example"><pre class="fn-code" tabindex="0" role="region" aria-label="${title}, complete program"><code>${codeHtml(source)}</code></pre>` +
      box(name === 'service' ? 'Requests and answers' : 'Output', title, output) +
      `<div class="fn-actions"><a class="inline-link" href="${name === 'service' ? '/docs/service' : '/playground?example=' + name}">${name === 'service' ? 'Build it step by step' : 'Try it in the playground'}</a><pm-copy-button variant="ghost" label="Copy code" value="${escapeText(source)}"></pm-copy-button></div></div>`
    )
  })
  const html = [
    start &&
      h2('quick-start', 'Quick start') +
        (start.example
          ? example(undefined, start.example, 0)
          : `<div class="fn-example"><pre class="fn-code" tabindex="0" role="region" aria-label="Quick start"><code>${codeHtml(start.code!)}</code></pre><div class="fn-actions"><span></span><pm-copy-button variant="ghost" label="Copy code" value="${escapeText(start.code!)}"></pm-copy-button></div></div>`),
    intro && (topic.section === 'libraries' ? h2('overview', 'What it does') : '') + markdown(intro),
    names.length > 3 &&
      h2(
        'at-a-glance',
        topic.section === 'syntax' || topic.section === 'tools' ? 'At a glance' : 'All functions',
      ) +
        table(
          'Everything on this page',
          [
            topic.section === 'syntax' ? 'Form' : topic.section === 'tools' ? 'Command' : 'Function',
            'What it does',
          ],
          names.map((entry) => [
            entry.names
              .map((name) => `<a href="#${anchor(name)}">${code(name)}</a>`)
              .join(entry.names.length > 2 ? ' ' : '<br>'),
            inline(entry.purpose),
          ]),
          ' data-operations',
        ) +
        (types.length
          ? `<p>Types: ${types.map(({ name }) => `<a href="#type-${name}">${code(name)}</a>`).join(', ')}.</p>`
          : ''),
    ...topic.chapters.map(({ title, parts, entries }) =>
      [
        h2(
          'about-' + slug(title),
          title,
          entries.flatMap((entry) => entry.names.map((name) => ({ id: anchor(name), label: name }))),
        ),
        ...parts.map((part, i) =>
          typeof part === 'string'
            ? markdown(part, title)
            : isShell(part)
              ? terminal(part.shell)
              : isFile(part)
                ? fileBox(part)
                : isExample(part)
                  ? example(undefined, part, i, title)
                  : '',
        ),
        ...entries.map(entryHtml),
      ].join(''),
    ),
    types.length &&
      h2(
        'types',
        'Types and their options',
        types.map(({ name }) => ({ id: 'type-' + name, label: name })),
      ) + types.map(typeHtml).join(''),
    extra.chapters.length &&
      h2(
        'in-detail',
        'In detail',
        extra.chapters.flatMap(({ title, id, parts }) => [
          { id, label: title, plain: true },
          ...parts.map((part) => ({ id: partId(topic, part.title), label: part.title, plain: true })),
        ]),
      ) + extra.chapters.map((chapter, i) => chapterHtml(chapter, !i && !!start && !start.example)).join(''),
    programsHtml.length &&
      h2('programs', programsHtml.length > 1 ? 'Complete programs' : 'A complete program') +
        programsHtml.join(''),
  ]
    .filter(Boolean)
    .join('')
  // Cloudflare would replace addresses such as ada@example.org in the examples.
  return {
    html: `<!--email_off-->${ownNames(html)}<!--/email_off-->`,
    chapters,
    names: names.flatMap((entry) => entry.names.map((name) => ({ id: anchor(name), label: name }))),
    types: types.map(({ name }) => name),
    permissions: permissionsOf(topic),
  }
}

// The same topic as Markdown, with the types and the meaning of the release.
const copyPart = (part: Part) =>
  typeof part === 'string'
    ? part
    : isShell(part)
      ? '```text\n' + part.shell + '```'
      : isFile(part)
        ? part.file + '\n\n```' + (part.file.endsWith('.duo') ? 'duoryn' : 'text') + '\n' + part.text + '```'
        : isEdges(part)
          ? 'Edge cases\n\n```text\n' + writeEdges(part) + '```'
          : [
              part.input === undefined ? '' : 'Input\n\n```text\n' + part.input + '```',
              '```duoryn\n' + part.code + '```',
              part.output ? 'Output\n\n```text\n' + part.output + '```' : '',
            ]
              .filter(Boolean)
              .join('\n\n')
export const topicCopy = (topic: Topic, extra: Extra) => {
  const start = quickStart(topic, extra.chapters)
  return (
    [
      `# ${topic.title}`,
      topic.summary,
      topic.section === 'libraries' &&
        '```duoryn\n' +
          usesOf(topic)
            .map((name) => 'use ' + name)
            .join('\n') +
          '\n```',
      start?.example && '## Quick start\n\n' + copyPart(start.example),
      ...topic.intro.filter((part) => typeof part === 'string'),
      edgesOf(topic).length &&
        'Each edge case is a program of its own. `>` is what you write and `=` its value. `!` is the message of a program that stops, `x` that of a program the compiler does not accept, and `#` a note.',
      ...topic.chapters.flatMap(({ title, parts, entries }) => [
        '## ' + title,
        ...parts.map(copyPart),
        ...entries.flatMap((entry) => [
          '### ' + entry.names.join(', '),
          entry.purpose,
          entry.form && '`' + entry.form + '`',
          entry.known.map((k) => `- \`${k.signature}\` ${k.text.replaceAll('\n', ' ')}`).join('\n'),
          ...entry.parts.map(copyPart),
        ]),
      ]),
      ...topic.types
        .filter((type) => !type.hidden)
        .flatMap(({ name, text, fields, kind }, i) => [
          !i && '## Types and their options',
          `### ${name}`,
          text,
          fields.length &&
            (kind === 'enum'
              ? '| Variant | Values | Meaning |\n| --- | --- | --- |\n'
              : '| Field | Type | Default | Meaning |\n| --- | --- | --- | --- |\n') +
              fields
                .map((f) =>
                  kind === 'enum'
                    ? `| \`${f.name}\` | ${f.type && '`' + f.type + '`'} | ${f.text} |`
                    : `| \`${f.name}\` | \`${f.type}\` | ${f.usual === undefined ? 'needed' : '`' + f.usual + '`'} | ${f.text} |`,
                )
                .join('\n'),
        ]),
      ...extra.chapters.flatMap(({ title, text, parts }) => [
        '## ' + title,
        relink(text.replaceAll('](#', '](language.md#'), true),
        ...parts.flatMap((part) => [
          '### ' + part.title,
          relink(part.text.replaceAll('](#', '](language.md#'), true),
        ]),
      ]),
    ]
      .filter(Boolean)
      .join('\n\n')
      .replaceAll('](/', '](' + site + '/')
      .replaceAll('](#', `](${site}${topic.path}#`) + '\n'
  )
}

// What the search looks through: kind, title, address, one sentence, further words.
export type Found = [kind: string, title: string, url: string, text: string, words?: string]
const kinds = { syntax: 'Syntax', functions: 'Functions', libraries: 'Library', tools: 'Tools' }
export const topicFinds = (topic: Topic, chapters: GuideChapter[]): Found[] => [
  [
    kinds[topic.section],
    topic.title,
    topic.path,
    topic.summary,
    topic.section === 'libraries'
      ? `use ${usesOf(topic).join(',use ')},${usesOf(topic)},library,module,package`
      : '',
  ],
  ...topic.chapters.flatMap(({ entries }) =>
    entries.flatMap((entry) =>
      entry.names.map(
        (name): Found => [
          topic.title,
          name,
          topic.path + '#' + anchor(name),
          entry.purpose.replaceAll('`', ''),
          entry.words.join(','),
        ],
      ),
    ),
  ),
  ...topic.types
    .filter((type) => !type.hidden)
    .map(
      (type): Found => [
        topic.title,
        type.name,
        topic.path + '#type-' + type.name,
        typeText(type)
          .split(/(?<=\.)\s/)[0]!
          .replaceAll('`', '')
          .replaceAll('\n', ' '),
        ['type', 'options', ...type.fields.map((field) => field.name)].join(','),
      ],
    ),
  ...chapters.flatMap(({ title, id, parts }): Found[] => [
    [topic.title, title, topic.path + '#' + id, ''],
    ...parts.map(
      (part): Found => [topic.title, part.title, topic.path + '#' + partId(topic, part.title), ''],
    ),
  ]),
]
