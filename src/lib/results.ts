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

// What became of each mistake, in the words of the comparison.
export type Outcome = 'caught' | 'crash' | 'wrong'
export const mistakes = Object.entries(languages.mistakes).map(([name, results]) => ({
  name: name[0]!.toUpperCase() + name.slice(1),
  outcomes: Object.fromEntries(
    compared.map((language): [Compared, Outcome] => {
      const result = results[language]
      return [
        language,
        result.startsWith('wrong') ? 'wrong' : result.startsWith('crash') ? 'crash' : 'caught',
      ]
    }),
  ) as Record<Compared, Outcome>,
}))
export const unnoticed = (language: Compared) =>
  mistakes.filter(({ outcomes }) => outcomes[language] === 'wrong').length

const rivals = ['C++', 'Rust', 'Zig'] as const
const reuse = languages.server.reuse
const memory = languages.memory
const waiting = 'MiB with 1,000 waiting clients'
const change = languages.build.after_a_change
const seconds = (row: { ms: number }) =>
  row.ms < 100 ? decimal(row.ms / 1000, 2) : decimal(row.ms / 1000, 1)
export const headline = [
  {
    value: String(unnoticed('Duoryn')),
    unit: `of ${mistakes.length} mistakes`,
    text: 'go on with a wrong result.',
    others: (['Zig', 'Rust', 'C++', 'C'] as const).map((l) => [l, String(unnoticed(l))] as const),
  },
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
export const measured = `${languages.machine.processors} processors of an ${languages.machine.processor.replace(/ \d+-Core Processor$/, '')}`
