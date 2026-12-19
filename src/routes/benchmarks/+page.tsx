import '../../styles/tables.css'
import '../../styles/illustrations.css'
import { For } from 'fyrqo'
import { moveHorizontal } from '@prismora/icons'
import { Icon, Intro, Link } from '../../components/Common'
import { Chart, languages } from '../../components/Bench'
import { Comparison } from '../../components/Comparison'
import { Motion } from '../../components/Motion'
import { benchmarkSource, metadata } from '../../lib/site'
import results from '../../../release/results.json'
import history from '../../../release/evolution.json'
import shortRun from '../../../release/evolution-unpinned.json'
const difference = (ratio: number) =>
  Math.abs((ratio - 1) * 100).toFixed(1) + '% ' + (ratio < 1 ? 'less' : 'more') + ' time'
const phases = [
  ['packet', 'Before scan'],
  ['after_scan', 'After scan'],
  ['second_buffer', 'Second buffer live'],
  ['objects', '2,048 small buffers'],
] as const
const tasks = ['buffer', 'arithmetic'] as const
const format = (n: number) => n.toLocaleString('en-US')
export const head = metadata(
  '/benchmarks',
  'Duoryn benchmarks — C, C++, Rust and Zig',
  'Compare Duoryn, C, C++, Rust and Zig on two workloads. Inspect timing ranges, peak memory, binary sizes and raw measurement data.',
)
function TableCaption({ id, title }: { id: string; title: string }) {
  return (
    <caption id={'caption-' + id}>
      <span>
        {title}
        <span class="scroll-hint" aria-hidden="true">
          <Icon i={moveHorizontal} />
          Scroll
        </span>
      </span>
    </caption>
  )
}
export default function Benchmarks() {
  return (
    <div class="wrap inner">
      <Intro
        kicker="Benchmarks"
        title="Measured on real programs."
        intro={`Two workloads, ${languages.length} languages and ${results.trials} timed runs per program. We measured these programs on a shared machine on 18 December 2026. Results vary with workload and hardware.`}
      />
      <div class="cards">
        <Chart task="buffer" />
        <Chart task="arithmetic" />
      </div>
      <Comparison />
      <Motion client:load />
      <div class="guide bench">
        <h2>Cross-language measurements</h2>
        <p>
          The <a href={benchmarkSource + '/benchmarks/buffer'}>buffer program</a> fills 64 MiB, keeps a
          16-byte prefix and sums a byte per 4 KiB page plus the last prefix byte. The{' '}
          <a href={benchmarkSource + '/benchmarks/arithmetic'}>arithmetic program</a> performs 8,000,000
          modular steps. Every run checks its output.
        </p>
        <For each={tasks}>
          {(task) => (
            <div
              class="table-wrap pm-table-wrap"
              tabindex="0"
              role="region"
              aria-labelledby={'caption-' + task}
            >
              <table class="pm-table" data-hover="">
                <TableCaption id={task} title={task === 'buffer' ? 'Buffer' : 'Arithmetic'} />
                <thead>
                  <tr>
                    <th scope="col">Language</th>
                    <th scope="col">Build (ms)</th>
                    <th scope="col">Run (ms)</th>
                    <th scope="col">Range (ms)</th>
                    <th scope="col">Peak RSS (KiB)</th>
                    <th scope="col">Binary (B)</th>
                  </tr>
                </thead>
                <tbody>
                  <For each={languages}>
                    {(lang) => {
                      const item = results[task].languages[lang]
                      return (
                        <tr>
                          <th scope="row">{lang}</th>
                          <td>{item.build_ms.toFixed(3)}</td>
                          <td>{item.median_ms.toFixed(3)}</td>
                          <td>
                            {Math.min(...item.all_ms).toFixed(3)}–{Math.max(...item.all_ms).toFixed(3)}
                          </td>
                          <td>{format(item.peak_rss_kib)}</td>
                          <td>{format(item.binary_bytes)}</td>
                        </tr>
                      )
                    }}
                  </For>
                </tbody>
              </table>
            </div>
          )}
        </For>
        <h3>How the comparison was run</h3>
        <p>
          <a href={benchmarkSource + '#set-up-a-checkout'}>Reproduce the measurements</a> with the same
          compiler revision, programs and benchmark scripts.
        </p>
        <p>
          {results.cpu} · {results.platform}. We timed {results.builds} warm builds per program. After{' '}
          {results.warmups} warmup runs, we interleaved {results.trials} timed runs per program on CPU{' '}
          {results.single_cpu}, shuffling the order for each round. Times include process startup and output
          capture. A separate run measured peak resident memory.
        </p>
        <p>
          C and C++20 used GCC and G++ with -O2. Rust used opt-level 3. Zig used ReleaseFast with the baseline
          CPU target. Duoryn used its native build command.
        </p>
        <p>
          Duoryn requested transparent huge pages for the dense buffer fill. The other languages used their
          usual allocator settings. Page availability, scheduling, linking and arithmetic checks can affect
          the results.
        </p>
        <Link href="/data/results.json" text="Inspect individual samples and compiler versions" diagonal />
        <h2>What stays in memory?</h2>
        <p>
          A separate benchmark checksums a 64 MiB packet and later reads its two endpoints. Live payload
          measures retained data. Resident set size (RSS) also counts code, allocator storage and other
          resident pages. <a href="/docs#overview">Follow the packet through the program</a> to see how later
          reads affect storage.
        </p>
        <div class="table-wrap pm-table-wrap" tabindex="0" role="region" aria-labelledby="caption-phases">
          <table class="pm-table" data-hover="">
            <TableCaption id="phases" title="Duoryn 0.2 and 0.4" />
            <thead>
              <tr>
                <th scope="col">Phase</th>
                <th scope="col">0.2 payload (B)</th>
                <th scope="col">0.4 payload (B)</th>
                <th scope="col">0.2 RSS (KiB)</th>
                <th scope="col">0.4 RSS (KiB)</th>
              </tr>
            </thead>
            <tbody>
              <For each={phases}>
                {([key, label]) => {
                  const old = history.measurements['0.2'][key],
                    now = history.measurements['0.4'][key]
                  return (
                    <tr>
                      <th scope="row">{label}</th>
                      <td>{format(old.live_bytes)}</td>
                      <td>{format(now.live_bytes)}</td>
                      <td>{format(old.rss_kib)}</td>
                      <td>{format(now.rss_kib)}</td>
                    </tr>
                  )
                }}
              </For>
            </tbody>
          </table>
        </div>
        <p>
          The last row measures a separate small-object workload. The native comparison used {history.trials}{' '}
          runs per program after {history.warmups} warmups. Single-threaded workloads shared one CPU core.
          Recursive Fibonacci took {difference(history.gates.recursion.ratio)} in 0.4 than in 0.2.
        </p>
        <p>
          Across six memory workloads, 0.4 took {difference(history.gates.memory_time_vs_03.ratio)} than 0.3
          by geometric mean. The earlier nine-run comparison without a fixed CPU core took{' '}
          {difference(shortRun.gates.memory_time_vs_03.ratio)}. Short runs can vary with scheduling.
        </p>
        <Link href="/data/evolution.json" text="Inspect the release comparison" diagonal />
        <p>
          <Link href="/data/evolution-unpinned.json" text="Inspect the earlier nine-run sample" diagonal />
        </p>
      </div>
    </div>
  )
}
