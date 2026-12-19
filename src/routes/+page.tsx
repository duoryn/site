import '../styles/home.css'
import '../styles/illustrations.css'
import { arrowRight, chevronRight, cpu, fileCode, layers, terminal, bot, arrowUpRight } from '@prismora/icons'
import { Start, Try, Link, Icon } from '../components/Common'
import { Illustration, Showcase, Walkthrough } from '../components/Memory'
import { Chart, trials } from '../components/Bench'
import { Comparison } from '../components/Comparison'
import { Motion } from '../components/Motion'
import { Features, Reads } from '../components/Features'
import { metadata } from '../lib/site'
import release from '../generated/release.json'

export const head = metadata(
  '/',
  'Duoryn — A general-purpose programming language',
  'Duoryn compiles to native code and frees memory based on what your program reads next. Explore the language, edit examples and compare benchmarks.',
)
export default function Home() {
  return (
    <div class="home" data-stage="1">
      <div class="hero">
        <div class="wrap hero-inner">
          <div class="hero-copy">
            <a class="release" href="/get-started#download">
              <i />
              Duoryn v{release.version}
              <span>Experimental</span>
              <Icon i={chevronRight} />
            </a>
            <h1>
              Keep only
              <br />
              <span>what you need.</span>
            </h1>
            <p class="lead">
              Duoryn is a self-hosted programming language that compiles to native code and frees memory based
              on what your program reads next.
            </p>
            <div class="cta">
              <Start />
              <Try />
            </div>
          </div>
          <Illustration />
        </div>
      </div>
      <div class="wrap">
        <Showcase />
        <Walkthrough client:load />
        <section class="feature two">
          <div>
            <p class="eyebrow">Memory management</p>
            <h2>What stays after a scan?</h2>
            <p>
              Each program scans the same 64 MiB packet. Only the next read changes. See how much payload
              Duoryn kept in each <a href="/data/examples.json">measured run</a>.
            </p>
            <Reads />
            <Link href="/docs#overview" text="See how Duoryn works" />
          </div>
          <div class="principles">
            <article>
              <Icon i={layers} />
              <div>
                <h3>Automatic reclamation</h3>
                <p>Future reads determine what stays live. An unknown index keeps the full view.</p>
              </div>
            </article>
            <article>
              <Icon i={fileCode} />
              <div>
                <h3>Checked limits</h3>
                <p>
                  Add <code>retains packet &lt;= 2B</code> to catch changes that would exceed the limit at
                  compile time.
                </p>
              </div>
            </article>
            <article>
              <Icon i={terminal} />
              <div>
                <h3>Explain each decision</h3>
                <p>
                  Inspect the compiler’s reasoning with <code>explain --memory</code>. Use{' '}
                  <code>simulate</code> to measure actual allocations.
                </p>
              </div>
            </article>
          </div>
        </section>
        <Comparison />
        <section class="feature two performance">
          <div>
            <p class="eyebrow">Performance</p>
            <h2>See the numbers.</h2>
            <p>
              Compare the median of {trials} runs on the same CPU core, peak resident memory, build time and
              executable size. The chart uses the 16-byte prefix benchmark.
            </p>
            <Link href="/benchmarks" text="Compare all measurements" />
          </div>
          <Chart task="buffer" />
        </section>
        <Features />
        <section class="feature native">
          <p class="eyebrow">Self-hosted toolchain</p>
          <h2>Built in Duoryn.</h2>
          <p>
            The compiler, code generator, standard library and runtime are written in Duoryn. Native
            applications include the runtime functions they use and call the operating system directly.
          </p>
          <div class="pipeline" data-scene="compiler">
            <span>
              <Icon i={fileCode} />
              Source <small>.duo</small>
            </span>
            <Icon i={arrowRight} />
            <span>
              <Icon i={terminal} />
              Compiler <small>duoryn build</small>
            </span>
            <Icon i={arrowRight} />
            <span>
              <Icon i={cpu} />
              Native program <small>Machine code</small>
            </span>
          </div>
          <Link href="/docs#architecture" text="Explore the compiler" />
        </section>
        <Motion client:load />
        <section class="finish two">
          <div>
            <h2>Write your first program.</h2>
            <div class="cta">
              <Start />
              <Try />
            </div>
          </div>
          <a class="ai-link" href="/ai">
            <Icon i={bot} />
            <span>
              Working with an AI assistant?<small>Get the language reference and verified examples.</small>
            </span>
            <Icon i={arrowUpRight} />
          </a>
        </section>
      </div>
    </div>
  )
}
