import { For } from 'fyrqo'
import { alertTriangle, check, x, zap } from '@prismora/icons'
import { Icon } from './Common'
import { goesOn, mistakes, type Mistake } from '../lib/mistakes'
import { compared, decimal, languages, type Compared } from '../lib/results'

const signs = { caught: check, warned: alertTriangle, crash: zap, missed: x }
const key = [
  ['caught', 'Refused, stopped or not possible'],
  ['warned', 'Only a warning'],
  ['crash', 'Crash without a message'],
  ['missed', 'Goes on, and nobody notices'],
] as const

// What became of a program. On a phone only the sign is visible.
export function Verdict(p: { of: Mistake['programs'][Compared] }) {
  return (
    <span class="verdict" data-outcome={p.of.outcome}>
      <Icon i={signs[p.of.outcome]} />
      <span>{p.of.verdict}</span>
    </span>
  )
}

// Fifteen mistakes by name. Each one leads to its programs.
export function Mistakes() {
  return (
    <figure class="mistakes">
      <figcaption>
        What becomes of {mistakes.length} typical mistakes
        <span>One small program for each, in every language. Choose a mistake to see the code.</span>
      </figcaption>
      <table>
        <thead>
          <tr>
            <th scope="col">Mistake</th>
            <For each={compared}>{(language) => <th scope="col">{language}</th>}</For>
          </tr>
        </thead>
        <tbody>
          <For each={mistakes}>
            {({ id, name, programs }) => (
              <tr class="mistake-row">
                <th scope="row">
                  <a href={'/compare/mistakes#' + id}>{name}</a>
                </th>
                <For each={compared}>
                  {(language) => (
                    <td>
                      <Verdict of={programs[language]} />
                    </td>
                  )}
                </For>
              </tr>
            )}
          </For>
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">Go on without an error</th>
            <For each={compared}>{(language) => <td>{goesOn(language)}</td>}</For>
          </tr>
        </tfoot>
      </table>
      <div class="mistake-key">
        <For each={key}>
          {([outcome, text]) => (
            <span>
              <span class="verdict" data-outcome={outcome}>
                <Icon i={signs[outcome]} />
              </span>
              {text}
            </span>
          )}
        </For>
      </div>
      <p>
        We chose the list, so it favors what Duoryn was made for. C and C++ are built with{' '}
        <code>-Wall -Wextra</code>, Rust as a release and Zig with its checks. A wrong formula, an endless
        loop or a list that grows forever go unnoticed in all five.
      </p>
    </figure>
  )
}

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
