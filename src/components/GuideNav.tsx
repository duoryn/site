import type { JSX } from 'fyrqo'
import { list, search } from '@prismora/icons'
import { Icon } from './Common'
import { GuideControls } from './GuideControls'
import '../styles/guide.css'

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
      <span>{p.large ? 'Search functions, guides and error codes' : 'Search'}</span>
      <kbd>/</kbd>
    </a>
  )
}

type Index = { page: 'learn' | 'docs'; title: string; children: JSX.Element }
export function GuideNav({ page, title, children }: Index) {
  const drawerId = page + '-drawer'
  return (
    <>
      <a href="#guide-index" class="pm-docs-open pm-button" aria-haspopup="dialog" aria-controls={drawerId}>
        <Icon i={list} />
        {title}
        <span id="reading" aria-hidden="true" />
      </a>
      <aside class="pm-docs-nav" id="guide-index">
        <SearchLink />
        <p class="pm-nav-heading">{title}</p>
        <nav class="pm-nav toc" aria-label={title}>
          {children}
        </nav>
      </aside>
      <pm-drawer id={drawerId} class="guide-drawer" side="start" heading={title} />
      <GuideControls client:load drawerId={drawerId} />
    </>
  )
}
