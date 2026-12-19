export const site = 'https://www.duoryn.com'
// Keep the program links aligned with this release's measurement snapshot.
export const benchmarkSource =
  'https://github.com/duoryn/benchmarks/tree/422491e0d3f09f8493d9fd81c632c8fc3ad1b126'
export const benchmarkLanguages = ['Duoryn 0.4', 'C', 'C++', 'Rust', 'Zig'] as const
export const navigation = [
  ['/learn', 'Learn'],
  ['/docs', 'Docs'],
  ['/examples', 'Examples'],
  ['/playground', 'Playground'],
  ['/benchmarks', 'Benchmarks'],
  ['/ai', 'For AI'],
] as const
export const routes = ['/', '/get-started', ...navigation.map(([url]) => url), '/brand'] as const
export type Route = (typeof routes)[number]
const imageDescriptions = {
  '/': 'Blue memory blocks dissolve above two retained blocks. Duoryn keeps only what you need.',
  '/get-started': 'Get started with Duoryn. A staircase of blocks leads up to a glowing cube.',
  '/learn': 'Learn Duoryn. Nine blocks represent the nine hands-on lessons.',
  '/docs': 'Duoryn language documentation. Stacked pages illustrate the syntax and memory guides.',
  '/examples': 'Seven Duoryn examples represented by seven floating blocks.',
  '/playground': 'The Duoryn playground. A terminal prompt floats above a circuit board.',
  '/benchmarks': 'Duoryn benchmarks. An illustrated bar chart represents the performance measurements.',
  '/ai': 'Duoryn for AI assistants. A network of connected nodes floats above the processor.',
  '/brand': 'Duoryn brand assets. The blue and mint Duoryn icon floats above a circuit board.',
} satisfies Record<Route, string>
export const topicNames = {
  overview: 'How Duoryn works',
  language: 'Language',
  memory: 'Memory',
  architecture: 'Compiler',
}
export const titles = {
  future: 'Memory',
  hello: 'Hello world',
  shop: 'Records',
  ai: 'AI inference',
  blocks: 'Snapshots',
  retention: 'Return contracts',
  results: 'Lists and results',
}
export const explanations = {
  future: 'Scan 64 MiB and keep just the first and last bytes for later reads.',
  hello: 'Start with a function that prints one line to the console.',
  shop: 'Use a record, a list and a loop to total the price of two items.',
  ai: 'Combine three inputs with learned weights, a bias and a ReLU activation.',
  blocks: 'Change one byte while two overlapping views keep their original contents.',
  results: 'Update a score while keeping the first round intact. Handle an empty list with Result.',
  retention: 'Ask the compiler to check a 16-byte limit on the returned value.',
}
export type Sample = keyof typeof titles
export function pageSchema(path: string) {
  const route = routes.find((r) => r === path)
  if (!route) return
  const name =
    navigation.find(([url]) => url === route)?.[1] ??
    (route === '/' ? 'Duoryn' : route === '/brand' ? 'Brand assets' : 'Get started')
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@type': route === '/examples' ? 'CollectionPage' : 'WebPage',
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
      caption: imageDescriptions[route],
    },
  }).replaceAll('<', '\\u003c')
}
export function metadata(path: Route, title: string, description: string) {
  const url = site + path
  const alt = imageDescriptions[path]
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
