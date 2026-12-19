import '../../styles/tables.css'
import '../../styles/overview.css'
import { For } from 'fyrqo'
import { bookOpen, rocket } from '@prismora/icons'
import { GuideNav } from '../../components/GuideNav'
import { Intro, Link, Icon } from '../../components/Common'
import { metadata, topicNames } from '../../lib/site'
import docs from '../../generated/docs.json'
import release from '../../generated/release.json'

const keys = Object.keys(docs) as (keyof typeof docs)[]
const headings = (key: keyof typeof docs) =>
  Array.from(docs[key].matchAll(/<h3 id="([^"]+)"><a [^>]*>([^<]+)<\/a>/g), (m) => ({
    id: m[1]!,
    label: m[2]!,
  }))
export const head = metadata(
  '/docs',
  'Duoryn documentation — Syntax, memory and compiler',
  'See how Duoryn keeps two bytes of a 64 MiB packet. Compare memory management in C, C++, Rust and Zig, then explore syntax, contracts and the native compiler.',
)
export default function Docs() {
  return (
    <div class="wrap inner docs-layout pm-docs">
      <GuideNav page="docs">
        <div class="pm-nav-group">
          <a class="pm-nav-link" href="/learn">
            <Icon i={bookOpen} />
            Learn Duoryn
          </a>
          <a class="pm-nav-link" href="/get-started">
            <Icon i={rocket} />
            Get started
          </a>
        </div>
        <For each={keys}>
          {(k) => (
            <div class="pm-nav-item">
              <a class="pm-nav-link toc-title" href={'#' + k}>
                <span class="pm-nav-label">{topicNames[k]}</span>
              </a>
              <div class="pm-nav-children" data-guide="">
                <For each={headings(k)}>
                  {(h) => (
                    <a class="pm-nav-link" href={'#' + h.id}>
                      <span class="pm-nav-label">{h.label}</span>
                    </a>
                  )}
                </For>
              </div>
            </div>
          )}
        </For>
      </GuideNav>
      <article class="docs pm-docs-main">
        <Intro
          kicker={`Duoryn ${release.version}`}
          title="Documentation"
          intro="Follow one packet through a program, compare five languages, then explore the language and compiler references."
        />
        <Link href="/learn" text="Start with nine hands-on lessons" />
        <For each={keys}>
          {(k) => (
            <section id={k}>
              <div class="doc-title">
                <h2>{topicNames[k]}</h2>
                <Link href={`/docs/${k}.md`} text="Markdown" diagonal />
              </div>
              <div class="prose" innerHTML={docs[k]} />
            </section>
          )}
        </For>
        <Link href="/examples" text="Browse examples" />
      </article>
    </div>
  )
}
