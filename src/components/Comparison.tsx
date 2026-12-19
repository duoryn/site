import { For } from 'fyrqo'
import { play, pause } from '@prismora/icons'
import { Icon } from './Common'
import { benchmarkLanguages, benchmarkSource } from '../lib/site'
import results from '../../release/results.json'

const phases = [
  ['Fill', 'Each program fills a 64 MiB buffer with the byte value 65.'],
  ['Copy', 'The first 16 bytes are copied into a small, independent value.'],
  ['Read', 'The loop adds one byte per 4 KiB page. The large buffer stays live for all 16,384 reads.'],
  ['Release', 'After the loop, each program releases the buffer and adds the last byte of the saved prefix.'],
] as const

// Match the five programs in benchmarks/buffer. These are source-level operations.
const operations = {
  'Duoryn 0.4': [
    'Create a Bytes value',
    'take(16) copies the prefix',
    'Index the buffer in a while loop',
    'The compiler ends the buffer’s lifetime after its last use',
  ],
  C: [
    'Allocate with malloc and fill with memset',
    'Use memcpy to fill a local array',
    'Index the buffer in a for loop',
    'The program calls free explicitly',
  ],
  'C++': [
    'Construct a vector filled with 65',
    'Use copy_n to fill an array',
    'Index the vector in a for loop',
    'The vector’s destructor runs at scope exit',
  ],
  Rust: [
    'Create a vector of repeated bytes',
    'Convert a slice to a fixed array',
    'Step through the vector in 4 KiB strides',
    'The program calls drop on the vector',
  ],
  Zig: [
    'Allocate pages and fill with @memset',
    'Copy the first 16 bytes into an array',
    'Index the buffer in a while loop',
    'A deferred allocator.free runs at scope exit',
  ],
} satisfies Record<(typeof benchmarkLanguages)[number], [string, string, string, string]>

export function Comparison() {
  return (
    <section id="comparison" class="feature comparison" aria-labelledby="compare-title">
      <p class="eyebrow">Buffer lifetime</p>
      <h2 id="compare-title">One buffer, five languages.</h2>
      <p>
        Follow a 64 MiB buffer through the same task in five programs. Each keeps a 16-byte prefix and prints{' '}
        {results.buffer.output.toLocaleString('en-US')}.
      </p>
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
          <For each={benchmarkLanguages}>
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
                        {text}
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
          <span>16 B prefix</span>
          <small>Illustrative scale and timing</small>
        </div>
      </div>
      <p class="board-note">
        These steps follow the <a href={benchmarkSource + '/benchmarks/buffer'}>five buffer programs</a>.
        Optimizers may change the instructions. <a href="/data/examples.json">Duoryn’s trace</a> records 16
        bytes copied and zero live payload bytes after the final read.
      </p>
    </section>
  )
}
