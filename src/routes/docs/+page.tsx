import { For } from 'fyrqo'
import {
  alertCircle,
  arrowRight,
  bookOpen,
  bookText,
  braces,
  cpu,
  fileText,
  gauge,
  graduationCap,
  layers,
  listChecks,
  refreshCcw,
  server,
} from '@prismora/icons'
import { Icon, Intro } from '../../components/Common'
import { SearchLink } from '../../components/GuideNav'
import { guideKeys, guidePath, guides, metadata, type Guide } from '../../lib/site'
import { lessons } from '../../lib/lessons'
import release from '../../generated/release.json'

const icons = {
  overview: layers,
  'one-page': fileText,
  language: bookText,
  errors: alertCircle,
  memory: gauge,
  architecture: cpu,
  services: server,
  production: listChecks,
  versions: refreshCcw,
} satisfies Record<Guide, unknown>
const first = [
  [
    braces,
    '/docs/functions',
    'Functions by topic',
    'Every function with its types, a complete example and its output.',
  ],
  [
    graduationCap,
    '/docs/learn',
    'Learn Duoryn',
    `${lessons.length} short lessons in your browser, without an installation.`,
  ],
  [
    bookOpen,
    '/docs/service',
    'Build a small service',
    'From an empty folder to a service under systemd in seven steps.',
  ],
] as const

export const head = metadata(
  '/docs',
  'Duoryn documentation — Guides and reference',
  'Find the right guide to Duoryn. Learn the language, look up an operation, understand memory, run a service on Linux and read what is tested.',
)
export default function Docs() {
  return (
    <div class="wrap inner">
      <Intro
        kicker={`Docs · Duoryn ${release.version}`}
        title="Documentation"
        intro="Start with the lessons, or go straight to a guide. The same texts are in the compiler. duoryn guide prints them for the version that you use."
      />
      <SearchLink large />
      <h2 class="docs-group">Start here</h2>
      <div class="resources">
        <For each={first}>
          {([icon, href, title, text]) => (
            <a class="box resource" href={href}>
              <span>
                {title}
                <Icon i={arrowRight} />
              </span>
              <p>{text}</p>
              <Icon i={icon} />
            </a>
          )}
        </For>
      </div>
      <h2 class="docs-group">Guides</h2>
      <div class="resources">
        <For each={guideKeys}>
          {(key) => (
            <a class="box resource" href={guidePath(key)}>
              <span>
                {guides[key].title}
                <Icon i={arrowRight} />
              </span>
              <p>{guides[key].summary}</p>
              <Icon i={icons[key]} />
            </a>
          )}
        </For>
      </div>
    </div>
  )
}
