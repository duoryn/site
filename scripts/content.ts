import { mkdirSync, writeFileSync, copyFileSync, readFileSync, rmSync } from 'node:fs'
import { dirname } from 'node:path'
import { buildThemeCss, defineTheme } from '@prismora/elements/theme'
import {
  compilerBytes,
  unpack,
  version,
  target,
  samples,
  archive,
  digest,
  hostFiles,
  prepareRuntime,
  assetUrl,
  releasePage,
  downloads,
  moduleDownload,
  editorDownload,
  measured,
  sourceUrl,
} from './release'
import { buildBrowser } from './browser'
import { draw } from './art'
import { overview } from './overview'
import { generateBrand } from './brand'
import { localRunner } from './target'
import { placeChapters, published, relink, render, sections, type Page } from './pages'
import { chaptersOf } from './chapters'
import { forgotten, readRelease, readTopic } from './functions'
import { playable, topicCopy, topicFinds, topicPage, type Extra, type Found } from './render-functions'
import { lessons } from '../src/lib/lessons'
import { complete, steps } from '../src/lib/service'
import { benchmarkSource, guideKeys, guides, routes, site, titles, type Guide } from '../src/lib/site'
import { topics } from '../src/lib/topics'
import { docSections } from '../src/lib/docs'
import records from '../release/examples.json'
import languages from '../release/languages.json'
import { measuredOn } from '../src/lib/results'

const files = await unpack('web')
if (records.version !== version || languages.machine.duoryn_sha256 !== measured.compiler)
  throw Error('Refresh release data first.')
if (localRunner) prepareRuntime(await unpack())
for (const dir of [
  'src/generated',
  'public/generated',
  'public/examples',
  'public/docs',
  'public/source',
  'public/data',
]) {
  rmSync(dir, { recursive: true, force: true })
  mkdirSync(dir, { recursive: true })
}
const decode = (name: string) => new TextDecoder().decode(files.get(name)!)
const write = (name: string, data: string | Uint8Array) => {
  mkdirSync(dirname(name), { recursive: true })
  writeFileSync(name, data)
}
const json = (name: string, value: unknown) => write(name, JSON.stringify(value, null, 2) + '\n')
for (const name of hostFiles) write('src/generated/' + name, files.get(name)!)
for (const name of ['languages', 'mistakes', 'examples'])
  copyFileSync(`release/${name}.json`, `public/data/${name}.json`)
for (const [name, bytes] of files) {
  if (name.startsWith('examples/')) write('public/' + name, bytes)
  if (name.startsWith('src/')) write('public/source/' + name.slice(4), bytes)
}
const shown = [...samples, 'service'] as const
const sources = Object.fromEntries(shown.map((k) => [k, decode(`examples/${k}.duo`)]))
json('src/generated/source.json', sources)
// The start page shows this program without its first line, and public/tasks-*.png is what it draws.
json('src/generated/desktop.json', { code: decode('examples/tasks.duo').replace(/^\/\/\/.*\n/, '') })
json('src/generated/release.json', {
  version,
  target,
  archive,
  digest,
  releasePage,
  downloads,
  moduleDownload,
  editorDownload,
  changes: sourceUrl('CHANGELOG.md'),
  sums: assetUrl('SHA256SUMS'),
  checksum: assetUrl(archive + '.sha256'),
  size: Number(decode('compiler.size')),
  compilerBytes,
  staticOnly: !localRunner,
  worker: localRunner ? '' : await buildBrowser(files),
})
const block = (language: string, text: string) => '```' + language + '\n' + text.trimEnd() + '\n```'
const learning =
  '# Learn Duoryn\n\n' +
  lessons
    .map((l, i) =>
      [
        '## ' + (i + 1) + '. ' + l.title,
        l.intro,
        block('duoryn', l.code),
        ...(l.input ? ['Standard input\n\n' + block('text', l.input)] : []),
        'Expected output\n\n' + block('text', l.output),
        '[Open in the playground](' + site + '/playground?example=learn-' + l.id + ')',
        '**Try it** — ' + l.task,
        '**Hint** — ' + l.hint,
      ].join('\n\n'),
    )
    .join('\n\n') +
  '\n'
