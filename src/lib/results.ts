import languages from '../../release/languages.json'

export { languages }
export const compared = ['Duoryn', 'C', 'C++', 'Rust', 'Zig'] as const
export type Compared = (typeof compared)[number]
export const servers = {
  Duoryn: 'Duoryn',
  'C++': 'C++, Drogon',
  Rust: 'Rust, axum',
  Zig: 'Zig, httpz',
  nginx: 'C, nginx',
} as const
export const serverKeys = Object.keys(servers) as (keyof typeof servers)[]
export const whole = (n: number) => Math.round(n).toLocaleString('en-US')
export const decimal = (n: number, digits = 1) =>
  n.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })

const rivals = ['C++', 'Rust', 'Zig'] as const
const reuse = languages.server.reuse
const memory = languages.memory
const waiting = 'MiB with 1,000 waiting clients'
const change = languages.build.after_a_change
const seconds = (row: { ms: number }) =>
  row.ms < 100 ? decimal(row.ms / 1000, 2) : decimal(row.ms / 1000, 1)
export const headline = [
  {
    value: decimal(reuse.Duoryn.p99 / 1000, 2),
    unit: 'milliseconds',
    text: 'or less for 99 of 100 answers under full load.',
    others: rivals.map((l) => [l, decimal(reuse[l].p99 / 1000, 2)] as const),
  },
  {
    value: decimal(memory.Duoryn[waiting]),
    unit: 'MiB of memory',
    text: 'while 1,000 clients wait.',
    others: rivals.map((l) => [l, decimal(memory[l][waiting])] as const),
  },
  {
    value: seconds(change['Duoryn: finished program']),
    unit: 'seconds',
    text: 'from a change to the finished program.',
    others: rivals.map((l) => [l, seconds(change[`${l}: finished program`])] as const),
  },
]
export const measuredOn = '31 December 2026'
// Stands beside every measured number, because the measurements can be older than the release.
export const measuredWith = `Measured with Duoryn ${languages.machine.versions.Duoryn.split(' ')[1]} on ${measuredOn}`
export const measured = `${languages.machine.processors} processors of an ${languages.machine.processor.replace(/ \d+-Core Processor$/, '')}`
