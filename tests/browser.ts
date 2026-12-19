import { chromium, firefox, webkit, type Browser, type Page } from 'playwright-core'
import { strict as assert } from 'node:assert'
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { preview } from '../server/preview'
import { digest, archive, hash } from '../scripts/release'
import { routes } from '../src/lib/site'
import records from '../release/examples.json'
import results from '../release/results.json'
import type { AxeResults } from 'axe-core'

const staticOnly = process.argv.includes('--static')
const server = preview(0, !staticOnly)
const base = server.url.origin
const errors: string[] = []
const axErrors = new Set<string>()
const downloadsPath = resolve('reports/downloads')
mkdirSync(downloadsPath, { recursive: true })
function watch(p: Page) {
  p.setDefaultTimeout(7000)
  p.on('pageerror', (e) => errors.push(p.url() + ' ' + e.message))
  p.on('request', (req) => {
    if (staticOnly && (req.method() !== 'GET' || req.url() === base + '/api/run'))
      errors.push('Unexpected request from a static page ' + req.method() + ' ' + req.url())
    if (!req.url().startsWith(base) && !req.url().startsWith('blob:') && !req.url().startsWith('data:'))
      errors.push('Remote request ' + req.url())
  })
}
async function fits(p: Page, width: number, height = 900) {
  await p.setViewportSize({ width, height })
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
  for (const [label, expected] of [
    ['Length', '0 bytes'],
    ['First', '1 byte'],
    ['Variable', '64 MiB'],
    ['Both ends', '2 bytes'],
  ] as const) {
    await page.locator('#reads').getByRole('button', { name: label }).press('Space')
    assert.equal(await page.locator('#reads strong:visible').innerText(), expected)
  }
  const board = page.locator('.memory-board')
  await board.locator('.phase-controls').waitFor()
  assert.equal(await board.locator('.play-phases').isVisible(), false)
  assert.equal(await page.locator('.scene-replay:visible').count(), 0)
  for (let i = 0; i < 4; i++) {
    const step = board.locator('[data-phase-index]').nth(i)
    await step.press('Enter')
    assert.equal(await board.getAttribute('data-phase'), String(i))
    assert.equal(await step.getAttribute('aria-pressed'), 'true')
    assert.equal(await board.locator(`.operation [data-at="${i}"]:visible`).count(), 5)
  }
  assert.match(await board.locator('.operation').first().innerText(), /last use/)
  const chart = page.locator('.chart')
  const data = results.buffer.languages['Duoryn 0.4']
  const memory = data.peak_rss_kib.toLocaleString('en-US')
  const size = data.binary_bytes.toLocaleString('en-US')
  for (const [label, value] of [
    ['Memory', memory + ' KiB'],
    ['Build', data.build_ms.toFixed(3) + ' ms'],
    ['Size', size + ' B'],
    ['Run', data.median_ms.toFixed(3) + ' ms'],
  ] as const) {
    const button = chart.getByRole('button', { name: label, exact: true })
    await button.click()
    assert.equal(await button.getAttribute('aria-pressed'), 'true')
    assert.equal(await chart.locator('.barrow span').first().innerText(), value)
  }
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
  async function replace(code: string) {
    await page.locator('.cm-content').click()
    await page.keyboard.press('Control+a')
    await page.keyboard.insertText(code)
    await page.waitForFunction((expected) => localStorage.getItem('duoryn:draft:new') === expected, code)
  }
  if (staticOnly) {
    assert.equal(await page.locator('[data-action="run"], #stdin').count(), 0)
    await choose('future')
    await fits(page, 320)
    await fits(page, 1280)
    await choose('new')
    const source = 'fn main() { print(39 + 3) }'
    await replace(source)
    await page.reload()
    await page.waitForSelector('.cm-content')
    for (const action of ['save', 'shortcut']) {
      const download = page.waitForEvent('download')
      if (action === 'save') await page.click('#download-source')
      else await page.locator('.cm-content').press('Control+Enter')
      const file = await download
      assert.equal(file.suggestedFilename(), 'main.duo')
      assert.equal(await Bun.file(await file.path()).text(), source)
    }
    await page.close()
    console.log(name, 'verified static navigation, example selection, drafts and source downloads')
    return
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
async function touch(browser: Browser, name: string) {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    reducedMotion: 'reduce',
  })
  watch(p)
  for (const route of [...routes, '/missing']) {
    await p.goto(base + route)
    if (route === '/playground') await p.waitForSelector('.cm-content')
    for (const [width, height] of [
      [320, 568],
      [390, 844],
      [768, 1024],
      [844, 390],
    ] as const) {
      await fits(p, width, height)
      const problems = await p.evaluate(() => {
        const issues: string[] = []
        for (const el of document.querySelectorAll(
          'header .actions > a, .menu summary, button, .jump-links a, pm-copy-button, .toc summary',
        )) {
          const rect = el.getBoundingClientRect()
          if (rect.height && (rect.width < 43.5 || rect.height < 43.5))
            issues.push((el.id || el.className || el.tagName) + ' tap target')
        }
        for (const el of document.querySelectorAll('.source, .command pre, .prose pre, .tabs, .line')) {
          if (el.scrollWidth > el.clientWidth + 1) issues.push(el.className + ' horizontal overflow')
        }
        return [...new Set(issues)]
      })
      assert.deepEqual(problems, [], name + ' ' + route + ' at ' + width + 'px')
    }
  }
  await fits(p, 667, 320)
  await p.tap('.menu summary')
  await p.tap('.sheet a[href="/get-started#os-support"]')
  await p.waitForSelector('#os-support')
  await fits(p, 390, 844)
  await p.tap('.menu summary')
  await p.tap('.sheet a[href="/docs"]')
  await p.tap('details.toc summary')
  await p.tap('.toc a[href="#memory"]')
  await p.waitForFunction(() => location.hash === '#memory' && !document.querySelector('.toc[open]'))
  await p.waitForFunction(() => {
    const top = document.querySelector('#memory')!.getBoundingClientRect().top
    return top >= document.querySelector('.toc')!.getBoundingClientRect().bottom - 1 && top < innerHeight
  })
  await p.goto(base + '/benchmarks')
  await p.tap('[data-phase-index="1"]')
  assert.equal(await p.locator('.operation [data-at="1"]:visible').count(), 5)
  await p.locator('.metrics').last().getByRole('button', { name: 'Memory' }).tap()
  assert.equal(await p.locator('.chart figcaption span').last().innerText(), 'Peak resident memory')
  assert.equal(await p.locator('.chart figcaption span').first().innerText(), 'Median runtime')
  for (const table of await p.locator('.bench .table-wrap').all()) {
    const sticky = await table.evaluate((el) => {
      el.scrollLeft = el.scrollWidth
      return (
        el.scrollLeft > 0 &&
        el.querySelector('tbody th')!.getBoundingClientRect().left >= el.getBoundingClientRect().left - 1
      )
    })
    assert(sticky, name + ' benchmark row label scrolled out of view')
  }
  await p.goto(base + '/playground')
  await p.waitForSelector('.cm-content')
  await p.locator('pm-select#program').getByRole('combobox').tap()
  await p.getByRole('option', { name: 'New program', exact: true }).tap()
  await p.waitForFunction(() => location.search === '?example=new')
  await p.tap('.cm-content')
  await fits(p, 390, 360)
  assert(await p.locator('.cm-content').evaluate((el) => parseFloat(getComputedStyle(el).fontSize) >= 16))
  await p.keyboard.insertText('Hello')
  await p.waitForFunction(() => localStorage.getItem('duoryn:draft:new')?.includes('Hello'))
  await fits(p, 390, 844)
  await p.close()
  console.log(name, 'passed touch layouts, landscape navigation, docs, tables, mobile picker and editing')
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
      await p.click('[data-phase-index="0"]')
      await p.click('.play-phases')
      await p.waitForSelector('.memory-board.running[data-phase="1"]')
      await p.click('.play-phases')
      await p.waitForSelector('.memory-board.paused')
      await p.click('[data-phase-index="3"]')
      assert.equal(await p.locator('.play-phases').innerText(), 'Replay')
      assert.equal(await p.locator('.feature-demos article a[href^="/playground?example="]').count(), 4)
      const ai = p.locator('[data-scene="ai"]')
      await ai.locator('button').click()
      assert(
        await ai.evaluate((el) => el.getAnimations({ subtree: true }).some((a) => a.playState === 'running')),
      )
      await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }))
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
      await p.screenshot({
        path: 'reports/' + (staticOnly ? 'static-' : '') + (path.slice(1) || 'home') + '-' + width + '.png',
      })
    }
    console.log('Checked', path)
  }
  const file = await p.request.get(base + '/downloads/' + archive)
  assert.equal(hash(await file.body()), digest)
  assert.equal((await p.request.get(base + '/missing')).status(), 404)
  if (staticOnly) assert.equal((await p.request.get(base + '/api/run')).status(), 404)
  const noJS = await browser.newPage({ javaScriptEnabled: false })
  for (const path of routes) {
    assert.equal((await noJS.goto(base + path))?.status(), 200)
    assert(await noJS.locator('main h1').isVisible(), 'Missing prerendered heading at ' + path)
    assert((await noJS.locator('main').innerText()).trim().length > 80, 'Missing content at ' + path)
  }
  await noJS.goto(base)
  assert(await noJS.locator('h1').isVisible())
  assert.match(await noJS.locator('#sample-future').innerText(), /checksum/)
  assert.equal(await noJS.locator('.operation [data-at="3"]:visible').count(), 5)
  assert.equal(await noJS.locator('.barrow:visible').count(), 5)
  await noJS.goto(base + '/docs')
  assert(await noJS.locator('#memory').isVisible())
  await noJS.close()
  await ctx.close()
}
try {
  for (const engine of [chromium, firefox, webkit]) {
    const browser = await engine.launch({
      downloadsPath,
      ...(engine === chromium ? { executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome' } : {}),
    })
    try {
      await exercise(browser, engine.name())
      if (engine !== firefox) await touch(browser, engine.name())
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
