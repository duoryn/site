import { For } from 'fyrqo'
import { play, pause } from '@prismora/icons'
import { Icon } from './Common'
import { compared, type Compared } from '../lib/results'
import { benchmarkSource } from '../lib/site'

const phases = [
  ['Fill', 'Each program fills a 64 MiB buffer with the byte value 65.'],
  ['Copy', 'It copies the first 16 bytes into a small value of its own.'],
  ['Read', 'It reads one byte of every page. The large buffer has to stay for all 16,384 reads.'],
  ['Release', 'The loop is over, and only the 16 bytes are still needed. Who gives the buffer back?'],
] as const

// The programs are in benchmarks/buffer. These are the operations in their source.
const operations = {
  Duoryn: [
    'let data = bytes(n, 65)',
    'let prefix = data.take(16)',
    'sum += data[pos]',
    'The compiler releases the buffer after its last use. Nothing in the source says so.',
  ],
  C: [
    'memset(data, 65, n)',
    'memcpy(prefix, data, 16)',
    'sum += data[pos]',
    'The program calls free. Once too often or once too early is a fault that nobody sees.',
  ],
  'C++': [
    'std::vector<uint8_t> data(n, 65)',
    'std::copy_n(data.begin(), 16, …)',
    'sum += data[pos]',
    'The vector ends with its block. A reference that stays longer is a fault that nobody sees.',
  ],
  Rust: [
    'vec![65_u8; n]',
    'data[..16].try_into()',
    'sum += data[pos] as i64',
    'The owner ends with its block, or earlier with drop. The compiler checks both.',
  ],
  Zig: [
    '@memset(data, 65)',
    'prefix = data[0..16].*',
    'sum += data[pos]',
    'The program calls free, here with defer at the end of the block. Nobody checks a later use.',
  ],
} satisfies Record<Compared, [string, string, string, string]>

export function Comparison() {
  return (
    <div class="memory-board" data-phase="3">
      <div class="phase-controls" hidden>
        <div class="phase-choices" role="group" aria-label="Buffer operations">
          <For each={phases}>
            {([label], i) => (
              <button data-phase-index={String(i)} aria-pressed={i === 3 ? 'true' : 'false'}>
                {label}
              </button>
            )}
          </For>
        </div>
        <button class="mini play-phases">
          <Icon i={play} />
          <Icon i={pause} />
          <span>Replay</span>
        </button>
      </div>
      <div class="phase-caption">
        <For each={phases}>
          {([, text], i) => (
            <p data-at={String(i)} hidden={i !== 3}>
              {text}
            </p>
          )}
        </For>
      </div>
      <div class="buffer-rows">
        <For each={compared}>
          {(name) => (
            <div class="buffer-row">
              <strong>{name}</strong>
              <div class="buffer-map" aria-hidden="true">
                <span class="bulk">
                  <i />
                  <b />
                </span>
                <span class="prefix">
                  <i />
                </span>
              </div>
              <div class="operation">
                <For each={operations[name]}>
                  {(text, i) => (
                    <span data-at={String(i)} hidden={i !== 3}>
                      {i < 3 ? <code>{text}</code> : text}
                    </span>
                  )}
                </For>
              </div>
            </div>
          )}
        </For>
      </div>
      <div class="memory-key">
        <span>64 MiB buffer</span>
        <span>16 B copy</span>
        <small>
          Scale and time are not true to life.{' '}
          <a href={benchmarkSource + '/benchmarks/buffer'}>See the programs</a>
        </small>
      </div>
    </div>
  )
}
