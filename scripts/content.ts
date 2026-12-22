import { mkdirSync, writeFileSync, copyFileSync, rmSync } from 'node:fs'
import { buildThemeCss, defineTheme } from '@prismora/elements/theme'
import { Marked } from 'marked'
import {
  unpack,
  version,
  target,
  samples,
  guides,
  archive,
  digest,
  prepareRuntime,
  assetUrl,
  releasePage,
  downloads,
  moduleDownload,
} from './release'
import { buildBrowser } from './browser'
import { draw } from './art'
import { overview } from './overview'
import { generateBrand } from './brand'
import { localRunner } from './target'
import { lessons } from '../src/lib/lessons'
import { benchmarkSource, routes, site, topicNames, titles } from '../src/lib/site'
import { escapeText, codeHtml } from '../src/lib/code'
import records from '../release/examples.json'
import measurements from '../release/evolution.json'

const files = await unpack('web')
if (records.version !== version || measurements.measurements['0.4'].after_scan.live_bytes !== 2)
  throw Error('Refresh release data first.')
if (localRunner) prepareRuntime(await unpack())
// Discard native downloads left in older local build trees.
rmSync('public/downloads', { recursive: true, force: true })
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
const write = (name: string, data: string | Uint8Array) => writeFileSync(name, data)
const json = (name: string, value: unknown) => write(name, JSON.stringify(value, null, 2) + '\n')
const publicFile = (file: string) => write('public/' + file, files.get(file)!)
for (const name of ['host.ts', 'translate.ts']) write('src/generated/' + name, files.get(name)!)
for (const name of [
  'results',
  'evolution',
  'evolution-unpinned',
  'examples',
  'development',
  'development-many',
  'matched-development',
])
  copyFileSync(`release/${name}.json`, `public/data/${name}.json`)
for (const [name, bytes] of files) {
  if (name.startsWith('examples/')) publicFile(name)
  if (name.startsWith('src/')) write('public/source/' + name.slice(4), bytes)
}
const sources = Object.fromEntries(
  samples.map((k) => [k, new TextDecoder().decode(files.get(`examples/${k}.duo`)!)]),
)
json('src/generated/source.json', sources)
json('src/generated/release.json', {
  version,
  target,
  archive,
  digest,
  releasePage,
  downloads,
  moduleDownload,
  sums: assetUrl('SHA256SUMS'),
  checksum: assetUrl(archive + '.sha256'),
  size: Number(new TextDecoder().decode(files.get('compiler.size'))),
  staticOnly: !localRunner,
  worker: localRunner ? '' : await buildBrowser(files),
})
const learning =
  '# Learn Duoryn\n\n' +
  lessons
    .map((l, i) =>
      [
        '## ' + (i + 1) + '. ' + l.title,
        l.intro,
        '```duoryn\n' + l.code + '\n```',
        ...(l.input ? ['Standard input\n\n```text\n' + l.input + '\n```'] : []),
        'Expected output\n\n```text\n' + l.output + '\n```',
        '[Open in the playground](' + site + '/playground?example=learn-' + l.id + ')',
        '**Try it** — ' + l.task,
        '**Hint** — ' + l.hint,
      ].join('\n\n'),
    )
    .join('\n\n') +
  '\n'
