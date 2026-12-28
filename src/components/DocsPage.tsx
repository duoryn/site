import { For, type JSX } from 'fyrqo'
import { arrowLeft, arrowRight, chevronDown, list, search } from '@prismora/icons'
import { Icon } from './Common'
import { GuideControls } from './GuideControls'
import { docPages, docSections } from '../lib/docs'
import '../styles/guide.css'
import '../styles/tables.css'
import '../styles/functions.css'

export function SearchLink(p: { large?: boolean }) {
  return (
    <a
      class="search-link"
      data-large={p.large ? '' : undefined}
      href="/docs/functions"
      data-search
      aria-haspopup="dialog"
    >
      <Icon i={search} />
      <span>{p.large ? 'Search functions, libraries and error codes' : 'Search'}</span>
      <kbd>/</kbd>
    </a>
  )
}
// What stands on a page. The names of functions stand below their chapter.
export type Heading = {
  id: string
  label: string
  entries?: { id: string; label: string; plain?: boolean }[]
}

function Entry(p: { path: string; label: string; name?: string; here: string }) {
  return (
    <a class="pm-nav-link" href={p.path} aria-current={p.path === p.here ? 'page' : undefined}>
      <span class="pm-nav-label">{p.label}</span>
      {p.name && <code>{p.name}</code>}
    </a>
  )
}
// The whole documentation. It is the same on every page, only the mark moves.
function Menu({ here }: { here: string }) {
  return (
    <For each={docSections}>
      {(section) => (
        <div class="pm-nav-group">
          <p class="pm-nav-heading">{section.title}</p>
          {section.path && (
            <Entry path={section.path} label={'All ' + section.title.toLowerCase()} here={here} />
          )}
          <For each={section.groups}>
            {(group) => (
              <>
                {group.title && <p class="fn-group">{group.title}</p>}
                <For each={group.pages}>
                  {(page) => (
                    <Entry
                      path={page.path}
                      label={page.title}
                      here={here}
                      {...(page.name ? { name: page.name } : {})}
                    />
                  )}
                </For>
              </>
            )}
          </For>
        </div>
      )}
    </For>
  )
}
function OnThisPage({ headings }: { headings: Heading[] }) {
  return (
    <For each={headings}>
      {({ id, label, entries }) => (
        <>
          <a class="pm-nav-link" href={'#' + id}>
            <span class="pm-nav-label">{label}</span>
          </a>
          <For each={entries ?? []}>
            {(entry) => (
              <a class={'pm-nav-link ' + (entry.plain ? 'toc-part' : 'fn-name')} href={'#' + entry.id}>
                <span class="pm-nav-label">{entry.label}</span>
              </a>
            )}
          </For>
        </>
      )}
    </For>
  )
}
type Page = { path: string; headings?: Heading[]; class?: string; children: JSX.Element }
export function DocsPage({ path, headings = [], class: kind = '', children }: Page) {
  const place = docPages.findIndex((page) => page.path === path)
  const before = docPages[place - 1]
  const next = docPages[place + 1]
  return (
    <div class={'wrap inner docs-layout pm-docs ' + kind} data-toc={headings.length ? '' : undefined}>
      <a
        href="#guide-index"
        class="pm-docs-open pm-button"
        aria-haspopup="dialog"
        aria-controls="docs-drawer"
      >
        <Icon i={list} />
        Documentation
        <span id="reading" aria-hidden="true" />
      </a>
      <aside class="pm-docs-nav" id="guide-index">
        <SearchLink />
        <nav class="pm-nav toc" aria-label="Documentation">
          <Menu here={path} />
        </nav>
      </aside>
      <pm-drawer id="docs-drawer" class="guide-drawer" side="start" heading="Documentation" />
      <article class="docs pm-docs-main">
        {children}
        <nav class="guide-steps" aria-label="More pages">
          {before && (
            <a href={before.path}>
              <Icon i={arrowLeft} />
              <span>
                <small>Previous</small>
                {before.title}
              </span>
            </a>
          )}
          {next && (
            <a href={next.path} class="next">
              <span>
                <small>Next</small>
                {next.title}
              </span>
              <Icon i={arrowRight} />
            </a>
          )}
        </nav>
      </article>
      {headings.length > 0 && (
        <div class="page-toc">
          <details open>
            <summary>
              On this page <Icon i={chevronDown} />
            </summary>
            <nav class="pm-nav toc" aria-label="On this page">
              <OnThisPage headings={headings} />
            </nav>
          </details>
        </div>
      )}
      <GuideControls client:load />
    </div>
  )
}
