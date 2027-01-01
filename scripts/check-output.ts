import { readFileSync, existsSync, readdirSync } from 'node:fs'
import { homedir } from 'node:os'
import assert from 'node:assert/strict'
import { benchmarkSource, guideKeys, guidePath, repository, site, routes } from '../src/lib/site'
import { docPages } from '../src/lib/docs'
import { lessons } from '../src/lib/lessons'
import { steps } from '../src/lib/service'
import { mistakes } from '../src/lib/mistakes'
import { compared, headline, measuredWith, serverKeys } from '../src/lib/results'
import { assets, brandPath, sizes, surfaces } from '../src/lib/brand'
import {
  compilerBytes,
  digest,
  archive,
  hash,
  samples,
  assetUrl,
  downloads,
  releasePage,
  moduleDownload,
  editorDownload,
} from './release'
import { localRunner, outputDir } from './target'

const root = outputDir(localRunner) + '/static'
const page = (path: string) => (path === '/' ? '/index.html' : path + '.html')
const read = (path: string) => readFileSync(root + path, 'utf8')
const urlPath = (path: string) => (path === '/404' || routes.some((r) => r === path) ? page(path) : path)
function internal(href: string, from: string) {
  const u = new URL(href, site + from)
  if (u.origin !== site) return
  const path = urlPath(u.pathname)
  assert.ok(existsSync(root + path), `Missing ${href} linked from ${from}`)
  if (u.hash)
    assert.ok(read(path).includes(`id="${u.hash.slice(1)}"`), `Missing anchor ${href} linked from ${from}`)
}
assert.equal(site, 'https://www.duoryn.com')
for (const name of ['languages', 'examples']) {
  assert.equal(read('/data/' + name + '.json'), readFileSync('release/' + name + '.json', 'utf8'))
}
for (const entry of readdirSync(root, { recursive: true, withFileTypes: true })) {
  const file = entry.parentPath + '/' + entry.name
  assert(!entry.isSymbolicLink(), 'Unexpected symlink in static output at ' + file)
  assert(
    file.endsWith('/docs/functions') ||
      !/^(?:_worker\.js|functions|server|\.runtime|api|wrangler\.(?:toml|jsonc?))$/.test(entry.name),
    'Server file in static output at ' + file,
  )
  if (!localRunner && entry.name.endsWith('.js')) {
    assert(!readFileSync(file, 'utf8').includes('/api/run'), 'Local runner in public bundle at ' + file)
  }
}
assert(!existsSync('functions'), 'Keep Pages Functions out of the static site')
const pageTitles = new Set<string>()
const descriptions = new Set<string>()
const previews = new Set<string>()
const sitemap = Array.from(read('/sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g), (m) => m[1])
assert.deepEqual(
  sitemap,
  routes.map((route) => site + route),
)
function verifyMetadata(html: string, route: string) {
  const url = site + route
  const head = html.split('</head>')[0]!
  const tags = new Map<string, string>()
  for (const [, name, value] of head.matchAll(/<meta (?:name|property)="([^"]+)" content="([^"]*)"/g)) {
    assert(!tags.has(name!), `Repeated ${name} at ${route}`)
    tags.set(name!, value!)
  }
  const title = head.match(/<title>([^<]+)<\/title>/)?.[1]
  const description = tags.get('description')
  assert(title && !pageTitles.has(title), 'Missing or repeated title at ' + route)
  assert(description && !descriptions.has(description), 'Missing or repeated description at ' + route)
  pageTitles.add(title)
  descriptions.add(description)
  assert.equal(tags.get('robots'), 'max-image-preview:large')
  assert.equal(tags.get('og:url'), url)
  for (const prefix of ['og', 'twitter']) {
    assert.equal(tags.get(prefix + ':title'), title)
    assert.equal(tags.get(prefix + ':description'), description)
    assert(tags.get(prefix + ':image:alt'))
  }
  assert.equal(tags.get('twitter:card'), 'summary_large_image')
  assert.equal(tags.get('og:image:type'), 'image/png')
  const image = tags.get('og:image')
  assert(image && image.startsWith(site + '/og/'))
  assert.equal(tags.get('twitter:image'), image)
  const png = readFileSync(root + new URL(image).pathname)
  assert.equal(png.readUInt32BE(0), 0x89504e47)
  assert.equal(png.readUInt32BE(16), 1200)
  assert.equal(png.readUInt32BE(20), 630)
  assert.equal(tags.get('og:image:width'), '1200')
  assert.equal(tags.get('og:image:height'), '630')
  assert(!previews.has(hash(png)), 'Repeated preview artwork at ' + route)
  previews.add(hash(png))
  const schemas = Array.from(html.matchAll(/<script type="application\/ld\+json">([^<]+)<\/script>/g), (m) =>
    JSON.parse(m[1]!),
  )
  const website = schemas.find((s) => s['@type'] === 'WebSite')
  const pageInfo = schemas.find((s) => s['@type'] === 'WebPage' || s['@type'] === 'CollectionPage')
  assert.equal(website?.url, site + '/')
  assert.equal(website.about['@type'], 'ComputerLanguage')
  internal(website.publisher.logo, route)
  assert.equal(pageInfo?.url, url)
  assert.equal(pageInfo.isPartOf['@id'], website['@id'])
  assert.equal(pageInfo.primaryImageOfPage.url, image)
}
for (const path of [...routes, '/404']) {
  const html = read(page(path))
  assert(html.startsWith('<!doctype html><html lang="en">'))
  assert(html.includes('<main id="main"'))
  assert(html.split('<footer>')[1]?.includes('href="/brand"'), 'Missing brand link on ' + path)
  assert.equal((html.match(/<h1[ >]/g) ?? []).length, 1, `Missing or repeated heading at ${path}`)
  const ids = Array.from(html.matchAll(/ id="([^"]+)"/g), (m) => m[1]!)
  const repeated = ids.filter((id, i) => ids.indexOf(id) !== i)
  assert.deepEqual(repeated, [], 'Repeated ids at ' + path)
  assert(!html.includes(homedir() + '/') && !html.includes(process.cwd() + '/'))
  // An option of a compiler is called -fsanitize=undefined.
  assert(!/(?<!=)undefined<\//.test(html))
  assert(!/https?:\/\/duoryn\.com\b/.test(html), 'Unexpected apex URL at ' + path)
  if (path !== '/404') {
    assert(html.includes(`rel="canonical" href="${site}${path}"`), `No canonical URL at ${path}`)
    verifyMetadata(html, path)
  } else {
    assert(html.includes('name="robots" content="noindex"'))
  }
  for (const [, target] of html.matchAll(/(?:src|href)="([^"]+)"/g)) internal(target!, path)
}
for (const f of [
  '/llms.txt',
  '/llms-full.txt',
  '/docs/learn.md',
  '/docs/service.md',
  '/docs/comparison.md',
  ...guideKeys.map((k) => '/docs/' + k + '.md'),
]) {
  assert(!/https?:\/\/duoryn\.com\b/.test(read(f)), 'Unexpected apex URL in ' + f)
  for (const [, url] of read(f).matchAll(/\]\((https:\/\/[^)]+)\)/g)) internal(url!, f)
}
const meta = JSON.parse(read('/duoryn.json'))
const guide = read('/docs/overview.md')
const docs = read('/docs/overview.html')
assert.equal(meta.docs[0], site + '/docs/overview.md')
assert(read('/llms-full.txt').includes(guide) && read('/llms.txt').includes(meta.docs[0]))
assert(!guide.includes('{{') && !guide.includes('<figure'))
for (const part of ['reads', 'rss', 'pages', 'build'])
  assert(docs.includes('class="overview-figure overview-' + part + '"'))
for (const text of ['E304', '67,108,862', '0 bytes', '1 byte', '2 bytes', '64 MiB'])
  assert(docs.includes(text) && guide.includes(text), 'Missing from the overview — ' + text)
assert.equal(meta.brandAssets, site + '/brand')
assert.equal(meta.benchmarkSource, benchmarkSource)
assert(read('/benchmarks.html').includes('href="' + benchmarkSource + '"'))
assert(read('/compare.html').includes(benchmarkSource + '/buffer'))
for (const key of guideKeys) {
  const html = read(page(guidePath(key)))
  const chapters = html.split('<h2 id="').length - 1
  assert(chapters >= 3, 'Missing chapters in the guide ' + key)
}
// Every page of the documentation shows the same whole menu, and every topic is in it.
const menuOf = (html: string) =>
  (/<aside class="pm-docs-nav"[\s\S]*?<\/aside>/.exec(html)?.[0] ?? '').replaceAll(' aria-current="page"', '')
const menu = menuOf(read('/docs.html'))
assert.equal(
  new Set(docPages.map(({ path }) => path)).size,
  docPages.length,
  'A page stands twice in the menu',
)
for (const { path } of docPages) {
  assert(menu.includes('href="' + path + '"'), 'Not in the menu ' + path)
  const html = read(page(path))
  assert.equal(menuOf(html), menu, 'Another menu on ' + path)
  assert.equal(html.split(' aria-current="page"').length - 1 > 0, true, 'No mark in the menu of ' + path)
}
for (const path of routes)
  if (path.startsWith('/docs'))
    assert(
      docPages.some((p) => p.path === path),
      'Missing in the menu ' + path,
    )
const brand = read('/brand.html')
const files = new Set<string>()
for (const asset of assets) {
  const { width, height } = sizes[asset]
  for (const surface of surfaces) {
    const path = brandPath(asset, surface)
    const vector = read(path + '.svg')
    const png = readFileSync(root + path + '.png')
    assert(brand.includes('href="' + path + '.svg"') && brand.includes('href="' + path + '.png"'))
    assert(vector.includes(`viewBox="0 0 ${width} ${height}"`))
    assert(!/<(?:text|script|image|foreignObject)\b|href=/.test(vector))
    assert.equal(vector.split('<path ').length - 1, asset === 'logo' ? 4 : 3)
    assert.equal(png.readUInt32BE(0), 0x89504e47)
    assert.equal(png.readUInt32BE(16), width)
    assert.equal(png.readUInt32BE(20), height)
    files.add(hash(png))
  }
}
assert.equal(files.size, 4, 'Duplicated brand variants')
const { readCases } = JSON.parse(read('/data/examples.json'))
assert.deepEqual(
  readCases.map((item: { liveBytes: number }) => item.liveBytes),
  [0, 1, 2, 67108864],
)
for (const item of readCases) assert(read('/index.html').includes(item.expression))
for (const path of ['/', '/compare']) {
  const html = read(page(path))
  assert.equal(html.split('class="mistake-row"').length - 1, mistakes.length)
  for (const { id } of mistakes) assert(html.includes(`href="/compare/mistakes#${id}"`))
  assert.equal(html.split('class="layer-card"').length - 1, compared.length)
  assert.equal(html.split('class="barrow"').length - 1, serverKeys.length)
}
const cases = read('/compare/mistakes.html')
for (const { id, programs } of mistakes) {
  assert(cases.includes(`id="${id}"`))
  for (const language of compared)
    if (programs[language].code)
      assert(cases.includes(`${benchmarkSource.replace('/tree/', '/blob/')}/mistakes/${id}.`))
}
assert.equal(read('/compare.html').split('class="buffer-row"').length - 1, compared.length)
assert.equal(meta.download.sha256, digest)
assert.equal(meta.download.url, assetUrl(archive))
assert.equal(meta.releasePage, releasePage)
assert.deepEqual(meta.downloads, downloads)
assert.equal(meta.osSupport.native.length, 2)
assert.equal(meta.osSupport.portable.length, 4)
const setup = read('/get-started.html')
for (const url of [
  releasePage,
  assetUrl('SHA256SUMS'),
  moduleDownload.url,
  editorDownload.url,
  ...downloads.map((d) => d.url),
]) {
  assert(setup.includes('href="' + url + '"'), 'Missing GitHub release link ' + url)
}
assert(!setup.includes('href="/downloads/'))
assert(!existsSync(root + '/downloads'))
// The lessons stood outside of the documentation before.
for (const line of read('/_redirects').trim().split('\n')) {
  const [from = '', to = '', status] = line.split(' ')
  assert.equal(status, '301')
  assert(!routes.some((route) => route === from), 'A page and a redirect at ' + from)
  internal(to, '/_redirects')
}
assert.equal(meta.languageModelContext, site + '/llms-full.txt')
assert(read('/robots.txt').includes('Sitemap: ' + site + '/sitemap.xml'))
for (const link of [
  ...meta.docs,
  ...meta.measurements,
  ...meta.examples.map((item: { source: string }) => item.source),
]) {
  assert.equal(new URL(link).origin, site)
  internal(link, '/duoryn.json')
}
for (const name of samples) assert(read('/llms-full.txt').includes(read('/examples/' + name + '.duo')))
assert(!existsSync(root + '/.runtime') && !existsSync(root + '/api/run'))
const playground = read('/playground.html')
for (const action of ['check', 'run', 'explain']) assert(playground.includes('data-action="' + action + '"'))
assert(
  playground.includes('id="stdin"') &&
    playground.includes('id="stop"') &&
    playground.includes('id="download-source"'),
)
assert.equal(read('/docs/learn.html').split('class="lesson"').length - 1, lessons.length)
assert.equal(read('/docs/service.html').split('class="lesson step"').length - 1, steps.length)
assert(read('/llms-full.txt').includes(read('/docs/learn.md')))
assert(read('/docs/production.html').includes('id="a-day-under-load"'))
assert(read('/docs/production.md').includes('## A day under load'))
for (const path of [guidePath('one-page'), '/docs/libraries/mail'])
  assert(/<!--email_off-->[\s\S]*@[\s\S]*<!--\/email_off-->/.test(read(page(path))))
// RFC 9116 wants a date after which nobody relies on this file. Renew it in time.
const contact = read('/.well-known/security.txt')
assert(contact.includes('Contact: ' + repository + '/security/advisories/new\n'))
const expires = Date.parse(/^Expires: (.+)$/m.exec(contact)?.[1] ?? '')
assert(expires > Date.now() + 30 * 86400000, 'Renew the date in public/.well-known/security.txt')
if (!localRunner) {
  const worker = playground.match(/data-worker="([^"]+\.js)"/)?.[1]
  assert(worker)
  const compiler = read(worker).match(/\/generated\/duoryn-[a-f0-9]+\.wasm/)?.[0]
  assert(compiler)
  assert(WebAssembly.validate(new Uint8Array(readFileSync(root + compiler))))
  const headers = read('/_headers')
  assert(headers.includes('Strict-Transport-Security: max-age=31536000'))
  assert(headers.includes('Permissions-Policy: camera=()'))
  assert(headers.includes("'wasm-unsafe-eval'") && !headers.includes("'unsafe-eval'"))
}

