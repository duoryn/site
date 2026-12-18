import { chromium, firefox, webkit, type Browser, type Page } from 'playwright-core'
import { strict as assert } from 'node:assert'
import { mkdirSync } from 'node:fs'
import { preview } from '../server/preview'
import { digest, archive, hash } from '../scripts/release'
import { routes } from '../src/lib/site'
import records from '../release/examples.json'
import type { AxeResults } from 'axe-core'

const server = preview(0)
const base = server.url.origin
const errors: string[] = []
const axErrors = new Set<string>()
mkdirSync('reports', { recursive: true })
function watch(p: Page) {
  p.setDefaultTimeout(7000)
  p.on('pageerror', (e) => errors.push(p.url() + ' ' + e.message))
  p.on('request', (req) => {
    if (!req.url().startsWith(base) && !req.url().startsWith('blob:') && !req.url().startsWith('data:'))
      errors.push('Remote request ' + req.url())
  })
}
async function fits(p: Page, width: number) {
  await p.setViewportSize({ width, height: 900 })
  await p.evaluate(() => document.fonts.ready)
  const measure = await p.evaluate(() => ({
    width: document.documentElement.clientWidth,
    content: document.documentElement.scrollWidth,
  }))
  assert(measure.content <= measure.width + 1, `Overflow on ${p.url()} at ${width} (${measure.content})`)
}
async function exercise(browser: Browser, name: string) {
  const page = await browser.newPage({ reducedMotion: 'reduce' })
  watch(page)
  await page.goto(base)
  await page.waitForFunction(() => !!customElements.get('pm-copy-button'))
  assert.equal(await page.locator('.playing').count(), 0)
  await page.locator('#tab-future').press('ArrowRight')
  assert.equal(await page.locator('#sample-hello').isVisible(), true)
  await page.locator('#tab-hello').press('Home')
  await page.click('[data-step="0"]')
  assert.equal(await page.locator('.metric strong').innerText(), '64 MiB')
  await page.click('[data-step="2"]')
  assert.equal(await page.locator('.metric strong').innerText(), '0 bytes')
  await page.click('#theme')
  await page.reload()
  assert.equal(await page.locator('html').getAttribute('data-mode'), 'light')
  await page.locator('#theme').click()
  await fits(page, 390)
  await page.locator('summary').click()
  await page.keyboard.press('Escape')
  assert(!(await page.locator('.sheet').isVisible()))
  await page.locator('summary').click()
  await page.locator('.sheet a[href="/playground"]').click()
  await page.waitForSelector('.cm-content')
  await fits(page, 390)
  await page.waitForFunction(() => !!customElements.get('pm-select'))
  const picker = page.locator('pm-select#program')
  const choose = async (key: string) => {
    const native = picker.locator('select')
    if (await native.count()) await native.selectOption(key)
    else {
      const label = await picker.locator('option[value="' + key + '"]').textContent()
      await picker.getByRole('combobox').click()
      await page.getByRole('option', { name: label!, exact: true }).click()
    }
    await page.waitForFunction(
      (expected) => new URLSearchParams(location.search).get('example') === expected,
      key,
    )
  }
  const run = async (action = 'run', state = 'ok') => {
    await page.click('[data-action="' + action + '"]')
    await page.locator('#status[data-state="' + state + '"]').waitFor()
    return page.locator('#stdout').textContent()
  }
  assert.equal(await run(), records.output.hello)
  await choose('input')
  await page.fill('#stdin', 'Delta')
  assert.equal(await run(), 'Hello, Delta!\n')
  await choose('results')
  assert.equal(await run(), records.output.results)
  await choose('future')
  assert.equal(await run(), records.output.future)
  assert.match((await run('explain'))!, /packet/)
  await choose('ai')
  assert.equal(await run(), records.output.ai)
  await fits(page, 1280)
  await choose('new')
  async function replace(code: string) {
    await page.locator('.cm-content').click()
    await page.keyboard.press('Control+a')
    await page.keyboard.insertText(code)
  }
  await replace('fn main() { print(39 + 3) }')
  assert.match((await run('check'))!, /OK/)
  await page.locator('.cm-content').press('Control+Enter')
  await page.waitForFunction(() => document.getElementById('stdout')?.textContent === '42\n')
  await page.reload()
  await page.waitForSelector('.cm-content')
  assert.equal(await run(), '42\n')
  await replace('fn main() { print(missing) }')
  await run('run', 'error')
  assert.match(await page.locator('#stderr').innerText(), /E205/)
  await page.click('#jump')
  await replace('fn main() { while true {} }')
  await page.click('[data-action="run"]')
  await page.click('#stop')
  await page.locator('#status[data-state="error"]').waitFor()
  assert.match(await page.locator('#status').innerText(), /Stopped/)
  await page.click('#clear-output')
  assert.equal(await page.locator('#status').innerText(), '')
  await choose('shop')
  assert.equal(await run(), records.output.shop)
  await page.close()
  console.log(
    name,
    'passed navigation, layout, drafts, edited code, stdin, run/check/explain, errors and stop',
  )
}
async function audit(browser: Browser) {
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 940 },
    permissions: ['clipboard-read', 'clipboard-write'],
  })
  const p = await ctx.newPage()
  watch(p)
  await p.addInitScript({ path: 'node_modules/axe-core/axe.min.js' })
  for (const path of routes) {
    await p.goto(base + path)
    if (path === '/playground') await p.waitForSelector('.cm-content')
    for (const width of [320, 360, 390, 720, 768, 840, 970, 1024, 1280, 1440]) await fits(p, width)
    if (path === '/') {
      await p.locator('.replay').waitFor()
      if (await p.locator('.playing').count()) await p.locator('.replay').click()
      await p.locator('.replay').click()
      await p.waitForSelector('.playing')
      await p.click('[data-step="1"]')
      await p.locator('#sample-future pm-copy-button button').click()
      assert.match(await p.evaluate(() => navigator.clipboard.readText()), /fn main\(\)/)
    }
    for (const [width, mode] of [
      [375, 'dark'],
      [1440, 'light'],
    ] as const) {
      await fits(p, width)
      await p.evaluate((m) => {
        document.documentElement.dataset.mode = m
      }, mode)
      await p.waitForTimeout(360)
      const violations = await p.evaluate(async () => {
        const axe = (window as unknown as { axe: { run: () => Promise<AxeResults> } }).axe
        const { violations } = await axe.run()
        return violations.map((v) => [v.id, v.nodes[0]?.target, v.nodes[0]?.failureSummary])
      })
      for (const issue of violations) axErrors.add(path + ' ' + mode + ' ' + JSON.stringify(issue))
      await p.screenshot({ path: 'reports/' + (path.slice(1) || 'home') + '-' + width + '.png' })
    }
    console.log('Checked', path)
  }
  const file = await p.request.get(base + '/downloads/' + archive)
  assert.equal(hash(await file.body()), digest)
  assert.equal((await p.request.get(base + '/missing')).status(), 404)
  const noJS = await browser.newPage({ javaScriptEnabled: false })
  await noJS.goto(base)
  assert(await noJS.locator('h1').isVisible())
  assert.match(await noJS.locator('#sample-future').innerText(), /checksum/)
  await noJS.goto(base + '/docs')
  assert(await noJS.locator('#memory').isVisible())
  await noJS.close()
  await ctx.close()
}
try {
  for (const engine of [chromium, firefox, webkit]) {
    const browser = await engine.launch(
      engine === chromium ? { executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome' } : {},
    )
    try {
      await exercise(browser, engine.name())
      if (engine === chromium) await audit(browser)
    } finally {
      await browser.close()
    }
  }
  assert.deepEqual(errors, [])
  assert.deepEqual(Array.from(axErrors), [])
  console.log('No unexpected page errors, external requests or axe violations.')
} finally {
  server.stop(true)
}
