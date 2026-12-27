import { topicOf, topicPath, topics } from './topics'

export const site = 'https://www.duoryn.com'
export const repository = 'https://github.com/duoryn/duoryn'
// The commit that holds the programs behind release/languages.json.
export const benchmarkSource =
  'https://github.com/duoryn/benchmarks/tree/77484210cb0df34dc72bae88688a4d7945723f09'
export const navigation = [
  ['/docs', 'Docs'],
  ['/examples', 'Examples'],
  ['/playground', 'Playground'],
  ['/compare', 'Compare'],
  ['/benchmarks', 'Benchmarks'],
  ['/ai', 'For AI'],
] as const

// Each guide is a page at /docs/KEY and a Markdown file at /docs/KEY.md.
export const guides = {
  overview: {
    title: 'How Duoryn works',
    summary: 'One packet of 64 MiB, what stays of it in memory, and how a source file becomes a program.',
    head: 'How Duoryn works — Memory, snapshots and the compiler',
    description:
      'Follow a 64 MiB packet through a Duoryn program. See which bytes stay in memory, what a snapshot costs and how the compiler builds a native file.',
  },
  'one-page': {
    title: 'Duoryn on one page',
    summary: 'The short guide. What duoryn guide prints for people in a hurry and for assistants.',
    head: 'Duoryn on one page — The short guide for people and assistants',
    description:
      'Read the short guide to Duoryn. A complete program, what other languages do differently, a web service, tests and the limits on one page.',
  },
  language: {
    title: 'Language guide',
    summary:
      'Every form of the language with short examples, from variables to WebSocket and background jobs.',
    head: 'Duoryn language guide — Types, errors, services and jobs',
    description:
      'Learn every form of Duoryn with examples. Records, enums, patterns, maps, errors, permissions, HTTP services, WebSocket, databases, jobs and tests.',
  },
  errors: {
    title: 'Error messages',
    summary: 'Every code of the compiler with its cause and the way to repair it.',
    head: 'Duoryn error messages — Every code with its cause and repair',
    description:
      'Look up an error of the Duoryn compiler by its code. Each one has the cause, an example and the way to repair it. Failures of running programs too.',
  },
  memory: {
    title: 'Memory',
    summary: 'When a value is released, what a memory limit promises and how to look at a program.',
    head: 'Memory in Duoryn — Release, limits and measurements',
    description:
      'See when Duoryn releases a value, how snapshots share storage, what a memory limit promises and how to explain and measure a program.',
  },
  architecture: {
    title: 'Compiler and server',
    summary: 'The passes of the compiler, how it builds itself, the server, the store and their limits.',
    head: 'Inside Duoryn — Compiler, server and store',
    description:
      'Read how the Duoryn compiler works and builds itself, how the server isolates requests, how the store survives a crash and which limits apply.',
  },
  services: {
    title: 'Services on Linux',
    summary: 'Run a service with systemd, a container and a proxy. Logs, metrics and outgoing requests.',
    head: 'Run a Duoryn service on Linux — systemd, containers and nginx',
    description:
      'Run a Duoryn program as a service with systemd or in a container behind nginx. Set deadlines, collect logs and metrics and call other services.',
  },
  production: {
    title: 'Production readiness',
    summary: 'What has been tested, what is still open and what you should not use Duoryn for yet.',
    head: 'Is Duoryn ready for production? — Tests, limits and open points',
    description:
      'Read what has been tested in Duoryn, how it behaved under load, power loss and damaged files, what is still open and where you should wait.',
  },
  versions: {
    title: 'Versions and support',
    summary: 'What a new version may change, which one gets repairs, and what happens to your data.',
    head: 'Duoryn versions and support — Changes, repairs and your data',
    description:
      'Read what may change between versions of Duoryn, which version gets security repairs, how long stores stay readable and what version 1.0 promises.',
  },
} as const
export type Guide = keyof typeof guides
export const guideKeys = Object.keys(guides) as Guide[]
export const guidePath = <K extends Guide>(key: K) => `/docs/${key}` as const

const pages = [
  '/',
  '/get-started',
  '/docs/learn',
  '/docs/service',
  '/docs',
  '/docs/overview',
  '/docs/one-page',
  '/docs/language',
  '/docs/functions',
  '/docs/errors',
  '/docs/memory',
  '/docs/architecture',
  '/docs/services',
  '/docs/production',
  '/docs/versions',
  '/examples',
  '/playground',
  '/compare',
  '/compare/mistakes',
  '/benchmarks',
  '/ai',
  '/brand',
] as const
type Page = (typeof pages)[number]
export type Route = Page | ReturnType<typeof topicPath>
export const routes: Route[] = pages.flatMap((path) =>
  path === '/docs/functions' ? [path, ...topics.map(({ key }) => topicPath(key))] : [path],
)
const stack = (title: string) =>
  title + '. Stacked pages, one of them glowing, stand for the guides of Duoryn.'
