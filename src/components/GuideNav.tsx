import type { JSX } from 'fyrqo'
import { list } from '@prismora/icons'
import { Icon } from './Common'
import { GuideControls } from './GuideControls'
import '../styles/guide.css'

export function GuideNav({ page, children }: { page: 'learn' | 'docs'; children: JSX.Element }) {
  const title = page === 'learn' ? 'Lessons' : 'Docs index'
  const drawerId = page + '-drawer'
  return (
    <>
      <a href="#guide-index" class="pm-docs-open pm-button" aria-haspopup="dialog" aria-controls={drawerId}>
        <Icon i={list} />
        {title}
        <span id="reading" aria-hidden="true" />
      </a>
      <aside class="pm-docs-nav" id="guide-index">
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
