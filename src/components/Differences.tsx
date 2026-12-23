import { For } from 'fyrqo'
import { check, x, zap } from '@prismora/icons'
import { Icon } from './Common'
import { compared, decimal, languages, mistakes, unnoticed, type Compared } from '../lib/results'

const signs = { caught: check, crash: zap, wrong: x }
const meaning = { caught: 'noticed', crash: 'crash', wrong: 'goes on with a wrong result' }

// Fifteen programs with one mistake each. A column is the same mistake everywhere.
export function Mistakes() {
  return (
    <figure class="mistakes">
      <figcaption>
        What becomes of {mistakes.length} typical mistakes
        <span>One small program for each. The same column is the same mistake.</span>
      </figcaption>
      <For each={compared}>
        {(language) => (
          <div class="mistake-row" data-primary={language === 'Duoryn' ? 'true' : 'false'}>
            <b>{language}</b>
            <div class="mistake-cells" role="img" aria-label={summary(language)}>
              <For each={mistakes}>
                {({ name, outcomes }) => (
                  <i data-outcome={outcomes[language]} title={`${name}: ${meaning[outcomes[language]]}`}>
                    <Icon i={signs[outcomes[language]]} />
                  </i>
                )}
              </For>
            </div>
            <span>{unnoticed(language)} go on</span>
          </div>
        )}
      </For>
      <div class="mistake-key">
        <span>
          <i data-outcome="caught">
            <Icon i={signs.caught} />
          </i>
          Refused or stopped
        </span>
        <span>
          <i data-outcome="crash">
            <Icon i={signs.crash} />
          </i>
          Crash
        </span>
        <span>
          <i data-outcome="wrong">
            <Icon i={signs.wrong} />
          </i>
          Goes on with a wrong result
        </span>
      </div>
    </figure>
  )
}
const summary = (language: Compared) =>
  `${language}: ${unnoticed(language)} of ${mistakes.length} mistakes go on with a wrong result`

const size = (bytes: number) => decimal(bytes / 1e6, bytes < 1e6 ? 2 : 1) + ' MB'
const { size: sizes } = languages.build
const machines: Record<
  Compared,
  { inside: string; system: string; file: string; shared: boolean; units: string; failure: string }
> = {
  Duoryn: {
    inside: 'Only the runtime functions it uses',
    system: '',
    file: size(sizes.Duoryn.bytes),
    shared: false,
    units: 'Processes',
    failure: 'Only the request fails. A new process takes its place.',
  },
  C: {
    inside: 'Start-up code',
    system: 'C library',
    file: '',
    shared: true,
    units: 'Threads',
    failure: 'It can end all of them, or damage their memory without a sign.',
  },
  'C++': {
    inside: 'Templates of the libraries it uses',
    system: 'C++ library and others',
    file: `${size(sizes['C++'].bytes)} and ${Math.round((sizes['C++']['with shared libraries'] - sizes['C++'].bytes) / 1e6)} MB of shared libraries`,
    shared: true,
    units: 'Threads',
    failure: 'An exception ends the request. A bad pointer can damage the memory of all.',
  },
  Rust: {
    inside: 'Standard library and an async runtime',
    system: 'C library',
    file: size(sizes.Rust.bytes),
    shared: true,
    units: 'Tasks on threads',
    failure: 'A panic ends the task. The compiler checks what tasks share.',
  },
  Zig: {
    inside: 'The parts of the standard library it uses',
    system: 'C library, if a library asks for it',
    file: size(sizes.Zig.bytes),
    shared: true,
    units: 'Threads',
    failure: 'An error ends the request. A failed check ends the server.',
  },
}

// From the source of a program down to the kernel, and what four requests share.
export function Layers() {
  return (
    <figure class="layers">
      <figcaption>
        One service, five constructions
        <span>
          What stands between your code and Linux, and what happens when one of four requests fails.
        </span>
      </figcaption>
      <div class="layer-grid">
        <For each={compared}>
          {(language) => {
            const machine = machines[language]
            return (
              <section class="layer-card" data-primary={language === 'Duoryn' ? 'true' : 'false'}>
                <h3>{language}</h3>
                <ol class="layer-stack">
                  <li class="own">Your code</li>
                  <li class="inside">{machine.inside}</li>
                  {machine.system ? (
                    <li class="system">{machine.system}</li>
                  ) : (
                    <li class="direct">Direct calls</li>
                  )}
                  <li class="kernel">Linux kernel</li>
                </ol>
                <p class="layer-file">
                  {machine.file ? `File of the service: ${machine.file}` : 'Depends on the program'}
                </p>
                <div class={machine.shared ? 'units shared' : 'units'} aria-hidden="true">
                  <For each={[0, 1, 2, 3]}>
                    {(i) => (
                      <i data-failed={i === 2 ? 'true' : 'false'}>
                        <Icon i={i === 2 ? x : check} />
                      </i>
                    )}
                  </For>
                </div>
                <p>
                  <strong>{machine.units}</strong>{' '}
                  {machine.shared ? 'with shared memory.' : 'with separate memory.'} {machine.failure}
                </p>
              </section>
            )
          }}
        </For>
      </div>
    </figure>
  )
}
