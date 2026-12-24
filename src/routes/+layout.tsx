import { download, menu, moon, sun, x } from '@prismora/icons'
import { github } from '@prismora/icons/brands'
import { For, type LayoutProps } from 'fyrqo'
import { Logo, Icon } from '../components/Common'
import { Controls } from '../components/Controls'
import { navigation, pageSchema, repository } from '../lib/site'
import release from '../generated/release.json'

// The active playground link returns to the editor without dropping its example query.
const navHref = (route: string, path: string) => (route === '/playground' && path === route ? '#main' : route)

// A guide such as /docs/memory belongs to the entry Docs.
const current = (route: string, path: string) =>
  path === route ? 'page' : path.startsWith(route + '/') ? 'true' : undefined

function Nav(p: { path: string }) {
  return (
    <nav aria-label="Main">
      <For each={navigation}>
        {([route, label]) => (
          <a href={navHref(route, p.path)} aria-current={current(route, p.path)}>
            {label}
          </a>
        )}
      </For>
    </nav>
  )
}
export default function Layout(props: LayoutProps) {
  const schema = pageSchema(props.url.pathname)
  return (
    <>
      {schema && <script type="application/ld+json" innerHTML={schema} />}
      <a class="skip" href="#main">
        Skip to content
      </a>
      <div class="pm-page-progress" aria-hidden="true" />
      <header class="top">
        <div class="wrap navbar">
          <Logo />
          <div class="wide">
            <Nav path={props.url.pathname} />
          </div>
          <div class="actions">
            <button id="theme" class="icon-button" aria-label="Switch color theme" title="Switch color theme">
              <Icon i={sun} />
              <Icon i={moon} />
            </button>
            <a class="icon-button" href={repository} aria-label="Duoryn on GitHub" title="Duoryn on GitHub">
              <Icon i={github} />
            </a>
            <a class="pm-button btn secondary compact" href="/get-started#download">
              <Icon i={download} />
              Download
            </a>
            <details class="menu">
              <summary aria-label="Navigation menu">
                <Icon i={menu} />
                <Icon i={x} />
              </summary>
              <div class="sheet">
                <Nav path={props.url.pathname} />
                <a href="/get-started">Get started</a>
                <a href="/get-started#os-support">OS support</a>
                <a href={repository}>GitHub</a>
              </div>
            </details>
          </div>
        </div>
      </header>
      <main id="main" tabindex="-1" data-persist={props.url.pathname}>
        {props.children}
      </main>
      <footer>
        <div class="wrap footer">
          <div>
            <Logo />
            <p>Duoryn {release.version} · Experimental</p>
          </div>
          <nav aria-label="Footer">
            <For each={navigation}>
              {([route, label]) => <a href={navHref(route, props.url.pathname)}>{label}</a>}
            </For>
            <a href="/get-started#os-support">OS support</a>
            <a href="/brand" aria-current={props.url.pathname === '/brand' ? 'page' : undefined}>
              Brand assets
            </a>
            <a href="/llms.txt">llms.txt</a>
            <a href={repository}>GitHub</a>
          </nav>
        </div>
      </footer>
      <Controls client:load />
    </>
  )
}
