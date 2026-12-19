import { For } from 'fyrqo'
import { chevronDown } from '@prismora/icons'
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
    <div class="wrap inner docs-layout">
      <details class="toc">
        <summary>
          On this page <Icon i={chevronDown} />
        </summary>
        <nav aria-label="Documentation">
          <a class="toc-start" href="/learn">
            Learn Duoryn
          </a>
          <a class="toc-start" href="/get-started">
            Get started
          </a>
          <For each={keys}>
            {(k) => (
              <div>
                <a class="toc-title" href={'#' + k}>
                  {topicNames[k]}
                </a>
                <For each={headings(k)}>
                  {(h) => (
                    <a class="toc-item" href={'#' + h.id}>
                      {h.label}
                    </a>
                  )}
                </For>
              </div>
            )}
          </For>
        </nav>
      </details>
      <div class="docs">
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
      </div>
    </div>
  )
}