write('public/docs/learn.md', learning)
const service =
  '# Build a small service\n\n' +
  steps
    .map((step, i) =>
      [
        '## ' + (i + 1) + '. ' + step.title,
        ...step.text,
        ...(step.parts ?? []).map((part) => part.label + '\n\n' + block('duoryn', part.code)),
        ...(step.shell ? [block('sh', step.shell.replaceAll('VERSION', version))] : []),
        ...(step.output ? ['Output\n\n' + block('text', step.output)] : []),
        ...(step.after ?? []),
      ].join('\n\n'),
    )
    .join('\n\n') +
  '\n\n## The complete program\n\n' +
  block('duoryn', complete) +
  '\n'
write('public/docs/service.md', service)

// The guides of this release, as pages and as Markdown.
const markdown = Object.fromEntries(
  Object.entries(published).map(([file, key]) => [key, decode(`docs/${file}.md`)]),
) as Record<string, string>
// The result of the long test belongs to the site, because it comes after the release.
const place = '## Before you run a service\n'
if (!markdown.production!.includes(place)) throw Error('No place for the day under load')
markdown.production = markdown.production!.replace(place, readFileSync('docs/load-test.md', 'utf8') + place)

// The pages about the language, its functions and its libraries, with the chapters of the guide.
const functions = readRelease()
if (functions.version !== version) throw Error('Run bun run sync:functions for the new release.')
const read = topics.map((topic) => readTopic(topic, functions))
const missing = forgotten(read)
if (missing.length) throw Error('Not described: ' + missing.join(', '))
const { chapters, places } = chaptersOf(markdown.language!, read)
placeChapters(places)

const docs = {} as Record<Guide, Page>
const absolute = (text: string) => text.replaceAll('](/', '](' + site + '/')
const references = {} as Record<Guide, string>
for (const key of guideKeys) {
  const page = key === 'overview' ? overview(sources.future!, true) : relink(markdown[key]!, true)
  docs[key] = render(page, guides[key].title)
  const copy = absolute(key === 'overview' ? overview(sources.future!, false) : relink(markdown[key]!, false))
  write(`public/docs/${key}.md`, copy)
  references[key] = copy
}
json('src/generated/docs.json', docs)
const operations = absolute(relink(decode('docs/reference.md'), false))
write('public/docs/reference.md', operations)

write('public/docs/language.md', absolute(relink(markdown.language!, false)))
const extraOf = (topic: (typeof read)[number]): Extra => ({
  chapters: chapters(topic),
  program: (name) => ({
    source: sources[name]!,
    output:
      name === 'service'
        ? records.service
            .map(({ body, answer }) => `$ curl -d '${body}' localhost:8080\n${answer}`)
            .join('\n')
        : records.output[name as keyof typeof records.output],
  }),
})
const used = read.flatMap((topic) => topic.programs)
for (const name of shown)
  if (used.filter((n) => n === name).length !== 1) throw Error('One page has to show the program ' + name)
for (const topic of read) {
  write(`public${topic.path}.md`, topicCopy(topic, extraOf(topic)))
  json(`public/generated/functions-${topic.id}.json`, playable(topic, functions))
}
json(
  'src/generated/functions.json',
  Object.fromEntries(read.map((topic) => [topic.id, topicPage(topic, functions, extraOf(topic))])),
)
const plain = (html: string) =>
  html
    .replace(/<[^>]+>/g, '')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'")
    .replaceAll('&amp;', '&')