write('public/docs/learn.md', learning)
const index = `# Duoryn ${version}

> Experimental, self-hosted, general-purpose programming language. Use trusted sources locally.

## OS support

[GitHub Releases](${releasePage}) hosts the Linux x86-64 native compiler (4 KiB pages) and portable WebAssembly console editions for macOS, Windows and Linux ARM64. See [OS support](${site}/get-started#os-support) for downloads and limits.

## Guides
- [Learn Duoryn with nine lessons](${site}/docs/learn.md)
${guides.map((k) => `- [${topicNames[k]}](${site}/docs/${k}.md)`).join('\n')}
- [Machine-readable release](${site}/duoryn.json)
- [Verified outputs and memory decisions](${site}/data/examples.json)

## Memory after a scan

The [interactive example](${site}/#reads) measures live payload after a full scan of a 64 MiB buffer. The logical length stays unchanged. These numbers exclude metadata and process overhead.
${records.readCases.map((item) => `- ${item.expression} retains ${item.liveBytes} payload bytes`).join('\n')}

The [cross-language benchmark](${site}/benchmarks#comparison) uses a separate program that saves a 16-byte prefix. See the [individual measurements](${site}/data/results.json) and [benchmark source](${benchmarkSource}) for both workloads.

## Examples
${samples.map((k) => `- [${titles[k]}](${site}/examples/${k}.duo)`).join('\n')}

## Compiler workflow

Save a single file as main.duo. Use ./duoryn check main.duo --json to validate it.
Use ./duoryn lint main.duo --json for unused locals and ./duoryn lsp for live diagnostics.
Use ./duoryn explain main.duo --memory --json to inspect future reads.
Use ./duoryn run main.duo only for trusted programs. The simulate command executes code and reports metrics on stderr.
The public playground runs single-file console programs with the Duoryn compiler in a WebAssembly worker. Check and Explain use the same compiler. Native file, network and parallel programs require a local installation.
`
const docs: Record<string, string> = {}
let full = index + '\n' + learning
for (const key of guides) {
  let example = 0
  const md =
    key === 'overview'
      ? overview(sources.future!, true)
      : new TextDecoder()
          .decode(files.get(`docs/${key}.md`)!)
          .replaceAll('](../examples/', '](/examples/')
          .replaceAll('](../src/', '](/source/')
          .replace(/\]\((memory|architecture|language)\.md\)/g, '](/docs/$1.md)')
  const absolute = (key === 'overview' ? overview(sources.future!, false) : md).replaceAll(
    '](/',
    '](' + site + '/',
  )
  write(`public/docs/${key}.md`, absolute)
  full += '\n\n' + absolute
  const parser = new Marked({
    renderer: {
      heading({ tokens, depth, text }) {
        if (depth === 1) return ''
        const id =
          key +
          '-' +
          text
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/-$/, '')
        return `<h${depth + 1} id="${id}"><a href="#${id}">${this.parser.parseInline(tokens)}</a></h${depth + 1}>`
      },
      table({ header, rows }) {
        // Keep real row and column headers in the static HTML. Prismora stacks
        // each definition at narrow widths and labels additional numeric cells.
        const labels = header.map(({ text }) => escapeText(text))
        const compact = rows.every(
          ([key]) => key && (key.text.length <= 14 || key.tokens[0]?.type === 'link'),
        )
        const align = (i: number) => (header[i]?.align === 'right' ? ' data-align="end"' : '')
        const headings = header
          .map(({ tokens }, i) => `<th scope="col"${align(i)}>${this.parser.parseInline(tokens)}</th>`)
          .join('')
        const body = rows
          .map((row) => {
            const cells = row.map(({ tokens }, i) => {
              const html = this.parser.parseInline(tokens)
              if (i === 0) return `<th scope="row">${html}</th>`
              const label = i > 1 ? ` data-label="${labels[i]}"` : ''
              return `<td${align(i)}${label}>${html}</td>`
            })
            return `<tr>${cells.join('')}</tr>`
          })
          .join('')
        return `<div class="table-wrap pm-table-wrap" data-stack="auto"><table class="pm-table" data-hover${compact ? ' data-compact' : ''} aria-label="${labels.join(' · ')}"><thead><tr>${headings}</tr></thead><tbody>${body}</tbody></table></div>`
      },
      code({ lang, text }) {
        return `<pre tabindex="0" role="region" aria-label="${topicNames[key]} example ${++example}"><code>${lang === 'duoryn' ? codeHtml(text) : escapeText(text)}</code></pre>`
      },
    },
  })
  const page = md.replace(/\]\(\/docs\/(\w+)\.md\)/g, '](#$1)').replaceAll('](/docs#', '](#')
  docs[key] = parser.parse(page, { async: false }) as string
}
json('src/generated/docs.json', docs)
write('public/llms.txt', index)
write(
  'public/llms-full.txt',
  full +
    samples
      .map(
        (k) =>
          `\n\n## ${titles[k]} · ${k}.duo\n\n\`\`\`duoryn\n${sources[k]}\`\`\`\n\nOutput\n\n\`\`\`text\n${records.output[k]}\`\`\`\n`,
      )
      .join(''),
)
json('public/duoryn.json', {
  name: 'Duoryn',
  version,
  status: 'experimental',
  target,
  osSupport: {
    url: site + '/get-started#os-support',
    portable: downloads.filter((d) => d.edition === 'Portable').map((d) => d.platform),
    native: [{ os: 'Linux', architecture: 'x86_64', pageBytes: 4096, status: 'experimental' }],
  },
  extension: '.duo',
  brandAssets: site + '/brand',
  benchmarkSource,
  releasePage,
  downloads,
  moduleDownload,
  checksums: assetUrl('SHA256SUMS'),
  download: { url: assetUrl(archive), sha256: digest },
  docs: [...guides, 'learn'].map((k) => site + '/docs/' + k + '.md'),
  learn: site + '/learn',
  commands: [
    'check main.duo --json',
    'lint main.duo --json',
    'profile main.duo --json',
    'lsp',
    'explain main.duo --memory --json',
    'run main.duo',
    'simulate main.duo --json',
  ].map((c) => './duoryn ' + c),
  examples: samples.map((key) => ({
    title: titles[key],
    source: site + '/examples/' + key + '.duo',
    stdout: records.output[key],
  })),
  measurements: [
    site + '/data/results.json',
    site + '/data/evolution.json',
    site + '/data/evolution-unpinned.json',
  ],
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
