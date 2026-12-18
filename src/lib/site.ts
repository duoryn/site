export const site = 'https://www.duoryn.com'
export const benchmarkLanguages = ['Duoryn 0.4', 'C', 'C++', 'Rust', 'Zig'] as const
export const navigation = [
  ['/docs', 'Docs'],
  ['/examples', 'Examples'],
  ['/playground', 'Playground'],
  ['/benchmarks', 'Benchmarks'],
  ['/ai', 'For AI'],
] as const
export const routes = ['/', '/get-started', ...navigation.map(([url]) => url)]
export const topicNames = { language: 'Language', memory: 'Memory', architecture: 'Compiler' }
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
export function metadata(path: string, title: string, description: string) {
  const url = site + path
  return {
    title,
    description,
    links: [{ rel: 'canonical', href: url }],
    meta: [
      { property: 'og:title', content: title },
      { property: 'og:description', content: description },
      { property: 'og:url', content: url },
      { property: 'og:type', content: 'website' },
      { property: 'og:image', content: site + '/generated/social.png' },
      { name: 'twitter:card', content: 'summary_large_image' },
    ],
  }
}
