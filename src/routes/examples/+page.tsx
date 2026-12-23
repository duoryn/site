import { For } from 'fyrqo'
import { arrowRight, download } from '@prismora/icons'
import { Intro, CodeBox, Try, Icon } from '../../components/Common'
import { metadata, titles, explanations, type Sample } from '../../lib/site'
import sources from '../../generated/source.json'
import records from '../../../release/examples.json'

const names = Object.keys(titles) as Sample[]
export const head = metadata(
  '/examples',
  'Duoryn examples — A JSON service, states, reports and memory',
  'Read, edit and run tested Duoryn programs. A JSON service, states of an order, a report from JSON, records, snapshots and memory limits.',
)
export default function Examples() {
  return (
    <div class="wrap inner">
      <Intro
        kicker="Examples"
        title="Learn by running code."
        intro="These programs come with the release. Read one with its output, open it in the playground and change it."
      />
      <nav class="jump-links" aria-label="Programs">
        <For each={names}>{(k) => <a href={'#' + k}>{titles[k]}</a>}</For>
      </nav>
      <For each={names}>
        {(k) => (
          <section class="example" id={k}>
            <div class="description">
              <h2>{titles[k]}</h2>
              <p>{explanations[k]}</p>
              <div class="cta">
                {k === 'service' ? (
                  <a class="pm-button btn secondary" href="/learn/service">
                    Build it step by step <Icon i={arrowRight} />
                  </a>
                ) : (
                  <Try sample={k} />
                )}
                <a class="inline-link" href={`/examples/${k}.duo`} download={k + '.duo'}>
                  <Icon i={download} />
                  {k}.duo
                </a>
              </div>
              {k === 'service' ? (
                <For each={records.service}>
                  {({ body, status, answer }) => (
                    <>
                      <p class="label">Request and answer {status}</p>
                      <pre>{`curl -d '${body}' localhost:8080\n${answer}`}</pre>
                    </>
                  )}
                </For>
              ) : (
                <>
                  <p class="label">Output</p>
                  <pre>{records.output[k]}</pre>
                </>
              )}
            </div>
            <CodeBox name={k + '.duo'} code={sources[k].trimEnd()} label={titles[k]} />
          </section>
        )}
      </For>
    </div>
  )
}
