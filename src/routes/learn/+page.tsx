import { For } from 'fyrqo'
import { bookText, fileText, chevronDown, play } from '@prismora/icons'
import { GuideNav } from '../../components/GuideNav'
import { Intro, Icon, Link, Code, Copy } from '../../components/Common'
import { metadata } from '../../lib/site'
import { lessons } from '../../lib/lessons'

export const head = metadata(
  '/learn',
  'Learn Duoryn — Nine hands-on programming lessons',
  'Start with your first line of Duoryn. Run short examples, solve exercises and learn variables, input, loops, functions, errors and memory in your browser.',
)

export default function Learn() {
  return (
    <div class="wrap inner docs-layout pm-docs learn">
      <GuideNav page="learn">
        <div class="pm-nav-group">
          <For each={lessons}>
            {(item, i) => (
              <a href={'#' + item.id} class="pm-nav-link lesson-link">
                <span class="lesson-number">{String(i + 1).padStart(2, '0')}</span>
                <span class="pm-nav-label">{item.topic}</span>
              </a>
            )}
          </For>
        </div>
        <div class="pm-nav-group">
          <p class="pm-nav-heading">Resources</p>
          <a class="pm-nav-link" href="/docs#language">
            <Icon i={bookText} /> Language reference
          </a>
          <a class="pm-nav-link" href="/docs/learn.md">
            <Icon i={fileText} /> Markdown guide
          </a>
        </div>
      </GuideNav>
      <article class="docs pm-docs-main">
        <Intro
          kicker="9 lessons · No installation"
          title="Learn Duoryn"
          intro="Start with one line of output. Open each example in the playground, press Run, then change the code and try the exercise."
        />
        <For each={lessons}>
          {(item, i) => (
            <section class="lesson" id={item.id}>
              <p class="eyebrow">Lesson {String(i + 1).padStart(2, '0')} / 09</p>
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
            Combine the receipt calculation with console input. Read a quantity, handle a failed conversion,
            then use the count to print a total. Try it in a <a href="/playground?example=new">new program</a>
            .
          </p>
          <p>
            Explore <a href="/examples">complete programs</a>, go deeper with{' '}
            <a href="/docs#overview">How Duoryn works</a> or{' '}
            <a href="/get-started">build a native application</a>.
          </p>
        </div>
      </article>
    </div>
  )
}
