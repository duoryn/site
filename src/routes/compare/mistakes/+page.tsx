import { For } from 'fyrqo'
import { arrowUpRight } from '@prismora/icons'
import { Icon, Intro, Link } from '../../../components/Common'
import { Mistakes, Verdict } from '../../../components/Differences'
import { codeHtml } from '../../../lib/code'
import { mistakes, type Mistake } from '../../../lib/mistakes'
import { languages, type Compared } from '../../../lib/results'
import { benchmarkSource, metadata } from '../../../lib/site'
import '../../../styles/tables.css'
import '../../../styles/figures.css'

export const head = metadata(
  '/compare/mistakes',
  'Fifteen mistakes in Duoryn, C, C++, Rust and Zig — Every program',
  'Read the same fifteen mistakes in Duoryn, C, C++, Rust and Zig, from integer overflow to a data race. See each program and what its compiler says about it.',
)

// The three that notice most stand side by side.
const order: Compared[] = ['Duoryn', 'Rust', 'Zig', 'C++', 'C']
const extensions: Record<Compared, string> = { Duoryn: 'duo', C: 'c', 'C++': 'cpp', Rust: 'rs', Zig: 'zig' }
const folder = benchmarkSource.replace('/tree/', '/blob/') + '/mistakes/'
const { versions } = languages.machine
const gcc = versions['C++'].split(' ').at(-1)
const settings: [Compared, string, string][] = [
  ['Duoryn', versions.Duoryn.split(' ')[1]!, 'duoryn build'],
  ['C', `GCC ${gcc}`, 'gcc -O2 -Wall -Wextra -Wno-unused-parameter'],
  ['C++', `GCC ${gcc}`, 'g++ -std=c++23 -O2 -Wall -Wextra -Wno-unused-parameter'],
  ['Rust', versions.Rust.split(' ')[1]!, 'rustc --edition=2024 -C opt-level=3'],
  ['Zig', versions.Zig, 'zig build-exe -O ReleaseSafe -mcpu=baseline'],
]
// Words between backquotes are code.
const Text = (p: { text: string }) => (
  <For each={p.text.split('`')}>{(part, i) => (i % 2 ? <code>{part}</code> : part)}</For>
)
const without: Partial<Record<string, string>> = {
  freed: 'Duoryn has no operation that gives memory back, so this program cannot be written.',
  threads: 'Duoryn has no memory that two threads share, so this program cannot be written.',
}

function Program(p: { of: Mistake; language: Compared }) {
  const program = p.of.programs[p.language]
  const file = `${p.of.id}.${extensions[p.language]}`
  return (
    <article class="case" data-primary={p.language === 'Duoryn' ? 'true' : 'false'}>
      <header>
        <h3>{p.language}</h3>
        <Verdict of={program} />
      </header>
      {program.code ? (
        <pre class="source">
          <code innerHTML={codeHtml(program.code)} />
        </pre>
      ) : (
        <p>{without[p.of.id]}</p>
      )}
      {program.code && (
        <dl>
          {program.compiler && (
            <div>
              <dt>The compiler says</dt>
              <dd>
                <code>{program.compiler}</code>
              </dd>
            </div>
          )}
          {program.output !== undefined && (
            <div>
              <dt>The program prints</dt>
              <dd>
                {program.output ? (
                  <code>{program.output}</code>
                ) : program.output === null ? (
                  'Bytes from memory that is no longer its own'
                ) : (
                  'An empty line'
                )}
              </dd>
            </div>
          )}
          {program.status !== undefined && (
            <div>
              <dt>The program ends</dt>
              <dd>{program.message ? <code>{program.message}</code> : 'Without a message'}</dd>
            </div>
          )}
        </dl>
      )}
      {program.code && (
        <a href={folder + file}>
          {file}
          <Icon i={arrowUpRight} />
        </a>
      )}
    </article>
  )
}

export default function Cases() {
  return (
    <div class="wrap inner">
      <Intro
        kicker="Compare"
        title="Fifteen mistakes in five languages"
        intro="Each program contains one mistake that people and assistants make. Here are all of them, with what the compiler says and what the program does."
      />
      <Mistakes />
      <section class="guide" id="how">
        <h2>How we tested</h2>
        <p>
          These are usual options for a finished program. Where another option or another way to write it
          helps, the text says so. We tried the options with the same program.
        </p>
        <div class="table-wrap pm-table-wrap" tabindex="0" role="region" aria-label="Versions and options">
          <table class="pm-table">
            <thead>
              <tr>
                <th scope="col">Language</th>
                <th scope="col">Version</th>
                <th scope="col">Built with</th>
              </tr>
            </thead>
            <tbody>
              <For each={settings}>
                {([language, version, command]) => (
                  <tr>
                    <th scope="row">{language}</th>
                    <td>{version}</td>
                    <td>
                      <code>{command}</code>
                    </td>
                  </tr>
                )}
              </For>
            </tbody>
          </table>
        </div>
        <p>
          Is one of the programs unfair to your language?{' '}
          <a href="https://github.com/duoryn/benchmarks/issues">Tell us</a>, and we correct it.
        </p>
        <Link href={benchmarkSource} text="Get the programs and the script" diagonal />
      </section>
      <For each={mistakes}>
        {(mistake) => (
          <section class="guide cases" id={mistake.id}>
            <h2>{mistake.name}</h2>
            <p>
              {mistake.about}
              {mistake.values.length > 0 && (
                <>
                  {' '}
                  It is started with <code>{mistake.values.join(' ')}</code>.
                </>
              )}
            </p>
            <div class="case-row" tabindex="0" role="region" aria-label={`${mistake.name}: five programs`}>
              <For each={order}>{(language) => <Program of={mistake} language={language} />}</For>
            </div>
            <p>
              <strong>In the other languages: </strong>
              <Text text={mistake.elsewhere} />
            </p>
          </section>
        )}
      </For>
    </div>
  )
}
