import { readdirSync, readFileSync, writeFileSync } from 'node:fs'

// The first step of the build. The routes, the menu, the search and the previews need the list of
// pages before anything else. It does not stand in src/generated, because Bun looks into a folder
// only once, and the next step fills that one.
const order = {
  syntax: [
    ...['first-program', 'values', 'decisions-and-loops', 'functions', 'lists-and-maps'],
    ...['records-and-enums', 'errors', 'permissions', 'files-and-packages', 'tests'],
  ],
  functions: [
    ...['numbers', 'text', 'bytes', 'lists', 'maps', 'options-and-results', 'vectors'],
    ...['json', 'files', 'store', 'hashes'],
    ...['console', 'parallel-work', 'connections', 'testing', 'memory', 'shared-memory'],
    ...['machine', 'windows-system'],
  ],
  libraries: [
    ...[
      'http',
      'web',
      'client',
      'https',
      'certificates',
      'grpc',
      'proxy',
      'websocket',
      'mail',
      'metrics',
      'udp',
      'tls',
    ],
    ...['ui', 'controls', 'tables-and-files', 'draw', 'window', 'dbus'],
    ...['postgres', 'mysql', 'redis', 'kafka', 'mqtt', 's3', 'atomic'],
    ...['jobs', 'pgjobs', 'cron', 'process'],
    ...['json', 'csv', 'pattern', 'compress', 'png', 'binary', 'utf16', 'unicode'],
    ...['decimal', 'math', 'time'],
    ...['crypto', 'quantum'],
  ],
  tools: ['finished-app', 'install-files', 'programs-for-windows', 'commands', 'editor', 'javascript'],
}
const pages = Object.entries(order).flatMap(([section, keys]) => {
  const extra = readdirSync('docs/' + section).filter((name) => !keys.includes(name.replace(/\.md$/, '')))
  if (extra.length) throw Error('Give these pages a place in scripts/prepare.ts: ' + extra.join(', '))
  return keys.map((key) => {
    const [, header = ''] = readFileSync(`docs/${section}/${key}.md`, 'utf8').split('---\n')
    const field = (name: string) => new RegExp(`^${name}: (.+)$`, 'm').exec(header)?.[1] ?? ''
    return {
      // The playground names an example ID.FUNCTION, see topicPath.
      id: { syntax: 'syntax-', functions: '', libraries: 'use-', tools: 'tools-' }[section] + key,
      section,
      key,
      path: `/docs/${section}/${key}`,
      title: field('title'),
      group: field('group'),
      summary: field('summary'),
      from: field('from'),
      // What a program loads with `use`. Most pages have the name of their module, and the others show all of theirs.
      uses:
        section !== 'libraries'
          ? []
          : field('module').split(', ').includes(key)
            ? [key]
            : field('module').split(', '),
    }
  })
})
writeFileSync('src/lib/topics.json', JSON.stringify(pages, null, 2) + '\n')