// What the start page says has to fit the release. A new module of the library needs a line here,
// with a title of the start page, or it is a helper that the page leaves out.
const titles: Record<string, string | null> = {
  atomic: null,
  binary: null,
  certificates: 'Certificates of your own',
  client: 'HTTP client',
  compress: null,
  cron: 'Jobs and schedules',
  crypto: 'Keys and signatures',
  csv: null,
  dbus: null,
  decimal: 'Exact amounts',
  draw: null,
  font: null,
  grpc: 'gRPC',
  hpack: null,
  http: 'HTTP server',
  http2: 'HTTP server',
  http2line: null,
  https: 'HTTP server',
  jobrules: 'Jobs and schedules',
  jobs: 'Jobs and schedules',
  json: 'JSON to records',
  kafka: 'Kafka',
  mail: 'Mail',
  math: null,
  metrics: 'Metrics and logs',
  mqtt: 'MQTT',
  mysql: 'MySQL and MariaDB',
  pattern: 'Patterns',
  pgjobs: 'Jobs and schedules',
  png: null,
  postgres: 'PostgreSQL',
  process: null,
  protobuf: 'gRPC',
  proxy: 'Passing requests on',
  quantum: 'Keys and signatures',
  redis: 'Redis',
  s3: 'Object stores',
  time: null,
  tls: 'HTTP client',
  udp: null,
  ui: 'Windows on the desktop',
  uibar: null,
  uifiles: null,
  uiparts: null,
  uireader: null,
  uitable: null,
  unicode: null,
  unpack: null,
  utf16: null,
  web: 'HTTP server',
  websocket: 'WebSocket',
  window: null,
}
const { modules } = JSON.parse(readFileSync('release/functions.json', 'utf8')) as { modules: object }
assert.deepEqual(
  Object.keys(modules).sort(),
  Object.keys(titles).sort(),
  'Modules that the start page does not know',
)
const start = read('/index.html')
for (const title of Object.values(titles))
  if (title) assert(start.includes('>' + title + '</a>'), 'The start page does not name ' + title)
assert(start.includes((compilerBytes / 1e6).toFixed(1) + ' MB'), 'Wrong size of the compiler')
for (const path of ['/index.html', '/benchmarks.html', '/compare.html'])
  assert(read(path).includes(measuredWith), path + ' does not say with which version it was measured')
for (const path of ['/index.html', '/ai.html'])
  assert(read(path).includes(headline[2]!.value + ' seconds'), path + ' names another time for a build')

console.log(
  `Verified ${routes.length} static pages, ${previews.size} preview cards, metadata, 404, links, AI context and release digest.`,
)