const finds: Found[] = [
  ...read.flatMap((topic) => topicFinds(topic, chapters(topic))),
  ...docSections.flatMap(({ path, title, summary }): Found[] =>
    path ? [['Overview', 'All ' + title.toLowerCase(), path, summary]] : [],
  ),
  ...guideKeys.flatMap((key): Found[] => [
    ['Guide', guides[key].title, `/docs/${key}`, guides[key].summary],
    ...Array.from(
      docs[key].html.matchAll(/<h[23] id="([^"]+)"><a [^>]+>(.*?)<\/a><\/h[23]>/g),
      ([, id, title]): Found => [guides[key].title, plain(title!), `/docs/${key}#${id}`, ''],
    ),
  ]),
  ...lessons.map(
    (l): Found => [
      'Lesson',
      l.title,
      '/docs/learn#' + l.id,
      l.task,
      'learn,tutorial,' + l.topic.toLowerCase(),
    ],
  ),
  ['Guide', 'Build a small service', '/docs/service', 'From an empty folder to a service under systemd.'],
  [
    'Page',
    'Get started',
    '/get-started',
    'Download Duoryn and run a first program.',
    'install,download,setup',
  ],
  ['Page', 'Playground', '/playground', 'Write and run Duoryn in your browser.', 'try,online,editor,run'],
  ['Page', 'Compare', '/compare', 'Duoryn beside C, C++, Rust and Zig.'],
]
write('public/generated/search.json', JSON.stringify(finds))
// The text belongs to the measurements, which can be newer than the documents of the release.
markdown.comparison = readFileSync('release/comparison.md', 'utf8')
if (
  !markdown.comparison.includes(`on ${measuredOn} in a virtual machine`) ||
  !markdown.comparison.includes(`Duoryn ${measured.version}, GCC`)
)
  throw Error('release/comparison.md does not belong to release/languages.json')
const comparison = sections(relink(markdown.comparison, true))
// Its first paragraph introduces the page.
const [lead, ...choose] = comparison.start.split('\n\n')
json('src/generated/comparison.json', {
  lead,
  start: render(choose.join('\n\n'), 'Comparison').html,
  parts: Object.fromEntries(
    comparison.parts.map(({ title, text }) => [title, render(text, title, true).html]),
  ),
})
const comparisonCopy = absolute(relink(markdown.comparison, false))
write('public/docs/comparison.md', comparisonCopy)

