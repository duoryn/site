import '../../styles/tables.css'
import '../../styles/illustrations.css'
import { For } from 'fyrqo'
import { moveHorizontal } from '@prismora/icons'
import { Icon, Intro, Link } from '../../components/Common'
import { Chart, languages } from '../../components/Bench'
import { Comparison } from '../../components/Comparison'
import { Motion } from '../../components/Motion'
import { benchmarkSource, metadata } from '../../lib/site'
import everyday from '../../../release/development.json'
import dense from '../../../release/development-many.json'
import matched from '../../../release/matched-development.json'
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
const programs = [
  ['fib', 'Function calls'],
  ['sieve', 'Byte reads and writes'],
  ['collatz', 'Integer arithmetic'],
  ['mandel', 'Floating point'],
  ['trees', 'Small objects'],
] as const
const readers = [
  ['Duoryn 0.4.0, whole file', everyday.log['Duoryn, whole file']],
  ['Duoryn dev, whole file', everyday.log['Candidate, whole file']],
  ['Duoryn dev, 1 MiB chunks', everyday.log['Candidate, pieces of the file']],
  ['Duoryn dev, 256 KiB windows', everyday.log['Candidate, bounded windows']],
  ['Go, line by line', everyday.log['Go, line by line']],
  ['Rust, line by line', everyday.log['Rust, line by line']],
  ['Python, line by line', everyday.log['Python, line by line']],
] as const
function Everyday() {
  return (
    <>
      <h2 id="everyday">Everyday programs</h2>
      <p>
        Go, Rust and C finished all five CPU tasks faster than the Duoryn development build. The largest
        memory difference came from the tree program. Duoryn used {everyday.speed.trees.Candidate.peak} MiB at
        peak, compared with {everyday.speed.trees.Rust.peak} MiB for Rust and {everyday.speed.trees.Go.peak}{' '}
        MiB for Go.
      </p>
      <p>
        The December 22 run used a shared {everyday.cpu} machine. These times include startup and output. The
        table shows the median of five runs on one CPU. Dev means 0.4.1-dev, an unreleased compiler. The
        download and playground still use 0.4.0.
      </p>
      <div class="table-wrap pm-table-wrap" tabindex="0" role="region" aria-labelledby="caption-everyday">
        <table class="pm-table" data-hover="">
          <TableCaption id="everyday" title="Elapsed time per program (ms)" />
          <thead>
            <tr>
              <th scope="col">Program</th>
              <th scope="col">0.4.0</th>
              <th scope="col">Dev</th>
              <th scope="col">C</th>
              <th scope="col">Rust</th>
              <th scope="col">Rust checked</th>
              <th scope="col">Go</th>
            </tr>
          </thead>
          <tbody>
            <For each={programs}>
              {([key, label]) => {
                const row = everyday.speed[key]
                return (
                  <tr>
                    <th scope="row">{label}</th>
                    <td>{row.Duoryn.ms}</td>
                    <td>{row.Candidate.ms}</td>
                    <td>{row.C.ms}</td>
                    <td>{row.Rust.ms}</td>
                    <td>{row['Rust checked'].ms}</td>
                    <td>{row.Go.ms}</td>
                  </tr>
                )
              }}
            </For>
          </tbody>
        </table>
      </div>
      <h3>Reading a 256 MiB log</h3>
      <p>
        Each reader counts lines, sums response times and keeps the request IDs from error lines. About 1% of
        lines contain errors. The readers wait after printing totals so we can measure resident memory with
        the IDs still in use. The timed portion ends before the wait.
      </p>
      <div class="table-wrap pm-table-wrap" tabindex="0" role="region" aria-labelledby="caption-log">
        <table class="pm-table" data-hover="">
          <TableCaption id="log" title="Log reader time and resident memory" />
          <thead>
            <tr>
              <th scope="col">Reader</th>
              <th scope="col">Time (ms)</th>
              <th scope="col">Peak (MiB)</th>
              <th scope="col">Holding IDs (MiB)</th>
            </tr>
          </thead>
          <tbody>
            <For each={readers}>
              {([name, row]) => (
                <tr>
                  <th scope="row">{name}</th>
                  <td>{row.ms}</td>
                  <td>{row.peak}</td>
                  <td>{row.held}</td>
                </tr>
              )}
            </For>
          </tbody>
        </table>
      </div>
      <p>
        Log readers ran three times without CPU pinning. The slowest whole-file baseline ran once. Go and Rust
        finished sooner. The bounded Duoryn reader used less memory by rereading incomplete lines across
        windows and copying short IDs. This workload does not rely on exact-byte projection.
      </p>
      <p>
        When every line in a 64 MiB log was an error, the Duoryn chunk reader held{' '}
        {dense.log['Duoryn, pieces of the file'].held} MiB for 568,064 IDs. Rust held{' '}
        {dense.log['Rust, line by line'].held} MiB and completed the scan faster.
      </p>
      <p>
        Inspect the <a href="/data/development.json">paired run with Zig and Python</a> and the{' '}
        <a href="/data/development-many.json">high error rate run</a>. Each file includes compiler digests and
        timings. See the{' '}
        <a href="https://github.com/duoryn/benchmarks/tree/cc5d8e6c8f21a11b2faf4e91450a44217cf2eb63/benchmarks/everyday">
          programs and test runner
        </a>{' '}
        and the{' '}
        <a href="https://github.com/duoryn/duoryn/blob/6bf129d14195542a5c00bb4cb3a4354043b4a45f/examples/log-reader.duo">
          bounded reader source
        </a>{' '}
        used in this run.
      </p>
    </>
  )
}
export default function Benchmarks() {
  return (
    <div class="wrap inner">
      <Intro
        kicker="Benchmarks"
        title="Measured on real programs."
        intro={`Compare everyday programs and a log reader with two focused tests. The charts show the 0.4.0 release candidate on 18 December 2026. Results vary with workload and hardware.`}
      />
      <div class="cards">
        <Chart task="buffer" />
        <Chart task="arithmetic" />
      </div>
      <Comparison />
      <Motion client:load />
      <div class="guide bench">
        <Everyday />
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
          the results. In a{' '}
          <a href="/data/matched-development.json">separate run with matched page settings</a>, C took{' '}
          {matched.buffer.languages.C.median_ms} ms with the usual allocator and{' '}
          {matched.buffer.languages['C (matched huge pages)'].median_ms} ms with huge pages requested. The
          development build took {matched.buffer.languages['Duoryn 0.4'].median_ms} ms.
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
