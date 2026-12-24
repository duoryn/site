import { For } from 'fyrqo'
import { bookOpen, bookText, chevronDown, fileText, server } from '@prismora/icons'
import { GuideNav } from '../../../components/GuideNav'
import { CodeBox, Command, Icon, Intro, Link } from '../../../components/Common'
import { metadata } from '../../../lib/site'
import { complete, steps } from '../../../lib/service'
import release from '../../../generated/release.json'

export const head = metadata(
  '/docs/service',
  'Build a small service with Duoryn — From zero to systemd',
  'Write a web service in seven steps. Answer a request, read and check JSON, test it without a server, keep the orders and run it with systemd.',
)
const lines = complete.split('\n').length

export default function Service() {
  return (
    <div class="wrap inner docs-layout pm-docs learn">
      <GuideNav page="learn" title="Steps">
        <div class="pm-nav-group">
          <For each={steps}>
            {(step, i) => (
              <a href={'#' + step.id} class="pm-nav-link lesson-link">
                <span class="lesson-number">{i + 1}</span>
                <span class="pm-nav-label">{step.title}</span>
              </a>
            )}
          </For>
          <a href="#complete" class="pm-nav-link lesson-link">
            <span class="lesson-number">✓</span>
            <span class="pm-nav-label">The complete program</span>
          </a>
        </div>
        <div class="pm-nav-group">
          <p class="pm-nav-heading">Resources</p>
          <a class="pm-nav-link" href="/docs/learn">
            <Icon i={bookOpen} /> Lessons
          </a>
          <a class="pm-nav-link" href="/docs/one-page">
            <Icon i={bookText} /> Duoryn on one page
          </a>
          <a class="pm-nav-link" href="/docs/services">
            <Icon i={server} /> Services on Linux
          </a>
          <a class="pm-nav-link" href="/docs/service.md">
            <Icon i={fileText} /> Markdown guide
          </a>
        </div>
      </GuideNav>
      <article class="docs pm-docs-main">
        <Intro
          kicker={`${steps.length} steps · Linux x86-64`}
          title="Build a small service"
          intro={`A shop takes orders as JSON, checks them and keeps them. The finished program has ${lines} lines and needs no library. You can copy every step.`}
        />
        <p class="learn-first">
          You need the <a href="/get-started#download">Linux compiler</a> in your PATH. New to the language?
          The <a href="/docs/learn">lessons</a> explain records, results and permissions.
        </p>
        <For each={steps}>
          {(step, i) => (
            <section class="lesson step" id={step.id}>
              <p class="eyebrow">Step {i + 1}</p>
              <h2>{step.title}</h2>
              <For each={step.text}>{(text) => <p>{text}</p>}</For>
              <For each={step.parts ?? []}>
                {(part) => (
                  <>
                    <p class="part-label">{part.label}</p>
                    <CodeBox name="src/main.duo" code={part.code} label={part.label} />
                  </>
                )}
              </For>
              {step.shell && (
                <Command
                  label={'Commands of step ' + (i + 1)}
                  command={step.shell.replaceAll('VERSION', release.version)}
                />
              )}
              {step.output && (
                <div class="step-output">
                  <span>Output</span>
                  <pre>{step.output}</pre>
                </div>
              )}
              <For each={step.after ?? []}>{(text) => <p>{text}</p>}</For>
            </section>
          )}
        </For>
        <section class="lesson" id="complete">
          <h2>The complete program</h2>
          <p>All steps together, with the two tests.</p>
          <details class="hint">
            <summary>
              Show the {lines} lines <Icon i={chevronDown} />
            </summary>
            <CodeBox name="src/main.duo" code={complete} label="The complete program" />
          </details>
        </section>
        <div class="guide">
          <h2>Where to go from here</h2>
          <p>
            <a href="/docs/services">Services on Linux</a> covers proxies, containers, logs and metrics. The{' '}
            <a href="/docs/language#postgresql">language guide</a> shows PostgreSQL, background jobs and
            requests to other services.
          </p>
          <p>
            Duoryn is experimental. Read <a href="/docs/production">what is tested and what is open</a> before
            you give a service to others.
          </p>
          <Link href="/examples" text="Read more programs" />
        </div>
      </article>
    </div>
  )
}
