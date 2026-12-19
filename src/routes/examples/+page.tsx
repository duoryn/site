import { For } from 'fyrqo'
import { download } from '@prismora/icons'
import { Intro, Code, Copy, Try, Icon } from '../../components/Common'
import { metadata, titles, explanations, type Sample } from '../../lib/site'
import sources from '../../generated/source.json'
import records from '../../../release/examples.json'
const names: Sample[] = ['hello', 'future', 'shop', 'ai', 'blocks', 'retention', 'results']
export const head = metadata(
  '/examples',
  'Duoryn code examples — Memory, records and AI inference',
  'Read, edit and download seven tested Duoryn programs, including memory management, data records and AI inference.',
)
export default function Examples() {
  return (
    <div class="wrap inner">
      <Intro
        kicker="Examples"
        title="Learn by running code."
        intro="Each program comes from the Duoryn release. Explore the verified output and open each example in the playground to edit it."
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
                <Try sample={k} />
                <a class="inline-link" href={`/examples/${k}.duo`} download={k + '.duo'}>
                  <Icon i={download} />
                  {k}.duo
                </a>
              </div>
              <p class="label">Output</p>
              <pre>{records.output[k]}</pre>
            </div>
            <div class="box">
              <div class="file">
                <span>
                  <span class="file-dot" />
                  {k}.duo
                </span>
                <Copy value={sources[k]} />
              </div>
              <Code code={sources[k]} label={titles[k]} />
            </div>
          </section>
        )}
      </For>
    </div>
  )
}