const imageDescriptions = {
  '/': 'Blue memory blocks dissolve above two retained blocks. Duoryn keeps only what you need.',
  '/get-started': 'Get started with Duoryn. A staircase of blocks leads up to a glowing cube.',
  '/docs/learn': 'Learn Duoryn. Nine blocks form a staircase around a glowing one.',
  '/docs/service': 'Build a small service. Four separate blocks stand in a row, one of them glowing.',
  '/docs': 'Duoryn documentation. Stacked pages stand for the guides.',
  '/docs/functions': stack('All functions by topic'),
  '/docs/overview': stack(guides.overview.title),
  '/docs/one-page': stack(guides['one-page'].title),
  '/docs/language': stack(guides.language.title),
  '/docs/errors': stack(guides.errors.title),
  '/docs/memory': stack(guides.memory.title),
  '/docs/architecture': stack(guides.architecture.title),
  '/docs/services': stack(guides.services.title),
  '/docs/production': stack(guides.production.title),
  '/docs/versions': stack(guides.versions.title),
  '/examples': 'Duoryn examples. Six blocks float in a circle around a glowing one.',
  '/playground': 'The Duoryn playground. A terminal prompt floats above a circuit board.',
  '/compare': 'Duoryn, C, C++, Rust and Zig. Four towers of different heights, the smallest one glowing.',
  '/compare/mistakes':
    'Fifteen mistakes in five languages. Four towers of different heights, the smallest one glowing.',
  '/benchmarks': 'Duoryn benchmarks. An illustrated bar chart stands for the measurements.',
  '/ai': 'Duoryn for AI assistants. A network of connected nodes floats above the processor.',
  '/brand': 'Duoryn brand assets. The blue and mint Duoryn icon floats above a circuit board.',
} satisfies Record<Page, string>
const describeImage = (route: Route) =>
  route in imageDescriptions ? imageDescriptions[route as Page] : stack(topicOf(route)!.title + ' in Duoryn')
const pageNames: Partial<Record<Route, string>> = {
  '/': 'Duoryn',
  '/get-started': 'Get started',
  '/docs/learn': 'Learn Duoryn',
  '/docs/service': 'Build a small service',
  '/docs/functions': 'Functions',
  '/compare/mistakes': 'Fifteen mistakes in five languages',
  '/brand': 'Brand assets',
}
export const titles = {
  hello: 'Hello world',
  service: 'JSON service',
  orders: 'States',
  report: 'JSON report',
  shop: 'Records',
  results: 'Lists and results',
  future: 'Memory',
  blocks: 'Snapshots',
  retention: 'Return contracts',
  ai: 'AI inference',
}
export const explanations = {
  hello: 'Start with a function that prints one line to the console.',
  service:
    'Read an order from JSON, check it and answer with its total. Four processes share the port, and a request that fails cannot harm another one.',
  orders:
    'Give every state of an order a name and its own data. The compiler refuses a match that forgets one of them.',
  report:
    'Turn JSON into records and add up what every customer has spent. A wrong field gives an error with its exact place.',
  shop: 'Use a record and a list to total the price of two items.',
  results: 'Update a score while the first round stays as it was. Handle an empty list with Result.',
  future: 'Scan 64 MiB and keep just the first and last bytes for later reads.',
  blocks: 'Change one byte while two overlapping views keep their original contents.',
  retention: 'Ask the compiler to check a 16-byte limit on the returned value.',
  ai: 'Combine three inputs with learned weights, a bias and a ReLU activation.',
}
export type Sample = keyof typeof titles
export function pageSchema(path: string) {
  const route = routes.find((r) => r === path)
  if (!route) return
  const name =
    navigation.find(([url]) => url === route)?.[1] ??
    pageNames[route] ??
    topicOf(route)?.title ??
    guides[route.slice('/docs/'.length) as Guide].title
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@type': route === '/examples' || route === '/docs/functions' ? 'CollectionPage' : 'WebPage',
    '@id': site + route + '#page',
    url: site + route,
    name,
    inLanguage: 'en',
    isPartOf: { '@id': site + '/#website' },
    about: { '@id': site + '/#language' },
    primaryImageOfPage: {
      '@type': 'ImageObject',
      url: site + '/og' + (route === '/' ? '/index' : route) + '.png',
      width: 1200,
      height: 630,
      caption: describeImage(route),
    },
  }).replaceAll('<', '\\u003c')
}
export function metadata(path: Route, title: string, description: string) {
  const url = site + path
  const alt = describeImage(path)
  return {
    title,
    description,
    links: [{ rel: 'canonical', href: url }],
    meta: [
      { name: 'robots', content: 'max-image-preview:large' },
      { property: 'og:title', content: title },
      { property: 'og:description', content: description },
      { property: 'og:url', content: url },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary_large_image' },
      { name: 'twitter:title', content: title },
      { name: 'twitter:description', content: description },
      { name: 'twitter:image:alt', content: alt },
    ],
  }
}
