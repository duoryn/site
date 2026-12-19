import { For } from 'fyrqo'
import results from '../../release/results.json'
import { benchmarkLanguages as languages } from '../lib/site'

export { languages }
export const trials = results.trials
const metrics = [
  ['median_ms', 'Run', 'Median runtime', 'ms'],
  ['peak_rss_kib', 'Memory', 'Peak resident memory', 'KiB'],
  ['build_ms', 'Build', 'Median build time', 'ms'],
  ['binary_bytes', 'Size', 'Executable size', 'B'],
] as const

export function Chart(p: { task: 'buffer' | 'arithmetic' }) {
  const stats = results[p.task].languages
  const task = p.task === 'buffer' ? '64 MiB buffer' : 'Modular arithmetic'
  const series = metrics.map(([key, name, label, unit]) => {
    const max = Math.max(...languages.map((lang) => stats[lang][key]))
    const bars = languages.map((lang) => {
      const n = stats[lang][key]
      const value = unit === 'ms' ? n.toFixed(3) : n.toLocaleString('en-US')
      return { scale: (n / max).toFixed(5), text: value + ' ' + unit }
    })
    return { name, label, bars }
  })
  return (
    <figure class="chart">
      <figcaption>
        {task}
        <span aria-live="polite">{series[0]!.label}</span>
      </figcaption>
      <div class="metrics" role="group" aria-label={'Measure for ' + task} hidden>
        <For each={series}>
          {(metric, i) => (
            <button
              aria-pressed={i === 0 ? 'true' : 'false'}
              data-bars={JSON.stringify(metric.bars)}
              data-label={metric.label}
            >
              {metric.name}
            </button>
          )}
        </For>
      </div>
      <For each={languages}>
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
    </figure>
  )
}
