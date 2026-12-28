import { For } from 'fyrqo'
import { chevronDown, play } from '@prismora/icons'
import { DocsPage } from '../../../components/DocsPage'
import { Intro, Icon, Link, Code, Copy } from '../../../components/Common'
import { metadata } from '../../../lib/site'
import { lessons } from '../../../lib/lessons'

export const head = metadata(
  '/docs/learn',
  'Learn Duoryn — Fifteen short lessons in your browser',
  'Start with your first line of Duoryn. Run short programs, solve exercises and learn records, states, maps, errors, JSON, permissions and memory.',
)

export default function Learn() {
  return (
    <DocsPage
      path="/docs/learn"
      class="learn"
      headings={lessons.map(({ id, topic }, i) => ({ id, label: `${i + 1}. ${topic}` }))}
    >
      <Intro
        kicker={`${lessons.length} lessons · No installation`}
        title="Learn Duoryn"
        intro="Start with one line of output and end with errors, JSON and memory limits. Open each program in the playground, press Run, then change it and try the exercise."
      />
      <For each={lessons}>
        {(item, i) => (
          <section class="lesson" id={item.id}>
            <p class="eyebrow">
              Lesson {String(i + 1).padStart(2, '0')} / {lessons.length}
            </p>
            <h2>{item.title}</h2>
            <p>{item.intro}</p>
            <div class="box">
              <div class="file">
                <span>
                  <span class="file-dot" />
                  main.duo
                </span>
                <Copy value={item.code} />
              </div>
              <Code code={item.code} label={item.topic} />
              <div class="lesson-output">
                {item.input && (
                  <div>
                    <span>Standard input</span>
                    <pre>{item.input}</pre>
                  </div>
                )}
                <div>
                  <span>Expected output</span>
                  <pre>{item.output}</pre>
                </div>
              </div>
            </div>
            <div class="lesson-exercise">
              <strong>Try it</strong>
              <p>{item.task}</p>
            </div>
            <div class="lesson-actions">
              <a class="pm-button btn primary" href={'/playground?example=learn-' + item.id}>
                <Icon i={play} />
                Open in playground
              </a>
              {i + 1 < lessons.length && <Link href={'#' + lessons[i + 1]!.id} text="Next lesson" />}
            </div>
            <details class="hint">
              <summary>
                Show a hint <Icon i={chevronDown} />
              </summary>
              <p>{item.hint}</p>
            </details>
          </section>
        )}
      </For>
      <div class="guide">
        <h2>What to build next</h2>
        <p>
          You know enough for a first service. <a href="/docs/service">Build a small service</a> goes from an
          empty folder to a program that answers requests, keeps its data and starts with the machine.
        </p>
        <p>
          Look up a form in the <a href="/docs/syntax">syntax</a>, find a{' '}
          <a href="/docs/libraries">library</a> or see how a program becomes a{' '}
          <a href="/docs/tools/finished-app">finished app</a>.
        </p>
      </div>
    </DocsPage>
  )
}