const index = `# Duoryn ${version}

> General-purpose, memory-safe programming language. Native on Linux, on x86-64 and ARM64, console programs on Windows and macOS. Experimental. Use trusted sources only.

## Start here
- [Duoryn on one page](${site}/docs/one-page.md) — written for assistants and people in a hurry
- [Learn Duoryn with ${lessons.length} lessons](${site}/docs/learn.md)
- [Build a small service](${site}/docs/service.md)

## Guides
${guideKeys
  .filter((k) => k !== 'one-page')
  .map((k) => `- [${guides[k].title}](${site}/docs/${k}.md) — ${guides[k].summary}`)
  .join('\n')}
- [Duoryn, C, C++, Rust and Zig](${site}/docs/comparison.md) — when to choose which, with measurements

## The language on one page
- [The whole language guide](${site}/docs/language.md)
- [All operations with their types](${site}/docs/reference.md)

${docSections
  .filter(({ path }) => path)
  .map(
    ({ title, summary, groups }) =>
      `## ${title}\n${summary}\n${groups
        .flatMap(({ pages }) => pages)
        .map((p) => `- [${p.name ? `use ${p.name} — ` : ''}${p.title}](${site}${p.path}.md) — ${p.summary}`)
        .join('\n')}`,
  )
  .join('\n\n')}
- [Editor and AI tools](${site}/docs/tools/editor.md)
- [Use from JavaScript](${site}/docs/tools/javascript.md)

## Data
- [Machine-readable release](${site}/duoryn.json)
- [Outputs of the examples and memory decisions](${site}/data/examples.json)
- [Measurements with C, C++, Rust and Zig](${site}/data/languages.json) and [their programs](${benchmarkSource})
- [Fifteen mistakes in five languages](${site}/data/mistakes.json) — each program and what its compiler says

## OS support

[GitHub Releases](${releasePage}) has the native compiler for Linux on x86-64 and ARM64 with 4 KiB pages, and portable editions for console programs on macOS and Windows. See [OS support](${site}/get-started#os-support).

## Examples
${shown.map((k) => `- [${titles[k]}](${site}/examples/${k}.duo)`).join('\n')}

## Compiler workflow

- duoryn guide — prints this version's short guide, duoryn guide language the whole one, and duoryn guide dbPut everything about one operation
- duoryn check main.duo --all --json — every error with a code, the file, the line, the column and a message
- duoryn fmt main.duo — the standard format
- duoryn test main.duo — runs the tests of a program
- duoryn run main.duo — runs a program. Only run trusted programs.
- duoryn build main.duo -o app — one file without dependencies
- duoryn explain main.duo --memory --json — what stays in memory, and why
- duoryn lsp — the language server for editors

The [playground](${site}/playground) runs console programs in the browser. Programs with files, network or parallel work need the Linux compiler.

## Memory after a scan

Each program scans the same 64 MiB. Only the next read differs. The numbers are payload without metadata and process overhead.
${records.readCases.map((item) => `- ${item.expression} keeps ${item.liveBytes} bytes`).join('\n')}
`
write('public/llms.txt', index)
const { 'one-page': _, ...rest } = references
write(
  'public/llms-full.txt',
  [
    index,
    references['one-page'],
    learning,
    service,
    absolute(relink(markdown.language!, false)),
    ...Object.values(rest),
    operations,
    comparisonCopy,
  ].join('\n\n') +
    samples
      .map(
        (k) =>
          `\n\n## ${titles[k]} · ${k}.duo\n\n${block('duoryn', sources[k]!)}\n\nOutput\n\n${block('text', records.output[k])}\n`,
      )
      .join('') +
    `\n\n## ${titles.service} · service.duo\n\n${block('duoryn', sources.service!)}\n`,
)
json('public/duoryn.json', {
  name: 'Duoryn',
  version,
  status: 'experimental',
  target,
  osSupport: {
    url: site + '/get-started#os-support',
    portable: downloads.filter((d) => d.edition === 'Portable').map((d) => d.platform),
    native: ['x86_64', 'arm64'].map((architecture) => ({
      os: 'Linux',
      architecture,
      pageBytes: 4096,
      status: 'experimental',
    })),
  },
  extension: '.duo',
  brandAssets: site + '/brand',
  benchmarkSource,
  releasePage,
  downloads,
  moduleDownload,
  editorDownload,
  checksums: assetUrl('SHA256SUMS'),
  download: { url: assetUrl(archive), sha256: digest },
  docs: [
    ...[...guideKeys, 'language', 'reference', 'comparison', 'learn', 'service'].map(
      (k) => site + '/docs/' + k + '.md',
    ),
    ...topics.map(({ path }) => site + path + '.md'),
  ],
  learn: site + '/docs/learn',
  commands: [
    'guide',
    'check main.duo --all --json',
    'fmt main.duo --check',
    'lint main.duo --json',
    'test main.duo',
    'run main.duo',
    'build main.duo -o app',
    'explain main.duo --memory --json',
    'profile main.duo --json',
    'simulate main.duo --json',
    'lsp',
  ].map((c) => 'duoryn ' + c),
  examples: samples.map((key) => ({
    title: titles[key],
    source: site + '/examples/' + key + '.duo',
    stdout: records.output[key],
  })),
  measurements: [site + '/data/languages.json', site + '/data/mistakes.json', site + '/data/examples.json'],
  languageModelContext: site + '/llms-full.txt',
})
write('public/robots.txt', `User-agent: *\nAllow: /\nSitemap: ${site}/sitemap.xml\n`)
write(
  'public/sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${routes.map((path) => `<url><loc>${site + path}</loc></url>`).join('\n')}\n</urlset>\n`,
)
write(
  'src/generated/theme.css',
  buildThemeCss(
    defineTheme({
      name: 'duoryn',
      seed: '#30e5c0',
      secondary: '#508bff',
      surface: 'flat',
      typography: { font: 'grotesk', scale: 1.2 },
      radius: { base: 10, control: 1, surface: 1.5, chip: 0.55 },
    }),
  ),
)
draw()
await generateBrand()
