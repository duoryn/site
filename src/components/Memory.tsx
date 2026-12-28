import { For } from 'fyrqo'
import {
  activity,
  arrowUpRight,
  braces,
  listChecks,
  memoryStick,
  rotateCcw,
  server,
  terminal,
} from '@prismora/icons'
import { titles, explanations } from '../lib/site'
import sources from '../generated/source.json'
import records from '../../release/examples.json'
import { Code, Icon, Copy, Link } from './Common'
import { events } from './Walkthrough'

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
const programPath = (key: 'orders' | 'report') =>
  key === 'orders' ? '/docs/syntax/records-and-enums#program-orders' : '/docs/functions/json#program-report'
const tabs = [
  { key: 'service', icon: server, href: '/docs/service', action: 'Build it step by step' },
  { key: 'orders', icon: listChecks, href: '/playground?example=orders', action: 'Open in playground' },
  { key: 'report', icon: braces, href: '/playground?example=report', action: 'Open in playground' },
  { key: 'future', icon: memoryStick, href: '/playground?example=future', action: 'Open in playground' },
] as const
// The part of a program that the page shows. The copy button always has all of it.
const parts = {
  service: [5, 26],
  orders: [1, 26],
  report: [1, 19],
  future: [8, 19],
} as const

function MemoryTrace() {
  return (
    <div class="trace">
      <div class="trace-top">
        <span>
          <Icon i={activity} />
          Data in memory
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
            <button disabled data-step={String(index)} aria-pressed={index === 1 ? 'true' : 'false'}>
              {row[0]}
            </button>
          )}
        </For>
      </div>
      <p id="detail">{events[1]?.[2]}</p>
      <Link href="/docs/overview" text="How memory works" />
    </div>
  )
}
// What a reader should notice in the lines of the service.
const notes = [
  ['5', 'The types describe the JSON. An item without a count counts once.'],
  ['12', 'The question mark hands an error to the caller.'],
  ['17', 'Both outcomes need an answer. A forgotten one does not compile.'],
  ['25', 'Four processes share the port. A request that fails cannot harm another one.'],
] as const
function ServiceTrace() {
  return (
    <div class="trace">
      <div class="trace-top">
        <span>
          <Icon i={terminal} />
          Two requests
        </span>
      </div>
      <For each={records.service}>
        {({ body, status, answer }) => (
          <div class="exchange">
            <pre tabindex="0" role="region" aria-label={'Request with the answer ' + status}>
              {`curl -d '${body}' localhost:8080`}
            </pre>
            <p data-status={status < 400 ? 'good' : 'bad'}>
              <strong>{status}</strong> <code>{answer}</code>
            </p>
          </div>
        )}
      </For>
      <dl class="notes">
        <For each={notes}>
          {([line, text]) => (
            <div>
              <dt>
                <span class="unseen">Line </span>
                {line}
              </dt>
              <dd>{text}</dd>
            </div>
          )}
        </For>
      </dl>
      <Link href="/docs/libraries/http#program-service" text="See the full example" />
    </div>
  )
}
export function Showcase() {
  return (
    <section class="showcase" aria-label="Duoryn examples" id="walkthrough">
      <div class="tab-head">
        <div class="tabs" role="tablist" aria-label="Example">
          <For each={tabs}>
            {({ key, icon, href, action }, i) => (
              <button
                role="tab"
                disabled
                id={'tab-' + key}
                aria-selected={i === 0 ? 'true' : 'false'}
                aria-controls={'sample-' + key}
                tabindex={i === 0 ? 0 : -1}
                data-href={href}
                data-action={action}
              >
                <Icon i={icon} />
                {titles[key]}
              </button>
            )}
          </For>
        </div>
        <a class="open-link" id="edit-link" href={tabs[0].href}>
          <span>{tabs[0].action}</span> <Icon i={arrowUpRight} />
        </a>
      </div>
      <For each={tabs}>
        {({ key }, i) => {
          const [from, to] = parts[key]
          const code = sources[key]
            .split('\n')
            .slice(from - 1, to)
            .join('\n')
          return (
            <div
              class="sample"
              role="tabpanel"
              id={'sample-' + key}
              aria-labelledby={'tab-' + key}
              hidden={i !== 0}
            >
              <div class="editor">
                <div class="file">
                  <span>
                    <span class="file-dot" />
                    {key}.duo
                  </span>
                  <Copy value={sources[key]} label="Copy full example" />
                </div>
                <Code code={code} label={titles[key]} from={from} />
              </div>
              {key === 'future' ? (
                <MemoryTrace />
              ) : key === 'service' ? (
                <ServiceTrace />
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
                  <Link href={programPath(key)} text="See the full example" />
                </div>
              )}
            </div>
          )
        }}
      </For>
    </section>
  )
}
