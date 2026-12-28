import { For } from 'fyrqo'
import { arrowRight } from '@prismora/icons'
import { Icon, Intro } from '../../components/Common'
import { DocsPage, SearchLink } from '../../components/DocsPage'
import { docSections, slugOf } from '../../lib/docs'
import { metadata } from '../../lib/site'
import release from '../../generated/release.json'

export const head = metadata(
  '/docs',
  'Duoryn documentation — Syntax, functions and libraries',
  'Learn Duoryn from the first line to a finished application. The syntax, every function, all libraries with their options, the compiler and running a service.',
)
const steps = [
  ['/docs/syntax', 'Syntax', 'How you write a program.'],
  ['/docs/functions', 'Functions', 'What the language can do by itself.'],
  ['/docs/libraries', 'Libraries', 'Servers, databases, mail and more, with one line.'],
  ['/docs/tools/finished-app', 'Check and build', 'From the source to a finished application.'],
] as const

export default function Docs() {
  return (
    <DocsPage path="/docs" headings={docSections.map(({ title }) => ({ id: slugOf(title), label: title }))}>
      <Intro
        kicker={`Docs · Duoryn ${release.version}`}
        title="Documentation"
        intro="Four steps lead from your first line to a finished application. The menu shows everything there is, and it stays the same on every page."
      />
      <SearchLink large />
      <ol class="docs-steps">
        <For each={steps}>
          {([href, title, text]) => (
            <li>
              <a href={href}>
                <strong>{title}</strong>
                <span>{text}</span>
              </a>
            </li>
          )}
        </For>
      </ol>
      <For each={docSections}>
        {({ title, summary, path, groups }) => (
          <section class="docs-section">
            <h2 class="docs-group" id={slugOf(title)}>
              {path ? (
                <a href={path}>
                  {title}
                  <Icon i={arrowRight} />
                </a>
              ) : (
                title
              )}
            </h2>
            <p>{summary}</p>
            <For each={groups}>
              {(group) => (
                <>
                  {group.title && <h3>{group.title}</h3>}
                  <div class="docs-grid">
                    <For each={group.pages.filter((page) => page.path !== '/docs')}>
                      {(page) => (
                        <a class="box" href={page.path}>
                          <strong>{page.title}</strong>
                          {page.name && <code>use {page.name}</code>}
                          <span>{page.summary}</span>
                        </a>
                      )}
                    </For>
                  </div>
                </>
              )}
            </For>
          </section>
        )}
      </For>
    </DocsPage>
  )
}
