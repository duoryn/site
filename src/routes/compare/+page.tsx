import '../../styles/tables.css'
import '../../styles/illustrations.css'
import '../../styles/figures.css'
import { Intro, Link } from '../../components/Common'
import { Comparison } from '../../components/Comparison'
import { Layers, Mistakes } from '../../components/Differences'
import { ServiceChart } from '../../components/Bench'
import { Motion } from '../../components/Motion'
import { metadata } from '../../lib/site'
import { goesOn, mistakes } from '../../lib/mistakes'
import document from '../../generated/comparison.json'

export const head = metadata(
  '/compare',
  'Duoryn, C, C++, Rust and Zig compared — Safety, speed and tools',
  'See when Duoryn is the better choice and when C, C++, Rust or Zig is. Compare fifteen typical mistakes, how the five work inside and what comes with each.',
)
type Part = keyof typeof document.parts
// These chapters are the comparison of the release itself. The figures are drawn from the same measurements.
const Text = (p: { part: Part }) => <div class="prose" innerHTML={document.parts[p.part]} />

export default function Compare() {
  return (
    <div class="wrap inner compare">
      <Intro kicker="Compare" title="Duoryn, C, C++, Rust and Zig" intro={document.lead} />
      <nav class="jump-links" aria-label="Chapters">
        <a href="#choose">When to choose which</a>
        <a href="#what-happens-to-a-mistake">Mistakes</a>
        <a href="#how-the-five-work-inside">Architecture</a>
        <a href="#memory">Memory</a>
        <a href="#what-comes-with-the-toolchain">Toolchain</a>
        <a href="#performance">Performance</a>
        <a href="#what-duoryn-does-not-have">What is missing</a>
        <a href="#duoryn-as-the-target-of-another-compiler">As a target</a>
      </nav>
      <section class="guide" id="choose">
        <h2>When to choose which</h2>
        <div class="prose" innerHTML={document.start} />
      </section>
      <section class="guide" id="what-happens-to-a-mistake">
        <h2>What happens to a mistake</h2>
        <p>
          Of {mistakes.length} programs with one mistake each, {goesOn('Duoryn')} go on without an error in
          Duoryn, {goesOn('Zig')} in Zig, {goesOn('Rust')} in Rust, {goesOn('C++')} in C++ and {goesOn('C')}{' '}
          in C.
        </p>
        <Mistakes />
        <p>
          <Link href="/compare/mistakes" text="See all programs and what each compiler says" />
        </p>
      </section>
      <section class="guide" id="how-the-five-work-inside">
        <h2>How the five work inside</h2>
        <p>
          The languages differ in who releases memory, how requests are kept apart and how much stands between
          your code and the operating system.
        </p>
        <Layers />
        <Text part="How the five work inside" />
      </section>
      <section class="guide" id="memory">
        <h2>One buffer, five languages</h2>
        <p>
          Follow a buffer of 64 MiB through the same task. The five programs do the same work and print the
          same number. They differ in who gives the buffer back.
        </p>
        <Comparison />
      </section>
      <section class="guide" id="what-comes-with-the-toolchain">
        <h2>What comes with the toolchain</h2>
        <Text part="What comes with the toolchain" />
      </section>
      <section class="guide" id="performance">
        <h2>Speed, memory and builds</h2>
        <p>
          Under load a small service in Duoryn answers more requests than one in C++ with Drogon, in Zig with
          httpz or in Rust with axum. Its slowest answers come sooner, and it needs less memory with many
          clients. nginx answers more on open connections. Over eight small programs it is as fast as C. With
          decimals in records the others are up to 1.7 times as fast.
        </p>
        <ServiceChart />
        <p>
          <Link href="/benchmarks" text="See all measurements and how they were made" />
        </p>
      </section>
      <section class="guide" id="what-duoryn-does-not-have">
        <h2>What Duoryn does not have</h2>
        <Text part="What Duoryn does not have" />
      </section>
      <section class="guide" id="duoryn-as-the-target-of-another-compiler">
        <h2>Duoryn as the target of another compiler</h2>
        <Text part="Duoryn as the target of another compiler" />
      </section>
      <Motion client:load />
    </div>
  )
}
