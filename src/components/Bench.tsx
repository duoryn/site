import { For } from 'fyrqo'
import { decimal, languages, measuredWith, serverKeys, servers, whole } from '../lib/results'

export type Measure = { name: string; label: string; values: number[]; text: (n: number) => string }

// One bar for each row. The buttons above switch between the measures.
export function Chart(p: { title: string; rows: readonly string[]; measures: Measure[] }) {
  const series = p.measures.map((measure) => {
    const max = Math.max(...measure.values)
    const bars = measure.values.map((n) => ({ scale: (n / max).toFixed(5), text: measure.text(n) }))
    return { ...measure, bars }
  })
  return (
    <figure class="chart">
      <figcaption>
        {p.title}
        <span aria-live="polite">{series[0]!.label}</span>
      </figcaption>
      <div class="metrics" role="group" aria-label={'Measure for ' + p.title} hidden>
        <For each={series}>
          {(measure, i) => (
            <button
              aria-pressed={i === 0 ? 'true' : 'false'}
              data-bars={JSON.stringify(measure.bars)}
              data-label={measure.label}
            >
              {measure.name}
            </button>
          )}
        </For>
      </div>
      <For each={p.rows}>
        {(name, i) => (
          <div class="barrow" data-primary={i === 0 ? 'true' : 'false'}>
            <b>{name}</b>
            <div class="track" aria-hidden="true">
              <div class="bar" style={`scale:${series[0]!.bars[i]!.scale} 1`} />
            </div>
            <span>{series[0]!.bars[i]!.text}</span>
          </div>
        )}
      </For>
      <p class="measured">{measuredWith}</p>
    </figure>
  )
}

const { reuse } = languages.server
const { memory } = languages
export function ServiceChart() {
  return (
    <Chart
      title="The same small web service"
      rows={serverKeys.map((s) => servers[s])}
      measures={[
        {
          name: 'Requests',
          label: 'Requests per second · more is better',
          values: serverKeys.map((s) => reuse[s].rps),
          text: whole,
        },
        {
          name: 'Latency',
          label: '99 of 100 answers arrive within · less is better',
          values: serverKeys.map((s) => reuse[s].p99),
          text: (n) => whole(n) + ' µs',
        },
        {
          name: 'Memory',
          label: 'With 1,000 waiting clients · less is better',
          values: serverKeys.map((s) => memory[s]['MiB with 1,000 waiting clients']),
          text: (n) => decimal(n) + ' MiB',
        },
        {
          name: 'Start',
          label: 'From the start to the first answer · less is better',
          values: serverKeys.map((s) => memory[s]['start ms']),
          text: (n) => decimal(n) + ' ms',
        },
      ]}
    />
  )
}

// Time relative to C. Each row is one program, each dot one language.
export const programs = [
  ['fib', 'Function calls'],
  ['sieve', 'Prime numbers'],
  ['collatz', 'Whole numbers'],
  ['mandel', 'Fractions'],
  ['trees', 'Many small objects'],
  ['nbody', 'Fractions in records'],
  ['spectral', 'Fractions in lists'],
  ['fannkuch', 'Whole numbers in lists'],
] as const
const dots = ['Duoryn', 'C++', 'Rust', 'Zig'] as const
const scale = [0.5, 1, 2, 3] as const
export function SpeedChart() {
  const ratios = programs.map(([key]) => {
    const row = languages.speed.programs[key]
    return dots.map((language) => row[language].ms / row.C.ms)
  })
  const right = Math.max(3.2, ...ratios.flat()) + 0.1
  const at = (ratio: number) => ((100 * ratio) / right).toFixed(2) + '%'
  return (
    <figure class="chart dot-chart">
      <figcaption>
        Eight small programs
        <span>Time compared with C, whose time is 1 · less is better</span>
      </figcaption>
      <div class="dot-key" aria-hidden="true">
        <For each={dots}>{(name) => <span data-language={name}>{name}</span>}</For>
      </div>
      <For each={programs}>
        {([, label], i) => (
          <div class="dot-row">
            <b>{label}</b>
            <div class="dot-track">
              <For each={scale}>
                {(n) => (
                  <i class={n === 1 ? 'grid one' : 'grid'} style={`left:${at(n)}`} aria-hidden="true" />
                )}
              </For>
              <For each={dots}>
                {(language, k) => (
                  <span
                    class="dot"
                    data-language={language}
                    style={`left:${at(ratios[i]![k]!)}`}
                    title={`${language}: ${decimal(ratios[i]![k]!, 2)} × C`}
                  >
                    <span class="unseen">{`${language} ${decimal(ratios[i]![k]!, 2)}`}</span>
                  </span>
                )}
              </For>
            </div>
          </div>
        )}
      </For>
      <div class="dot-row dot-axis" aria-hidden="true">
        <b />
        <div class="dot-track">
          <For each={scale}>{(n) => <span style={`left:${at(n)}`}>{n === 1 ? 'C' : n + '×'}</span>}</For>
        </div>
      </div>
      <p class="measured">{measuredWith}</p>
    </figure>
  )
}
