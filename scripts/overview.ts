import { readFileSync } from 'node:fs'
import { escapeText } from '../src/lib/code'
import { benchmarkLanguages, benchmarkSource } from '../src/lib/site'
import records from '../release/examples.json'
import history from '../release/evolution.json'
import results from '../release/results.json'

const number = (n: number) => n.toLocaleString('en-US')
const bytes = (n: number) => (n === 67108864 ? '64 MiB' : n + (n === 1 ? ' byte' : ' bytes'))
const phases = [
  ['packet', 'Before scan'],
  ['after_scan', 'After scan'],
  ['second_buffer', 'Second buffer live'],
] as const
const versions = ['0.2', '0.3', '0.4'] as const
const rss = (v: (typeof versions)[number], phase: (typeof phases)[number][0]) =>
  history.measurements[v][phase].rss_kib
const maximum = Math.max(...versions.flatMap((v) => phases.map(([key]) => rss(v, key))))
const bufferSource = benchmarkSource.replace('/tree/', '/blob/') + '/benchmarks/buffer'
const programs = {
  'Duoryn 0.4': ['duo', 'The compiler releases the buffer after its last use.'],
  C: ['c', 'The programmer calls `free(data)` after the loop.'],
  'C++': ['cpp', 'The vector’s destructor releases its storage at scope exit (RAII).'],
  Rust: ['rs', 'Ownership governs the vector’s lifetime. This program calls `drop(data)` explicitly.'],
  Zig: ['zig', '`defer allocator.free(data)` schedules cleanup at block exit.'],
} as const

const pipeline = [
  ['Source', 'Read .duo files and resolve names'],
  ['Analysis', 'Check types, effects, future reads and limits'],
  ['Native build', 'Emit instructions and link reachable runtime functions'],
  ['Execution', 'Run the executable and call the operating system'],
] as const

function figure(id: string, caption: string, body: string) {
  return `<figure class="overview-figure ${id}"><figcaption>${caption}</figcaption>${body}</figure>`
}

// The HTML and plain Markdown share the same compiler output and measured samples.
export function overview(source: string, html: boolean) {
  const example = source.match(/fn process\(packet: Bytes\) \{[\s\S]*?\n\}/)?.[0]
  if (!example) throw Error('Missing packet example')
  const blocks = ['A', 'B', 'C', 'D']
  const snapshot = [
    ['Original', 'B′'],
    ['Snapshot', 'B'],
  ]
  const parts = {
    example: '```duoryn\n' + example + '\n```',
    released: number(records.stats.released_by_projection_bytes),
    reads: html
      ? figure(
          'overview-reads',
          'Retained payload after the scan <small>Highlighted positions are enlarged for clarity.</small>',
          records.readCases
            .map(
              ({ expression, liveBytes }) =>
                `<div class="read-result"><code>${escapeText(expression)}</code><span aria-hidden="true" data-kept="${liveBytes}"></span><strong>${bytes(liveBytes)}</strong></div>`,
            )
            .join(''),
        )
      : [
          '| Later read | Retained payload |',
          '| --- | ---: |',
          ...records.readCases.map(
            ({ expression, liveBytes }) => `| \`${expression}\` | ${bytes(liveBytes)} |`,
          ),
        ].join('\n'),
    resident: html
      ? figure(
          'overview-rss',
          'Resident memory in KiB',
          phases
            .map(
              ([key, label]) =>
                `<div class="rss-group"><strong>${label}</strong>${versions
                  .map(
                    (version) =>
                      `<div class="rss-row"><span>v${version}</span><svg aria-hidden="true" width="100%" height="10"><rect rx="3" width="${((100 * rss(version, key)) / maximum).toFixed(3)}%" height="10" /></svg><span>${number(rss(version, key))}</span></div>`,
                  )
                  .join('')}</div>`,
            )
            .join(''),
        )
      : [
          '| Resident memory (KiB) | 0.2 | 0.3 | 0.4 |',
          '| --- | ---: | ---: | ---: |',
          ...phases.map(
            ([key, label]) =>
              '| ' + label + ' | ' + versions.map((v) => number(rss(v, key))).join(' | ') + ' |',
          ),
        ].join('\n'),
    snapshot: html
      ? figure(
          'overview-pages',
          'Only the written page changes',
          snapshot
            .map(
              ([name, changed]) =>
                `<div><strong>${name}</strong>${blocks.map((page, i) => `<span>${i === 1 ? changed : page}</span>`).join('')}</div>`,
            )
            .join(''),
        )
      : '```text\nOriginal    [ A ][ B′ ][ C ][ D ]\nSnapshot    [ A ][ B  ][ C ][ D ]\n```',
    comparison: [
      `| Source | How the buffer is released | Median of ${results.trials} runs |`,
      '| --- | --- | ---: |',
      ...benchmarkLanguages.map((language) => {
        const [ext, cleanup] = programs[language]
        const time = results.buffer.languages[language].median_ms.toFixed(3)
        return `| [${language}](${bufferSource}/main.${ext}) | ${cleanup} | ${time} ms |`
      }),
    ].join('\n'),
    pipeline: html
      ? figure(
          'overview-build',
          'How a .duo file becomes a running program',
          '<ol>' +
            pipeline.map(([label, info]) => `<li><strong>${label}</strong>${info}</li>`).join('') +
            '</ol>',
        )
      : pipeline.map(([label, info], i) => `${i + 1}. **${label}** — ${info}`).join('\n'),
  }
  return readFileSync('docs/overview.md', 'utf8').replace(/\{\{(\w+)\}\}/g, (_, key: string) => {
    if (!Object.hasOwn(parts, key)) throw Error('Unknown overview section ' + key)
    return parts[key as keyof typeof parts]
  })
}
