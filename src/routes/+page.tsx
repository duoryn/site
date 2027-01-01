import '../styles/home.css'
import '../styles/illustrations.css'
import '../styles/figures.css'
import {
  appWindow,
  archive,
  arrowRight,
  arrowUpRight,
  badgeCheck,
  route,
  table,
  bot,
  braces,
  calendarClock,
  chartLine,
  chevronRight,
  cpu,
  database,
  download,
  fileCode,
  flaskConical,
  hardDrive,
  keyRound,
  layers,
  listOrdered,
  lock,
  mail,
  messageCircle,
  penLine,
  percent,
  plug,
  radio,
  regex,
  server,
  terminal,
  waypoints,
  zap,
} from '@prismora/icons'
import { For } from 'fyrqo'
import { CodeBox, Start, Try, Link, Icon } from '../components/Common'
import { Illustration, Showcase } from '../components/Memory'
import { Walkthrough } from '../components/Walkthrough'
import { ServiceChart } from '../components/Bench'
import { Layers, Mistakes } from '../components/Differences'
import { Motion } from '../components/Motion'
import { Features, Reads } from '../components/Features'
import { goesOn, mistakes, warned } from '../lib/mistakes'
import { decimal, headline, measuredWith } from '../lib/results'
import { metadata } from '../lib/site'
import release from '../generated/release.json'
import desktop from '../generated/desktop.json'

export const head = metadata(
  '/',
  'Duoryn — A small, safe language for services and tools on Linux',
  'Duoryn is a typed, memory-safe programming language with copy on write and without a garbage collector. Write fast programs that build in 0.02 seconds.',
)

