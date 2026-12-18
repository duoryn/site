import { arrowRight, chevronRight, cpu, fileCode, layers, terminal, bot, arrowUpRight } from '@prismora/icons'
import { Start, Try, Link, Icon } from '../components/Common'
import { Illustration, Showcase, Walkthrough } from '../components/Memory'
import { Chart, trials } from '../components/Bench'
import { metadata } from '../lib/site'
import release from '../generated/release.json'

export const head = metadata(
  '/',
  'Duoryn — A self-hosted programming language',
  'Build native Linux applications in Duoryn. Explore how future reads guide memory reclamation, try live code, and inspect measured performance.',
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
            <h2>
              One scan.
              <br />
              Two bytes left.
            </h2>
            <p>
              The packet keeps its original length and indexes. After the checksum, Duoryn can prove the
              program will only read the first and last bytes. It releases the rest of the payload.
            </p>
            <Link href="/docs#memory" text="Read the memory guide" />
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
        <section class="feature two performance">
          <div>
            <p class="eyebrow">Performance</p>
            <h2>See the numbers.</h2>
            <p>
              Each bar shows the median of {trials} runs on the same Linux CPU core. Each program fills a 64
              MiB buffer, reads one byte per page and keeps a 16-byte prefix.
            </p>
            <Link href="/benchmarks" text="Compare all measurements" />
          </div>
          <Chart task="buffer" />
        </section>
        <section class="feature native">
          <p class="eyebrow">Self-hosted toolchain</p>
          <h2>Built in Duoryn.</h2>
          <p>
            The compiler, code generator, standard library and runtime are written in Duoryn. Native
            applications include the runtime functions they use and call Linux directly.
          </p>
          <div class="pipeline">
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
              Native program <small>Linux x86-64</small>
            </span>
          </div>
          <Link href="/docs#architecture" text="Explore the compiler" />
        </section>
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
