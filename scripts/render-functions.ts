import { codeHtml, escapeText, highlight } from '../src/lib/code'
import { topicPath, topics } from '../src/lib/topics'
import { site } from '../src/lib/site'
import { exampleHash } from './functions'
import type { Entry, Example, Release, Topic } from './functions'
import { relink, render, slug } from './pages'

export type Chapter = { id: string; label: string; entries: { id: string; label: string }[] }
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

// "See the topic Dates and times" leads there.
const byLength = [...topics].sort((a, b) => b.title.length - a.title.length)
const names = new RegExp(`\\b(topic )(${byLength.map((t) => t.title).join('|')})(?![\\w])`, 'g')
const linked = (text: string) =>
  text.replace(
    names,
    (_, word, title) => `${word}[${title}](${topicPath(topics.find((t) => t.title === title)!.key)})`,
  )

const programs = (entry: Entry) => entry.parts.filter((part): part is Example => typeof part === 'object')
// The name of an example in the address of the playground, such as text.split.
const exampleKey = (topic: Topic, entry: Entry, i: number) =>
  `${topic.key}.${anchor(entry.names[0]!)}${i ? '.' + (i + 1) : ''}`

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

export function topicPage(topic: Topic, release: Release) {
  const markdown = (text: string, label = topic.title) =>
    render(relink(linked(text), true), label).html.replace(/<!--\/?email_off-->/g, '')
  const example = (entry: Entry, item: Example, i: number) => {
    const name = `${entry.names[0]} example${i ? ' ' + (i + 1) : ''}`
    const ran = release.examples[exampleHash(item)]
    if (!ran) throw Error(`${topic.key}, ${name}: run bun run sync:functions first`)
    const output =
      item.kind === 'check'
        ? '<p class="fn-label">Needs a server or a network, so its output is not shown here.</p>'
        : box(
            item.kind === 'stops' ? 'Stops with' : item.kind === 'test' ? 'Output of duoryn test' : 'Output',
            name,
            item.output ?? '',
          )
    const open = ran.portable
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
        typeof part === 'string' ? markdown(part, entry.names[0]) : example(entry, part, number++),
      ),
      meaning.length &&
        `<div class="fn-exact"><p class="fn-label">Exactly</p>${meaning.map((m) => markdown(m)).join('')}</div>`,
      '</section>',
    ]
      .filter(Boolean)
      .join('')
  }
  const chapters: Chapter[] = topic.chapters.map(({ title, entries }) => ({
    id: 'about-' + slug(title),
    label: title,
    entries: entries.flatMap((entry) => entry.names.map((name) => ({ id: anchor(name), label: name }))),
  }))
  const use = topic.module.map((name) => `use ${name}`).join('\n')
  const html = [
    use &&
      `<p>Put this line at the top of your file:</p><pre class="fn-types" tabindex="0" role="region" aria-label="The module"><code>${highlight(use)}</code></pre>`,
    topic.intro && markdown(topic.intro),
    ...topic.chapters.map(({ title, text, entries }, i) =>
      [
        `<h2 id="${chapters[i]!.id}"><a href="#${chapters[i]!.id}">${escapeText(title)}</a></h2>`,
        text && markdown(text),
        ...entries.map(entryHtml),
      ].join(''),
    ),
    topic.types.length &&
      `<h2 id="types"><a href="#types">Types of this module</a></h2>` +
        topic.types
          .map(
            ({ name, signature, text }) =>
              `<section class="fn" id="type-${name}"><h3><a href="#type-${name}"><code>${name}</code></a></h3>${text ? markdown(text) : ''}<pre class="fn-code" tabindex="0" role="region" aria-label="${name}"><code>${codeHtml(signature)}</code></pre></section>`,
          )
          .join(''),
  ]
    .filter(Boolean)
    .join('')
  if (topic.types.length)
    chapters.push({
      id: 'types',
      label: 'Types of this module',
      entries: topic.types.map(({ name }) => ({ id: 'type-' + name, label: name })),
    })
  // Cloudflare would replace addresses such as ada@example.org in the examples.
  return { html: `<!--email_off-->${ownNames(html)}<!--/email_off-->`, chapters }
}

// The same topic as Markdown, with the types and the meaning of the release.
export const topicCopy = (topic: Topic) =>
  [
    `# ${topic.title}`,
    topic.summary,
    topic.module.length && '```duoryn\n' + topic.module.map((m) => 'use ' + m).join('\n') + '\n```',
    topic.intro,
    ...topic.chapters.flatMap(({ title, text, entries }) => [
      '## ' + title,
      text,
      ...entries.flatMap((entry) => [
        '### ' + entry.names.join(', '),
        entry.purpose,
        entry.form && '`' + entry.form + '`',
        entry.known.map((k) => `- \`${k.signature}\` ${k.text.replaceAll('\n', ' ')}`).join('\n'),
        ...entry.parts.map((part) =>
          typeof part === 'string'
            ? linked(part)
            : [
                part.input === undefined ? '' : 'Input\n\n```text\n' + part.input + '```',
                '```duoryn\n' + part.code + '```',
                part.output ? 'Output\n\n```text\n' + part.output + '```' : '',
              ]
                .filter(Boolean)
                .join('\n\n'),
        ),
      ]),
    ]),
  ]
    .filter(Boolean)
    .join('\n\n')
    .replaceAll('](/', '](' + site + '/') + '\n'

// What the search looks through: kind, title, address, one sentence, further words.
export type Found = [kind: string, title: string, url: string, text: string, words?: string]
export const topicFinds = (topic: Topic): Found[] => [
  ['Topic', topic.title, topicPath(topic.key), topic.summary],
  ...topic.chapters.flatMap(({ entries }) =>
    entries.flatMap((entry) =>
      entry.names.map(
        (name): Found => [
          topic.title,
          name,
          topicPath(topic.key) + '#' + anchor(name),
          entry.purpose.replaceAll('`', ''),
          entry.words.join(','),
        ],
      ),
    ),
  ),
  ...topic.types.map(
    ({ name, text }): Found => [
      topic.title,
      name,
      topicPath(topic.key) + '#type-' + name,
      text
        .split(/(?<=\.)\s/)[0]!
        .replaceAll('`', '')
        .replaceAll('\n', ' '),
      'type',
    ],
  ),
]
