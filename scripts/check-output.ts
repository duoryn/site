import { readFileSync, existsSync, readdirSync } from 'node:fs'
import { homedir } from 'node:os'
import assert from 'node:assert/strict'
import { benchmarkSource, site, routes } from '../src/lib/site'
import { assets, brandPath, sizes, surfaces } from '../src/lib/brand'
import {
  digest,
  archive,
  hash,
  samples,
  guides,
  assetUrl,
  downloads,
  releasePage,
  moduleDownload,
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
for (const name of ['development', 'development-many', 'matched-development']) {
  assert.equal(read('/data/' + name + '.json'), readFileSync('release/' + name + '.json', 'utf8'))
}
assert(read('/benchmarks.html').includes('Reading a 256 MiB log'))
for (const entry of readdirSync(root, { recursive: true, withFileTypes: true })) {
  const file = entry.parentPath + '/' + entry.name
  assert(!entry.isSymbolicLink(), 'Unexpected symlink in static output at ' + file)
  assert(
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
  assert(!html.includes(homedir() + '/') && !html.includes(process.cwd() + '/'))
  assert(!html.includes('undefined</'))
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
  ...guides.map((k) => '/docs/' + k + '.md'),
]) {
  assert(!/https?:\/\/duoryn\.com\b/.test(read(f)), 'Unexpected apex URL in ' + f)
  for (const [, url] of read(f).matchAll(/\]\((https:\/\/[^)]+)\)/g)) internal(url!, f)
}
const meta = JSON.parse(read('/duoryn.json'))
const guide = read('/docs/overview.md')
const docs = read('/docs.html')
assert.equal(meta.docs[0], site + '/docs/overview.md')
assert(read('/llms-full.txt').includes(guide) && read('/llms.txt').includes(meta.docs[0]))
assert(!guide.includes('{{') && !guide.includes('<figure'))
for (const part of ['reads', 'rss', 'pages', 'build'])
  assert(docs.includes('class="overview-figure overview-' + part + '"'))
for (const text of ['E304', '67,108,862', '132,404', '65,580', '0 bytes', '1 byte', '2 bytes', '64 MiB'])
  assert(docs.includes(text) && guide.includes(text), 'Missing from the overview — ' + text)
assert.equal(meta.brandAssets, site + '/brand')
assert.equal(meta.benchmarkSource, benchmarkSource)
for (const task of ['buffer', 'arithmetic'])
  assert(read('/benchmarks.html').includes(benchmarkSource + '/benchmarks/' + task))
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
const { bufferBenchmark: comparison, readCases } = JSON.parse(read('/data/examples.json'))
assert.deepEqual(
  readCases.map((item: { liveBytes: number }) => item.liveBytes),
  [0, 1, 2, 67108864],
)
for (const item of readCases) assert(read('/index.html').includes(item.expression))
const buffer = JSON.parse(read('/data/results.json')).buffer
for (const sample of Object.values<{ median_ms: number }>(buffer.languages)) {
  const time = sample.median_ms.toFixed(3) + ' ms'
  assert(guide.includes(time) && docs.includes(time), 'Stale comparison in overview — ' + time)
}
assert.equal(comparison.input, 64 * 1024 * 1024)
assert.equal(comparison.input, buffer.input)
assert.equal(comparison.output, buffer.output)
assert.equal(comparison.stats.copied_bytes, 16)
assert.equal(comparison.stats.live_bytes, 0)
for (const path of ['/', '/benchmarks']) {
  const html = read(page(path))
  assert.equal(html.split('class="buffer-row"').length - 1, 5)
  assert(html.includes(buffer.output.toLocaleString('en-US')))
}
assert.equal(meta.download.sha256, digest)
assert.equal(meta.download.url, assetUrl(archive))
assert.equal(meta.releasePage, releasePage)
assert.deepEqual(meta.downloads, downloads)
assert.equal(meta.osSupport.portable.length, 5)
const setup = read('/get-started.html')
for (const url of [releasePage, assetUrl('SHA256SUMS'), moduleDownload.url, ...downloads.map((d) => d.url)]) {
  assert(setup.includes('href="' + url + '"'), 'Missing GitHub release link ' + url)
}
assert(!setup.includes('href="/downloads/'))
assert(!existsSync(root + '/downloads'))
for (const name of [archive, archive + '.sha256']) {
  assert(read('/_redirects').includes('/downloads/' + name + ' ' + assetUrl(name) + ' 302'))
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
const lessons = read('/learn.html')
assert.equal(lessons.split('class="lesson"').length - 1, 9)
assert(read('/llms-full.txt').includes(read('/docs/learn.md')))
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
console.log(
  `Verified ${routes.length} static pages, ${previews.size} preview cards, metadata, 404, links, AI context and release digest.`,
)
