import { For } from 'fyrqo'
import { rotateCcw } from '@prismora/icons'
import { Icon, Link } from './Common'
import type { Sample } from '../lib/site'
import records from '../../release/examples.json'

const retained = new Map([
  [0, ['0 bytes', 'The length is stored separately. All the payload can go.']],
  [1, ['1 byte', 'Only the first position will be read again.']],
  [2, ['2 bytes', 'The first and last bytes keep their original indexes.']],
  [
    67108864,
    ['64 MiB', 'The compiler cannot prove which byte i will select. Every position stays available.'],
  ],
])

export function Reads() {
  return (
    <figure class="reads" id="reads" data-live="2">
      <figcaption>Next read after the checksum</figcaption>
      <div class="read-options" hidden role="group" aria-label="Choose the next read">
        <For each={records.readCases}>
          {({ liveBytes, label }) => (
            <button data-bytes={String(liveBytes)} aria-pressed={liveBytes === 2 ? 'true' : 'false'}>
              {label}
            </button>
          )}
        </For>
      </div>
      <div class="read-strip" aria-hidden="true">
        <For each={Array.from({ length: 24 }, (_, i) => i)}>{(i) => <i style={`--position:${i}`} />}</For>
      </div>
      <div aria-live="polite" aria-atomic="true">
        <For each={records.readCases}>
          {({ liveBytes, expression }) => (
            <div data-outcome={String(liveBytes)} hidden={liveBytes !== 2}>
              <code>{expression}</code>
              <p>
                Live payload <strong>{retained.get(liveBytes)![0]}</strong>
              </p>
              <p>{retained.get(liveBytes)![1]}</p>
            </div>
          )}
        </For>
      </div>
    </figure>
  )
}

const scenes = [
  [
    'blocks',
    'Snapshots',
    'Write 66 into the original buffer. Both snapshots still read 65. The write copies one shared 4 KiB page.',
  ],
  [
    'retention',
    'Return contracts',
    'A function takes 16 bytes from a 64 MiB packet. The compiler checks the return limit and the runtime releases the rest.',
  ],
  [
    'results',
    'Lists and results',
    'Correct a score from 98 to 89 without changing the original list. An empty list returns a reason the caller can handle.',
  ],
  [
    'ai',
    'AI inference',
    'The weighted sum is 4.5. Add a bias of −0.5 and apply ReLU to get 4. The prediction function runs without allocating.',
  ],
] as const satisfies readonly (readonly [Sample, string, string])[]

function Wire(p: { d: string }) {
  return (
    <g fill="none">
      <path d={p.d} class="wire" />
      <path d={p.d} class="signal" pathLength="1" />
    </g>
  )
}
function Node(p: { x: number; y: number; w: number; label: string; result?: boolean }) {
  return (
    <g transform={`translate(${p.x} ${p.y})`} class={p.result ? 'terminal-node' : 'source-node'}>
      <rect width={String(p.w)} height="38" y="-19" rx="8" />
      <text x={String(p.w / 2)} y="6">
        {p.label}
      </text>
    </g>
  )
}
function Diagram(p: { sample: (typeof scenes)[number][0] }) {
  return (
    <svg class="diagram" viewBox="0 0 440 180" aria-hidden="true" fill="none">
      {p.sample === 'blocks' && (
        <>
          <Wire d="M124 90H166Q180 90 180 76V48Q180 34 194 34H263M180 90H263M166 90Q180 90 180 104V132Q180 146 194 146H263" />
          <Node x={14} y={90} w={110} label="byte 65" />
          <Node x={263} y={34} w={163} label="input → 66" result />
          <Node x={263} y={90} w={163} label="aligned → 65" />
          <Node x={263} y={146} w={163} label="shifted → 65" />
        </>
      )}
      {p.sample === 'retention' && (
        <>
          <Wire d="M132 90H315" />
          <For each={Array.from({ length: 48 }, (_, i) => i)}>
            {(i) => (
              <rect
                class="packet-cell"
                x={String(14 + (i % 8) * 15)}
                y={String(42 + Math.floor(i / 8) * 15)}
                width="11"
                height="11"
                rx="2"
              />
            )}
          </For>
          <Node x={159} y={90} w={117} label="take(16)" />
          <g class="terminal-node">
            <For each={Array.from({ length: 16 }, (_, i) => i)}>
              {(i) => (
                <rect
                  x={String(315 + (i % 8) * 14)}
                  y={String(78 + Math.floor(i / 8) * 14)}
                  width="10"
                  height="10"
                  rx="2"
                />
              )}
            </For>
            <text x="369" y="156">
              16 B
            </text>
          </g>
          <text x="72" y="156">
            64 MiB
          </text>
        </>
      )}
      {p.sample === 'results' && (
        <>
          <Wire d="M136 55H178M282 55H323M136 126H178" />
          <Node x={14} y={55} w={122} label="[72, 98]" />
          <Node x={178} y={55} w={104} label="[72, 89]" />
          <Node x={323} y={55} w={103} label="Ok(89)" result />
          <Node x={14} y={126} w={122} label="[]" />
          <Node x={178} y={126} w={248} label={'Err("No scores yet")'} result />
        </>
      )}
      {p.sample === 'ai' && (
        <>
          <Wire d="M133 34C188 34 154 90 206 90M133 90H206M133 146C188 146 154 90 206 90M276 90H321" />
          <Node x={14} y={34} w={119} label="1 × 0.5" />
          <Node x={14} y={90} w={119} label="2 × −1" />
          <Node x={14} y={146} w={119} label="3 × 2" />
          <Node x={206} y={90} w={70} label="4.5" />
          <text x="241" y="51">
            sum
          </text>
          <text x="350" y="51">
            −0.5
          </text>
          <Node x={321} y={90} w={105} label="ReLU" result />
          <text x="373" y="150" class="prediction">
            4
          </text>
        </>
      )}
    </svg>
  )
}

export function Features() {
  return (
    <section class="feature" id="language" aria-labelledby="language-title">
      <p class="eyebrow">Language features</p>
      <h2 id="language-title">Follow the data.</h2>
      <div class="feature-demos">
        <For each={scenes}>
          {([key, title, note]) => (
            <article data-scene={key}>
              <div class="scene-heading">
                <h3>{title}</h3>
                <button class="scene-replay icon-button" aria-label={'Replay ' + title} title="Replay" hidden>
                  <Icon i={rotateCcw} />
                </button>
              </div>
              <Diagram sample={key} />
              <p>{note}</p>
              <Link href={'/playground?example=' + key} text="Open in playground" />
            </article>
          )}
        </For>
      </div>
    </section>
  )
}
