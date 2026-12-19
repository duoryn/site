import { For, onMount } from 'fyrqo'
import {
  activity,
  chevronRight,
  rotateCcw,
  terminal,
  arrowUpRight,
  codeXml,
  brain,
  box,
  memoryStick,
} from '@prismora/icons'
import { titles, explanations } from '../lib/site'
import sources from '../generated/source.json'
import records from '../../release/examples.json'
import { Code, Icon, Copy } from './Common'

export function Illustration() {
  return (
    <figure
      class="art"
      aria-label="In the example, an entire 64 MiB buffer is scanned. Only two bytes remain live."
    >
      <div class="blueprint" />
      <For each={['floor', 'stream', 'retained', 'slab', 'bits']}>
        {(name) => (
          <img
            class={'plane ' + name}
            fetchpriority={name === 'floor' ? 'high' : 'auto'}
            width="760"
            height="580"
            src={`/generated/${name}.svg`}
            alt=""
          />
        )}
      </For>
      <svg class="leaders" viewBox="0 0 760 580" fill="none" aria-hidden="true">
        <path d="M70 103H150L207 160" stroke="#78afff" />
        <circle cx="207" cy="160" r="4" fill="#87baff" />
        <path d="M458 383H536L578 351H700" stroke="#45e8c0" />
        <circle cx="458" cy="383" r="4" fill="#7dffe2" />
      </svg>
      <div class="callout original">64 MiB</div>
      <div class="callout live">2 bytes</div>
      <div class="scan" />
    </figure>
  )
}
const keys = ['future', 'hello', 'shop', 'ai'] as const
const icons = { future: memoryStick, hello: codeXml, shop: box, ai: brain }
const events = [
  ['Scan', '64 MiB', 'Read every byte to calculate the checksum.'],
  ['Release', '2 bytes', 'Only the first and last bytes will be read again.'],
  ['Finish', '0 bytes', 'After both buffers are used, their payloads are released.'],
]
export function Showcase() {
  return (
    <section class="showcase" aria-label="Duoryn examples" id="walkthrough">
      <div class="tab-head">
        <div class="tabs" role="tablist" aria-label="Example">
          <For each={keys}>
            {(key) => (
              <button
                role="tab"
                disabled
                id={'tab-' + key}
                aria-selected={key === 'future' ? 'true' : 'false'}
                aria-controls={'sample-' + key}
                tabindex={key === 'future' ? 0 : -1}
                data-sample={key}
              >
                <Icon i={icons[key]} />
                {titles[key]}
              </button>
            )}
          </For>
        </div>
        <a class="open-link" id="edit-link" href="/playground?example=future" aria-label="Open in playground">
          Open in playground <Icon i={arrowUpRight} />
        </a>
      </div>
      <For each={keys}>
        {(key) => {
          const code = sources[key]
          const snippet = key === 'future' ? code.split('\n').slice(7, 19).join('\n') : code
          return (
            <div
              class="sample"
              role="tabpanel"
              id={'sample-' + key}
              aria-labelledby={'tab-' + key}
              hidden={key !== 'future'}
            >
              <div class="editor">
                <div class="file">
                  <span>
                    <span class="file-dot" />
                    {key}.duo
                  </span>
                  <Copy value={code} label="Copy full example" />
                </div>
                <Code code={snippet} label={titles[key]} from={key === 'future' ? 8 : 1} />
              </div>
              {key === 'future' ? (
                <div class="trace">
                  <div class="trace-top">
                    <span>
                      <Icon i={activity} />
                      Live payload
                    </span>
                    <button class="replay mini" data-replay="true" disabled>
                      <Icon i={rotateCcw} />
                      <span>Replay</span>
                    </button>
                  </div>
                  <div class="metric">
                    <span>64 MiB</span>
                    <span class="metric-arrow">→</span>
                    <strong>2 bytes</strong>
                  </div>
                  <div class="bytes" aria-hidden="true">
                    <For each={Array.from({ length: 32 }, (_, i) => i)}>{() => <i />}</For>
                  </div>
                  <div class="steps" role="group" aria-label="Memory walkthrough">
                    <For each={events}>
                      {(row, index) => (
                        <button
                          disabled
                          data-step={String(index)}
                          aria-pressed={index === 1 ? 'true' : 'false'}
                        >
                          {row[0]}
                        </button>
                      )}
                    </For>
                  </div>
                  <p id="detail">{events[1]?.[2]}</p>
                  <a class="inline-link" href="/docs#memory">
                    How memory works <Icon i={chevronRight} />
                  </a>
                </div>
              ) : (
                <div class="trace">
                  <div class="trace-top">
                    <span>
                      <Icon i={terminal} />
                      Program output
                    </span>
                  </div>
                  <pre class="result">{records.output[key]}</pre>
                  <p>{explanations[key]}</p>
                  <a class="inline-link" href={'/examples#' + key}>
                    See full example <Icon i={chevronRight} />
                  </a>
                </div>
              )}
            </div>
          )
        }}
      </For>
    </section>
  )
}

