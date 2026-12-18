import { readFileSync, existsSync } from 'node:fs'
import { homedir } from 'node:os'
import assert from 'node:assert/strict'
import { site, routes } from '../src/lib/site'
import { digest, archive, hash, samples, guides } from './release'

const root = 'dist/static'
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
for (const path of [...routes, '/404']) {
  const html = read(page(path))
  assert.equal((html.match(/<h1[ >]/g) ?? []).length, 1, `Missing or repeated heading at ${path}`)
  assert(!html.includes(homedir() + '/') && !html.includes(process.cwd() + '/'))
  assert(!html.includes('undefined</'))
  assert(!/https?:\/\/duoryn\.com\b/.test(html), 'Unexpected apex URL at ' + path)
  if (path !== '/404') {
    assert(html.includes(`rel="canonical" href="${site}${path}"`), `No canonical URL at ${path}`)
    assert(read('/sitemap.xml').includes(`<loc>${site}${path}</loc>`))
  }
  for (const [, target] of html.matchAll(/(?:src|href)="([^"]+)"/g)) internal(target!, path)
}
for (const f of ['/llms.txt', '/llms-full.txt', ...guides.map((k) => '/docs/' + k + '.md')]) {
  assert(!/https?:\/\/duoryn\.com\b/.test(read(f)), 'Unexpected apex URL in ' + f)
  for (const [, url] of read(f).matchAll(/\]\((https:\/\/[^)]+)\)/g)) internal(url!, f)
}
const meta = JSON.parse(read('/duoryn.json'))
assert.equal(meta.download.sha256, digest)
assert.equal(meta.download.url, site + '/downloads/' + archive)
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
assert(readFileSync(root + '/generated/social.png').equals(readFileSync('scripts/social.png')))
assert.equal(hash(readFileSync(root + '/downloads/' + archive)), digest)
assert.equal(read('/downloads/' + archive + '.sha256').trim(), digest + '  ' + archive)
for (const name of samples) assert(read('/llms-full.txt').includes(read('/examples/' + name + '.duo')))
assert(!existsSync(root + '/.runtime') && !existsSync(root + '/api/run'))
const playground = read('/playground.html')
if (process.env.CF_PAGES === '1') {
  assert(playground.includes('Save main.duo') && playground.includes('Run locally'))
  assert(!playground.includes('data-action="run"') && !playground.includes('id="stdin"'))
} else {
  assert(playground.includes('data-action="run"') && playground.includes('id="stdin"'))
}
console.log(`Verified ${routes.length} routes, 404, links, AI context and release digest.`)