// What a service finds in the one file of the toolchain.
const included = [
  [
    server,
    'HTTP server',
    'Routes, streams and uploads of any size, with HTTP/2, TLS 1.3 and a deadline for every request.',
    '/docs/libraries/http',
  ],
  [
    braces,
    'JSON to records',
    'Checked against your types. An error names the exact place.',
    '/docs/functions/json',
  ],
  [
    hardDrive,
    'A store in one file',
    'Atomic writes that survive a crash, also with several workers.',
    '/docs/functions/store',
  ],
  [
    database,
    'PostgreSQL',
    'Queries with parameters, records as rows and transactions.',
    '/docs/libraries/postgres',
  ],
  [
    percent,
    'Exact amounts',
    'Decimals of any size, seven ways to round, and shares that lose no cent.',
    '/docs/libraries/decimal',
  ],
  [
    plug,
    'Calls from JavaScript',
    'A library for browsers, Workers, Node.js, Bun and Deno, with types.',
    '/docs/tools/javascript',
  ],
  [
    table,
    'MySQL and MariaDB',
    'The same functions as for PostgreSQL, with records as rows and transactions.',
    '/docs/libraries/mysql',
  ],
  [zap, 'Redis', 'Every command, many at once, and messages between programs.', '/docs/libraries/redis'],
  [
    messageCircle,
    'WebSocket',
    'Messages to one client or to all, across every worker.',
    '/docs/libraries/http#sendSocket',
  ],
  [
    route,
    'Passing requests on',
    'Some paths answered here, the rest by another server in any language.',
    '/docs/libraries/proxy',
  ],
  [
    lock,
    'HTTP client',
    'HTTP/2 and TLS with checked certificates, and many requests at once.',
    '/docs/libraries/client',
  ],
  [
    waypoints,
    'gRPC',
    'Services from a .proto file, with streams in both directions.',
    '/docs/libraries/grpc',
  ],
  [
    listOrdered,
    'Kafka',
    'Records to and from a cluster, and groups that share the work.',
    '/docs/libraries/kafka',
  ],
  [radio, 'MQTT', 'Messages with devices, in versions 5 and 3.1.1.', '/docs/libraries/mqtt'],
  [
    badgeCheck,
    'Certificates of your own',
    'For a test, for your services, or as a request to a public authority.',
    '/docs/libraries/certificates',
  ],
  [
    keyRound,
    'Keys and signatures',
    'Ed25519, P-256 and RSA, and ML-KEM and ML-DSA against quantum computers.',
    '/docs/libraries/crypto',
  ],
  [mail, 'Mail', 'Messages with HTML and attachments over SMTP.', '/docs/libraries/mail'],
  [archive, 'Object stores', 'Files in every store that speaks the S3 protocol.', '/docs/libraries/s3'],
  [
    calendarClock,
    'Jobs and schedules',
    'Background work with retries and cron times in any zone.',
    '/docs/libraries/jobs',
  ],
  [
    hardDrive,
    'Your own data files',
    'Files that stay open, shared memory and numbers in place, for databases and indexes.',
    '/docs/functions/files#your-own-data-files',
  ],
  [
    appWindow,
    'Windows on the desktop',
    'Controls, tables, menus and themes, with letters of every script.',
    '/docs/libraries/controls',
  ],
  [
    download,
    'Files that install it',
    'A .deb, .rpm or archive for Linux, and a ZIP or a setup for Windows.',
    '/docs/tools/install-files',
  ],
  [
    cpu,
    'Without a system',
    'The same language for a kernel of your own, started from a disk or in QEMU.',
    '/docs/functions/machine',
  ],
  [
    layers,
    'Your own protocol',
    'One process for hundreds of connections, on a port or a local socket.',
    '/docs/functions/connections',
  ],
  [
    chartLine,
    'Metrics and logs',
    'Counters and durations for Prometheus, one log line per request.',
    '/docs/libraries/metrics',
  ],
  [
    regex,
    'Patterns',
    'Regular expressions whose time grows with the text, never beyond.',
    '/docs/libraries/pattern',
  ],
  [flaskConical, 'Tests', 'Each one runs alone and gets a folder of its own.', '/docs/syntax/tests'],
  [
    penLine,
    'Editor support',
    'Errors while you type, completion and renaming in VS Code, Neovim and Helix.',
    '/docs/tools/editor',
  ],
  [bot, 'Its own manual', 'duoryn guide prints what a person or an assistant has to know.', '/ai'],
] as const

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
              Duoryn is a general-purpose, memory-safe programming language. Copies share their memory until
              one of them changes. There is no garbage collector, a build takes 0.02 seconds, and you get one
              small, fast program.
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
        <section class="key-figures" aria-label="Duoryn in numbers">
          <div>
            <p>
              <strong>{goesOn('Duoryn')}</strong> of{' '}
              <a href="#mistakes">{mistakes.length} typical mistakes</a> <span>go on without an error.</span>
            </p>
            <dl>
              <For each={['Zig', 'Rust', 'C++', 'C'] as const}>
                {(language) => (
                  <div>
                    <dt>{language}</dt>
                    <dd>{goesOn(language)}</dd>
                  </div>
                )}
              </For>
            </dl>
          </div>
          <For each={headline}>
            {({ value, unit, text, others }) => (
              <div>
                <p>
                  <strong>{value}</strong> {unit} <span>{text}</span>
                </p>
                <dl>
                  <For each={others}>
                    {([name, number]) => (
                      <div>
                        <dt>{name}</dt>
                        <dd>{number}</dd>
                      </div>
                    )}
                  </For>
                </dl>
              </div>
            )}
          </For>
          <p class="measured">{measuredWith}</p>
        </section>
        <Showcase />
        <Walkthrough client:load />
        <section class="feature" id="mistakes" aria-labelledby="mistakes-title">
          <p class="eyebrow">Safety</p>
          <h2 id="mistakes-title">Mistakes come to light.</h2>
          <p>
            People and assistants forget a case, mix up two names or ignore an error. Duoryn refuses such a
            program or stops it at the line. In a server only that one request fails. Of the same programs{' '}
            {goesOn('Zig')} go on in Zig, {goesOn('Rust')} in Rust, where the compiler warns about{' '}
            {warned('Rust')} of them, {goesOn('C++')} in C++ and {goesOn('C')} in C.
          </p>
          <Mistakes />
          <Link href="/compare/mistakes" text="See all programs and what each compiler says" />
        </section>
        <section class="feature two" id="copy-on-write" aria-labelledby="copy-on-write-title">
          <div>
            <p class="eyebrow">Memory model</p>
            <h2 id="copy-on-write-title">Copy on write, everywhere.</h2>
            <p>
              Every variable has a value of its own. Give a list, a text or 64 MiB of bytes to as many
              variables and functions as you like: they all share the same memory. Only the one that changes
              something gets a copy. So nobody can change a value behind your back, and you write no
              references, no lifetimes and no <code>free</code>.
            </p>
            <Link href="/docs/overview#what-happens-when-data-changes" text="See what a change copies" />
          </div>
          <div class="principles">
            <article>
              <Icon i={layers} />
              <div>
                <h3>A copy shares</h3>
                <p>
                  <code>let part = input.slice(0, 32 * 1024 * 1024)</code> takes 32 MiB and copies 0 bytes.
                </p>
              </div>
            </article>
            <article>
              <Icon i={penLine} />
              <div>
                <h3>A change copies what it needs</h3>
                <p>
                  <code>input[4097] = 66</code> then copies one page of 4 KiB. <code>part</code> still has the
                  old byte.
                </p>
              </div>
            </article>
            <article>
              <Icon i={zap} />
              <div>
                <h3>One owner, no copy</h3>
                <p>
                  When nobody else reads the value any more, the change happens in place. The compiler finds
                  the last use by itself.
                </p>
              </div>
            </article>
          </div>
        </section>
        <section class="feature two">
          <div>
            <p class="eyebrow">Memory</p>
            <h2>What stays after a scan?</h2>
            <p>
              Each program scans the same 64 MiB packet. Only the next read changes. See how much of the
              packet Duoryn kept in each <a href="/data/examples.json">recorded run</a>.
            </p>
            <Reads />
            <Link href="/docs/overview" text="See how Duoryn works" />
          </div>
          <div class="principles">
            <article>
              <Icon i={layers} />
              <div>
                <h3>Released after the last use</h3>
                <p>
                  The compiler sees what is read next and gives the rest back. Nothing pauses your program.
                </p>
              </div>
            </article>
            <article>
              <Icon i={fileCode} />
              <div>
                <h3>Limits that are checked</h3>
                <p>
                  <code>retains packet &lt;= 2B</code> turns a change that would keep more into an error of
                  the compiler.
                </p>
              </div>
            </article>
            <article>
              <Icon i={terminal} />
              <div>
                <h3>Every decision explained</h3>
                <p>
                  <code>duoryn explain --memory</code> says what stays and why. <code>duoryn simulate</code>{' '}
                  counts it while the program runs.
                </p>
              </div>
            </article>
          </div>
        </section>
        <Features />
        <section class="feature two desktop" id="desktop" aria-labelledby="desktop-title">
          <div>
            <p class="eyebrow">Desktop</p>
            <h2 id="desktop-title">Windows, in the same language.</h2>
            <p>
              Buttons, fields, lists, tables, menus and dialogs come with the compiler, without a toolkit to
              install. This is the whole program. Built on Linux, it runs on Linux and Windows as one file.
            </p>
            <img
              class="in-light"
              src="/tasks-light.png"
              width="420"
              height="320"
              loading="lazy"
              alt="A window with a field, a button, four tasks to tick and a bar that shows that half of them are done"
            />
            <img
              class="in-dark"
              src="/tasks-dark.png"
              width="420"
              height="320"
              loading="lazy"
              alt="The same window with dark colors"
            />
            <Link href="/docs/libraries/ui" text="Open your first window" />
          </div>
          <CodeBox name="tasks.duo" code={desktop.code} label="A list of things to do in a window" />
        </section>
        <section class="feature two performance" id="performance">
          <div>
            <p class="eyebrow">Performance</p>
            <h2>Fast answers, little memory.</h2>
            <p>
              The same small JSON service on five servers, each with the same four processors. Duoryn answers
              evenly, because each worker has its own memory and waits for nobody. nginx answers more requests
              on open connections. Small programs run as fast as in C, and everyday work as fast as in Rust.
            </p>
            <Link href="/benchmarks" text="See all measurements" />
          </div>
          <ServiceChart />
        </section>
        <section class="feature" id="features" aria-labelledby="features-title">
          <p class="eyebrow">Toolchain</p>
          <h2 id="features-title">All of it in one file.</h2>
          <p>
            The compiler is one file of {decimal(release.compilerBytes / 1e6)} MB. It has what everyday
            programs need, without packages to choose, load and keep up to date.
          </p>
          <ul class="included">
            <For each={included}>
              {([icon, title, text, href]) => (
                <li>
                  <Icon i={icon} />
                  <h3>
                    <a href={href}>{title}</a>
                  </h3>
                  <p>{text}</p>
                </li>
              )}
            </For>
          </ul>
        </section>
        <section class="feature" id="architecture" aria-labelledby="architecture-title">
          <p class="eyebrow">Architecture</p>
          <h2 id="architecture-title">A short way to the kernel.</h2>
          <p>
            A finished program is one file that calls Linux directly. Each request runs in a process with
            memory of its own, so a mistake in one of them cannot harm the others.
          </p>
          <Layers />
          <Link href="/docs/architecture" text="Look inside the compiler" />
        </section>
        <Motion client:load />
        <section class="finish two">
          <div>
            <h2>Write your first service.</h2>
            <div class="cta">
              <a class="pm-button btn primary" href="/docs/service">
                Build it in seven steps <Icon i={arrowRight} />
              </a>
              <a class="pm-button btn secondary" href="/docs/learn">
                Learn the language
              </a>
            </div>
          </div>
          <a class="ai-link" href="/ai">
            <Icon i={bot} />
            <span>
              Working with an AI assistant?<small>Give it the short guide and checked examples.</small>
            </span>
            <Icon i={arrowUpRight} />
          </a>
        </section>
      </div>
    </div>
  )
}
