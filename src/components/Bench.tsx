import { For } from 'fyrqo'
import results from '../../release/results.json'

import { benchmarkLanguages as languages } from '../lib/site'
export { languages }
export const trials = results.trials
export function Chart(p: { task: 'buffer' | 'arithmetic' }) {
  const stats = results[p.task].languages
  const max = Math.max(...languages.map((k) => stats[k].median_ms))
  return (
    <figure class="chart">
      <figcaption>
        {p.task === 'buffer' ? '64 MiB buffer' : 'Modular arithmetic'}{' '}
        <span>Median time · lower is better</span>
      </figcaption>
      <For each={languages}>
        {(name) => (
          <div class="barrow">
            <b>{name}</b>
            <div class="track">
              <div class="bar" style={`width:${((stats[name].median_ms / max) * 100).toFixed(2)}%`} />
            </div>
            <span>{stats[name].median_ms.toFixed(3)} ms</span>
          </div>
        )}
      </For>
    </figure>
  )
}
