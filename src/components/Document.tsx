import { For } from 'fyrqo'
import { arrowLeft, arrowRight, bookOpen, braces, library, server } from '@prismora/icons'
import { GuideNav } from './GuideNav'
import { Icon, Intro, Link } from './Common'
import { guideKeys, guidePath, guides, metadata, type Guide } from '../lib/site'
import docs from '../generated/docs.json'
import release from '../generated/release.json'
import '../styles/tables.css'
import '../styles/overview.css'

export const documentHead = (name: Guide) =>
  metadata(guidePath(name), guides[name].head, guides[name].description)

// One guide of the release. The index lists all guides and the chapters of this one.
export function Document(p: { name: Guide }) {
  const { html, headings } = docs[p.name]
  const place = guideKeys.indexOf(p.name)
  const before = guideKeys[place - 1]
  const next = guideKeys[place + 1]
  return (
    <div class="wrap inner docs-layout pm-docs">
      <GuideNav page="docs" title="Docs index">
        <div class="pm-nav-group">
          <a class="pm-nav-link" href="/docs">
            <Icon i={library} />
            All guides
          </a>
          <a class="pm-nav-link" href="/docs/functions">
            <Icon i={braces} />
            Functions by topic
          </a>
          <a class="pm-nav-link" href="/docs/learn">
            <Icon i={bookOpen} />
            Learn Duoryn
          </a>
          <a class="pm-nav-link" href="/docs/service">
            <Icon i={server} />
            Build a small service
          </a>
        </div>
        <For each={guideKeys}>
          {(key) => (
            <div class="pm-nav-item">
              <a
                class="pm-nav-link toc-title"
                href={guidePath(key)}
                aria-current={key === p.name ? 'page' : undefined}
              >
                <span class="pm-nav-label">{guides[key].title}</span>
              </a>
              {key === p.name && (
                <div class="pm-nav-children" data-guide="">
                  <For each={headings}>
                    {({ id, label }) => (
                      <a class="pm-nav-link" href={'#' + id}>
                        <span class="pm-nav-label">{label}</span>
                      </a>
                    )}
                  </For>
                </div>
              )}
            </div>
          )}
        </For>
      </GuideNav>
      <article class="docs pm-docs-main">
        <Intro
          kicker={`Docs · Duoryn ${release.version}`}
          title={guides[p.name].title}
          intro={guides[p.name].summary}
        />
        <Link href={`/docs/${p.name}.md`} text="Markdown" diagonal />
        <div class="prose" innerHTML={html} />
        <nav class="guide-steps" aria-label="More guides">
          {before && (
            <a href={guidePath(before)}>
              <Icon i={arrowLeft} />
              <span>
                <small>Previous</small>
                {guides[before].title}
              </span>
            </a>
          )}
          {next && (
            <a href={guidePath(next)} class="next">
              <span>
                <small>Next</small>
                {guides[next].title}
              </span>
              <Icon i={arrowRight} />
            </a>
          )}
        </nav>
      </article>
    </div>
  )
}
