import { readdirSync, readFileSync, writeFileSync } from 'node:fs'

// The first step of the build. The routes, the search and the previews need the list of topics
// before anything else. It does not stand in src/generated, because Bun looks into a folder only
// once, and the next step fills that one.
const order = [
  ...['basics', 'numbers', 'exact-numbers', 'math', 'text', 'text-patterns', 'utf16', 'bytes'],
  ...['lists', 'maps', 'options-and-results'],
  ...['json', 'json-values', 'csv', 'compression', 'console', 'dates-and-times', 'files'],
  ...[
    'other-programs',
    'tests',
    'memory',
    'shared-memory',
    'store',
    'postgres',
    'mysql',
    'redis',
    'object-storage',
  ],
  ...[
    'jobs',
    'postgres-jobs',
    'http-server',
    'web-helpers',
    'passing-requests-on',
    'http-requests',
    'https-server',
    'websocket',
  ],
  ...['connections', 'udp-packets', 'tls', 'mail', 'metrics', 'hashes', 'crypto', 'quantum'],
]
const written = readdirSync('docs/functions').map((name) => name.replace(/\.md$/, ''))
const extra = written.filter((key) => !order.includes(key))
if (extra.length) throw Error('Give these topics a place in scripts/prepare.ts: ' + extra.join(', '))
const topics = order.map((key) => {
  const source = readFileSync(`docs/functions/${key}.md`, 'utf8')
  const field = (name: string) =>
    new RegExp(`^${name}: (.+)$`, 'm').exec(source.split('\n---\n')[0]!)?.[1] ?? ''
  return { key, title: field('title'), group: field('group'), summary: field('summary'), from: field('from') }
})
writeFileSync('src/lib/topics.json', JSON.stringify(topics, null, 2) + '\n')
