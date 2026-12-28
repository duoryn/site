import { DocsPage } from './DocsPage'
import { Intro, Link } from './Common'
import { guidePath, guides, metadata, type Guide } from '../lib/site'
import docs from '../generated/docs.json'
import release from '../generated/release.json'
import '../styles/overview.css'

export const documentHead = (name: Guide) =>
  metadata(guidePath(name), guides[name].head, guides[name].description)

// One guide of the release.
export function Document(p: { name: Guide }) {
  const { html, headings } = docs[p.name]
  return (
    <DocsPage path={guidePath(p.name)} headings={headings}>
      <Intro
        kicker={`Docs · Duoryn ${release.version}`}
        title={guides[p.name].title}
        intro={guides[p.name].summary}
      />
      <Link href={`/docs/${p.name}.md`} text="Markdown" diagonal />
      <div class="prose" innerHTML={html} />
    </DocsPage>
  )
}