export function Walkthrough() {
  onMount(() => {
    const root = document.querySelector<HTMLElement>('.home')!
    const tabs = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-sample]'))
    const steps = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-step]'))
    const replay = root.querySelector<HTMLButtonElement>('[data-replay]')!
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    const timeouts: number[] = []
    const eventsController = new AbortController()
    const { signal } = eventsController
    function stop() {
      timeouts.splice(0).forEach((id) => window.clearTimeout(id))
      root.classList.remove('playing')
      replay.querySelector('span')!.textContent = 'Replay'
    }
    function choose(i: number) {
      root.dataset.stage = String(i)
      for (const [k, b] of steps.entries()) b.setAttribute('aria-pressed', String(k === i))
      root.querySelector('#detail')!.textContent = events[i]![2]!
      root.querySelector('.metric strong')!.textContent = events[i]![1]!
    }
    function run() {
      stop()
      if (motion.matches) {
        choose(1)
        return
      }
      choose(0)
      root.classList.add('playing')
      replay.querySelector('span')!.textContent = 'Stop'
      timeouts.push(
        window.setTimeout(() => choose(1), 1250),
        window.setTimeout(() => choose(2), 3050),
        window.setTimeout(() => {
          stop()
          choose(1)
        }, 4500),
      )
    }
    function select(i: number) {
      stop()
      for (const [k, b] of tabs.entries()) {
        b.setAttribute('aria-selected', String(i === k))
        b.tabIndex = k === i ? 0 : -1
        document.getElementById(b.getAttribute('aria-controls')!)!.hidden = k !== i
      }
      root.querySelector<HTMLAnchorElement>('#edit-link')!.href =
        '/playground?example=' + tabs[i]!.dataset.sample
    }
    for (const [i, b] of tabs.entries()) {
      b.addEventListener('click', () => select(i), { signal })
      b.addEventListener(
        'keydown',
        (e) => {
          const n = (
            { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: tabs.length - 1 } as Record<string, number>
          )[e.key]
          if (n === undefined) return
          e.preventDefault()
          const next = (n + tabs.length) % tabs.length
          select(next)
          tabs[next]!.focus()
        },
        { signal },
      )
    }
    for (const [i, b] of steps.entries())
      b.addEventListener(
        'click',
        () => {
          stop()
          choose(i)
        },
        { signal },
      )
    replay.addEventListener('click', () => (timeouts.length ? stop() : run()), { signal })
    motion.addEventListener(
      'change',
      () => {
        stop()
        choose(1)
      },
      { signal },
    )
    // A client navigation can display the static page before this module arrives.
    for (const button of [...tabs, ...steps, replay]) button.disabled = false
    choose(1)
    if (!motion.matches) run()
    return () => {
      eventsController.abort()
      stop()
    }
  })
  return null
}
