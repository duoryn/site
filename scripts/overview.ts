import { readFileSync } from 'node:fs'
import { escapeText } from '../src/lib/code'
import { benchmarkSource } from '../src/lib/site'
import records from '../release/examples.json'

const number = (n: number) => n.toLocaleString('en-US')
const bytes = (n: number) => (n === 67108864 ? '64 MiB' : n + (n === 1 ? ' byte' : ' bytes'))
const payload = (n: number) => (n > 67108864 ? '64 MiB + ' + bytes(n - 67108864) : bytes(n))
const mebibytes = (kib: number) => (kib / 1024).toFixed(1) + ' MiB'
const maximum = Math.max(...records.phases.map((p) => p.rssKib))
const bufferSource = benchmarkSource.replace('/tree/', '/blob/') + '/benchmarks/buffer/main.'
const programs = [
  ['Duoryn', 'duo', 'The compiler releases the buffer after its last use.'],
  ['C', 'c', 'The programmer calls `free(data)` after the loop.'],
  ['C++', 'cpp', 'The buffer belongs to a `std::vector`, which ends with its block.'],
  ['Rust', 'rs', 'The buffer has one owner. It ends with its block, or earlier with `drop(data)`.'],
  ['Zig', 'zig', 'The programmer calls `free(data)`, often with `defer` at the end of the block.'],
] as const
const pipeline = [
  ['Source', 'Read the files of the program and the modules it uses'],
  ['Checks', 'Prove types, permissions, future reads and limits'],
  ['Machine code', 'Write instructions and add the runtime functions in use'],
  ['Program', 'One file that calls the Linux kernel directly'],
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
          'What stays after the scan <small>Highlighted positions are enlarged for clarity.</small>',
          records.readCases
            .map(
              ({ expression, liveBytes }) =>
                `<div class="read-result"><code>${escapeText(expression)}</code><span aria-hidden="true" data-kept="${liveBytes}"></span><strong>${bytes(liveBytes)}</strong></div>`,
            )
            .join(''),
        )
      : [
          '| Later read | What stays |',
          '| --- | ---: |',
          ...records.readCases.map(
            ({ expression, liveBytes }) => `| \`${expression}\` | ${bytes(liveBytes)} |`,
          ),
        ].join('\n'),
    resident: html
      ? figure(
          'overview-rss',
          'Memory of the process <small>As Linux counts it, with the program code and all tables.</small>',
          records.phases
            .map(
              ({ label, liveBytes, rssKib }) =>
                `<div class="rss-row"><strong>${label}</strong><span>${payload(liveBytes)} of data</span><svg aria-hidden="true" width="100%" height="10"><rect rx="3" width="${((100 * rssKib) / maximum).toFixed(3)}%" height="10" /></svg><span>${mebibytes(rssKib)}</span></div>`,
            )
            .join(''),
        )
      : [
          '| | Data | Memory of the process |',
          '| --- | ---: | ---: |',
          ...records.phases.map(
            ({ label, liveBytes, rssKib }) => `| ${label} | ${payload(liveBytes)} | ${mebibytes(rssKib)} |`,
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
      '| Program | Who releases the buffer |',
      '| --- | --- |',
      ...programs.map(([name, extension, text]) => `| [${name}](${bufferSource}${extension}) | ${text} |`),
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
