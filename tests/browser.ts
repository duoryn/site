import { chromium, firefox, webkit, type Browser, type Page } from 'playwright-core'
import { strict as assert } from 'node:assert'
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { preview } from '../server/preview'
import { downloads, releasePage } from '../scripts/release'
import { guideKeys, repository, routes, site } from '../src/lib/site'
import { docPages } from '../src/lib/docs'
import { lessons } from '../src/lib/lessons'
import records from '../release/examples.json'
import { mistakes } from '../src/lib/mistakes'
import { compared, decimal, languages, serverKeys, whole } from '../src/lib/results'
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
  p.on('dialog', async (dialog) => {
    errors.push('Unexpected browser prompt on ' + p.url() + ' ' + dialog.message())
    await dialog.dismiss()
  })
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
    clipped: Array.from(document.querySelectorAll('.source, .command pre, .prose pre, .tabs, .line'))
      .filter((el) => el.scrollWidth > el.clientWidth + 1)
      .map((el) => el.className || el.tagName),
  }))
  assert.deepEqual(measure.clipped, [], 'Code overflow on ' + p.url() + ' at ' + width)
  assert(measure.content <= measure.width + 1, `Overflow on ${p.url()} at ${width} (${measure.content})`)
}
async function checkTables(page: Page) {
  const docs = new URL(page.url()).pathname !== '/benchmarks'
  // The edge cases are code that may break anywhere, see functions.css.
  const tables = page.locator('.pm-table-wrap > table.pm-table:not(.fn-edges *)')
  // Every other guide has at least one.
  if (page.url().endsWith('/docs/services')) return
  assert(await tables.count(), 'No tables on ' + page.url())
  if (!docs) {
    assert.equal(await tables.count(), 9)
    for (const id of ['service', 'connections', 'memory'])
      assert.equal(
        await page.locator(`[aria-labelledby="caption-${id}"] tbody tr`).count(),
        serverKeys.length,
      )
    assert.equal(await page.locator('[aria-labelledby="caption-programs"] tbody tr').count(), 8)
    assert.equal(await page.locator('[aria-labelledby="caption-people"] tbody tr').count(), 9)
  }
  const issues = await tables.evaluateAll((tables, docs) => {
    const problems = new Set<string>()
    const range = document.createRange()
    for (const table of tables) {
      const frame = table.parentElement!
      const column = table.querySelector('thead th[scope="col"]')!
      const title = column.textContent
      if (Number.parseFloat(getComputedStyle(column).fontSize) < 14) problems.add(title + ' small header')
      const scrolls = frame.scrollWidth > frame.clientWidth + 1
      if (docs) {
        if (scrolls) problems.add(title + ' overflow')
        const label = table.querySelector('tbody th[scope="row"]')!
        const stacked =
          label.getBoundingClientRect().bottom <= label.nextElementSibling!.getBoundingClientRect().top + 1
        const narrow =
          frame.clientWidth < 36 * Number.parseFloat(getComputedStyle(document.documentElement).fontSize)
        if (stacked !== narrow) problems.add(title + ' wrong layout')
        if (!column.getClientRects().length) problems.add(title + ' missing column header')
      } else if (scrolls) {
        const hint = table.querySelector('.scroll-hint')!.getBoundingClientRect()
        const box = frame.getBoundingClientRect()
        if (!hint.width || hint.left < box.left || hint.right > box.right)
          problems.add(title + ' hidden scroll hint')
      }
      // An entire table can fit while individual words wrap into fragments.
      const text = document.createTreeWalker(table, NodeFilter.SHOW_TEXT)
      while (text.nextNode()) {
        const node = text.currentNode
        for (const word of node.textContent!.matchAll(/[A-Za-z]\w{2,}/g)) {
          range.setStart(node, word.index)
          range.setEnd(node, word.index + word[0].length)
          const lines = Array.from(range.getClientRects()).filter((rect) => rect.width && rect.height)
          if (lines.length > 1 && lines.at(-1)!.top - lines[0]!.top > 6)
            problems.add(title + ' split ' + word[0])
        }
      }
    }
    return [...problems]
  }, docs)
  assert.deepEqual(issues, [], page.url() + ' at ' + page.viewportSize()?.width + 'px')
}
async function brandDownloads(page: Page) {
  await page.locator('footer a[href="/brand"]').click()
  await page.waitForSelector('#asset-form button[type="submit"]:enabled')
  const download = async (selector: string) => {
    const response = page.waitForEvent('download')
    await page.click(selector)
    const file = await response
    return { name: file.suggestedFilename(), bytes: Buffer.from(await Bun.file(await file.path()).bytes()) }
  }
  const svg = await download('[value="svg"]')
  assert.equal(svg.name, 'duoryn-logo-on-dark-1200x320.svg')
  assert.equal(svg.bytes.toString(), await Bun.file('public/generated/brand/duoryn-logo-on-dark.svg').text())
  const size = page.locator('#asset-size')
  await page.locator('[name="asset"]:checked').press('ArrowRight')
  assert.equal(await size.innerText(), '512 × 512 px · 1:1')
  await page.click('[value="light"] + span')
  await page.click('[value="16:9"] + span')
  await page.click('[data-width="1024"]')
  assert.equal(await size.innerText(), '1024 × 576 px · 16:9')
  await page.fill('[name="height"]', '450')
  assert.equal(await size.innerText(), '800 × 450 px · 16:9')
  const png = await download('[value="png"]')
  assert.equal(png.name, 'duoryn-icon-on-light-800x450.png')
  assert.equal(png.bytes.readUInt32BE(0), 0x89504e47)
  assert.equal(png.bytes.readUInt32BE(16), 800)
  assert.equal(png.bytes.readUInt32BE(20), 450)
  const samples = async (bytes: Buffer) =>
    page.evaluate(async (data) => {
      const image = new Image()
      image.src = 'data:image/png;base64,' + data
      await image.decode()
      const canvas = document.createElement('canvas')
      canvas.width = image.width
      canvas.height = image.height
      const ctx = canvas.getContext('2d')!
      ctx.drawImage(image, 0, 0)
      const point = (x: number, y: number) => Array.from(ctx.getImageData(x, y, 1, 1).data)
      return [
        point(0, 0),
        point(image.width / 2, image.height / 2),
        point(image.width * 0.1, image.height / 2),
      ]
    }, bytes.toString('base64'))
  // A transparent landscape canvas keeps the central chevron and empty side margins.
  assert.deepEqual(await samples(png.bytes), [
    [0, 0, 0, 0],
    [0, 125, 154, 255],
    [0, 0, 0, 0],
  ])
  await page.check('[name="mono"]')
  await page.uncheck('[name="transparent"]')
  await page.click('[value="custom"] + span')
  await page.fill('[name="width"]', '317')
  await page.fill('[name="height"]', '211')
  assert.equal(await size.innerText(), '317 × 211 px · 317:211')
  const solid = await download('[value="png"]')
  assert.equal(solid.name, 'duoryn-icon-on-light-mono-solid-317x211.png')
  assert.deepEqual(await samples(solid.bytes), [
    [247, 250, 252, 255],
    [16, 26, 43, 255],
    [247, 250, 252, 255],
  ])
  const mono = await download('[value="svg"]')
  assert.match(mono.bytes.toString(), /viewBox="0 0 317 211"/)
  assert.doesNotMatch(mono.bytes.toString(), /linearGradient/)
  await page.fill('[name="width"]', '0')
  await page.click('[value="png"]')
  assert.match(await page.locator('#asset-error').innerText(), /whole numbers/)
  await page.fill('[name="width"]', '8192')
  await page.fill('[name="height"]', '4096')
  await page.click('[value="png"]')
  assert.match(await page.locator('#asset-error').innerText(), /Reduce the size/)
  await page.click('.asset-heading button')
  await page.waitForFunction(
    () => document.querySelector('#asset-size')?.textContent === '1200 × 320 px · 15:4',
  )
  assert.equal(await size.innerText(), '1200 × 320 px · 15:4')
  assert.equal(await page.locator('#asset-error').textContent(), '')
  assert.equal((await download('.asset-links a[href$="icon-on-light.png"]')).name, 'duoryn-icon-on-light.png')
  console.log('Verified brand assets, SVG paths, PNG pixels, ratios, dimensions, validation and reset')
}
async function exercise(browser: Browser, name: string) {
  const page = await browser.newPage({ reducedMotion: 'reduce' })
  watch(page)
  await page.goto(base)
  await page.waitForFunction(() => !!customElements.get('pm-copy-button'))
  assert.equal(await page.locator('.playing').count(), 0)
  await page.waitForSelector('#tab-service:enabled')
  assert.equal(await page.locator('#sample-service').isVisible(), true)
  assert.equal(await page.locator('#edit-link').getAttribute('href'), '/docs/service')
  await page.locator('#tab-service').press('ArrowRight')
  assert.equal(await page.locator('#sample-orders').isVisible(), true)
  assert.equal(await page.locator('#edit-link').getAttribute('href'), '/playground?example=orders')
  await page.locator('#tab-orders').press('End')
  assert.equal(await page.locator('#sample-future').isVisible(), true)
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
  assert.equal(await page.locator('.scene-replay:visible').count(), 0)
  const chart = page.locator('.chart')
  const { reuse } = languages.server
  const memory = languages.memory.Duoryn
  for (const [label, value] of [
    ['Latency', whole(reuse.Duoryn.p99) + ' µs'],
    ['Memory', decimal(memory['MiB with 1,000 waiting clients']) + ' MiB'],
    ['Start', decimal(memory['start ms']) + ' ms'],
    ['Requests', whole(reuse.Duoryn.rps)],
  ] as const) {
    const button = chart.getByRole('button', { name: label, exact: true })
    await button.click()
    assert.equal(await button.getAttribute('aria-pressed'), 'true')
    assert.equal(await chart.locator('.barrow span').first().innerText(), value)
  }
  await page.goto(base + '/compare')
  const board = page.locator('.memory-board')
  await board.locator('.phase-controls').waitFor()
  assert.equal(await board.locator('.play-phases').isVisible(), false)
  for (let i = 0; i < 4; i++) {
    const step = board.locator('[data-phase-index]').nth(i)
    await step.press('Enter')
    assert.equal(await board.getAttribute('data-phase'), String(i))
    assert.equal(await step.getAttribute('aria-pressed'), 'true')
    assert.equal(await board.locator(`.operation [data-at="${i}"]:visible`).count(), compared.length)
  }
  assert.match(await board.locator('.operation').first().innerText(), /last use/)
  await page.goto(base)
  await page.click('#theme')
  await page.reload()
  assert.equal(await page.locator('html').getAttribute('data-mode'), 'light')
  await page.locator('#theme').click()
  await brandDownloads(page)
  await fits(page, 390)
  await page.locator('summary').click()
  await page.keyboard.press('Escape')
  assert(!(await page.locator('.sheet').isVisible()))
  await page.locator('summary').click()
  await page.locator('.sheet a[href="/playground"]').click()
  await page.waitForSelector('.cm-content')
  await fits(page, 390)
  await page.waitForFunction(() => !!customElements.get('pm-select'))
  const picker = page.locator('.toolbar pm-select:visible')
  const examplesButton = page.locator('.program-groups [aria-controls="program"]')
  const lessonsButton = page.locator('.program-groups [aria-controls="lesson"]')
  const choose = async (key: string) => {
    // Prismora swaps the sheet trigger for a select after a viewport change.
    // Wait for the expected control, even if the previous one is still mounted.
    if (page.viewportSize()!.width === 1280) await picker.locator('select').selectOption(key)
    else {
      const label = await picker.locator(':scope > option[value="' + key + '"]').textContent()
      await picker.locator('button[role="combobox"]').click()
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
  await fits(page, 320)
  await fits(page, 1280)
  await fits(page, 390)
  const run = async (action = 'run', state = 'ok') => {
    await page.click('[data-action="' + action + '"]')
    await page.locator('#status[data-state="' + state + '"]').waitFor()
    return page.locator('#stdout').textContent()
  }
  assert.equal(await run(), records.output.hello)
  if (staticOnly) {
    // The first worker loads Duoryn and then gets stuck. A second one takes its place.
    let stuck = 0
    await page.route('**/generated/playground-*.js', (route) =>
      stuck++
        ? route.continue()
        : route.fulfill({
            contentType: 'text/javascript',
            body: 'onmessage = () => postMessage({ loaded: true })',
          }),
    )
    await page.click('[data-action="run"]')
    await page.locator('#status[data-state="ok"]').waitFor({ timeout: 19000 })
    assert.equal(await page.locator('#stdout').textContent(), records.output.hello)
    assert.equal(stuck, 2)
    await page.unroute('**/generated/playground-*.js')
  }
  assert.equal(await picker.getAttribute('id'), 'program')
  const exampleOptions = await picker.locator(':scope > option').allTextContents()
  assert.equal(exampleOptions.length, 11)
  await lessonsButton.press('Enter')
  assert.equal(await lessonsButton.getAttribute('aria-pressed'), 'true')
  assert.equal(await picker.getAttribute('id'), 'lesson')
  const lessonOptions = await picker.locator(':scope > option').allTextContents()
  assert.deepEqual(
    lessonOptions,
    lessons.map((l, i) => i + 1 + ' · ' + l.topic),
  )
  const labels = [...exampleOptions, ...lessonOptions].map((label) => label.replace(/^\d+ · /, ''))
  assert.equal(new Set(labels).size, labels.length)
  assert.equal(await page.locator('#guide').getAttribute('href'), '/docs/learn#hello')
  for (const lesson of lessons) {
    const panel = page.locator('[data-lesson="learn-' + lesson.id + '"]')
    assert.equal(await panel.getAttribute('data-source'), lesson.code)
  }
  await choose('learn-memory')
  assert.equal(await run(), '532480\n2\n65\n65\n')
  assert.match((await run('explain'))!, /packet/)
  await examplesButton.click()
  assert.equal(await picker.getAttribute('id'), 'program')
  assert.equal(await page.locator('.current-lesson:visible').count(), 0)
  await choose('input')
  await page.fill('#stdin', 'Delta')
  await lessonsButton.click()
  await page.waitForURL('**/playground?example=learn-memory')
  assert.equal(await page.inputValue('#stdin'), '')
  await examplesButton.click()
  await page.waitForURL('**/playground?example=input')
  assert.equal(await page.inputValue('#stdin'), 'Delta')
  assert.equal(await run(), 'Hello, Delta!\n')
  // Input alone is an edit. Closing the dialog must preserve it and the last output.
  await page.click('#reset')
  await page.waitForSelector('#keep-edits:focus')
  await page.keyboard.press('Escape')
  await page.waitForSelector('#reset-dialog:not([open])', { state: 'attached' })
  assert.equal(await page.inputValue('#stdin'), 'Delta')
  assert.equal(await page.textContent('#stdout'), 'Hello, Delta!\n')
  await page.click('#reset')
  await page.click('#discard-edits')
  await page.waitForSelector('#discard-edits', { state: 'hidden' })
  assert.equal(await page.inputValue('#stdin'), 'Ada')
  assert.equal(await page.textContent('#stdout'), '')
  for (const key of ['orders', 'report', 'results'] as const) {
    await choose(key)
    assert.equal(await run(), records.output[key])
  }
  await choose('future')
  assert.equal(await run(), records.output.future)
  assert.match((await run('explain'))!, /packet/)
  await choose('ai')
  assert.equal(await run(), records.output.ai)
  await fits(page, 1280)
  await choose('new')
  await replace('fn main() { print(39 + 3) }')
  await page.click('#reset')
  await page.click('#keep-edits')
  assert.equal(await page.locator('.cm-content').innerText(), 'fn main() { print(39 + 3) }')
  await lessonsButton.click()
  await choose('learn-variables')
  assert.equal(await run(), '40\n')
  await examplesButton.click()
  await page.waitForURL('**/playground?example=new')
  assert.match((await run('check'))!, /OK/)
  await page.locator('.cm-content').press('Control+Enter')
  await page.waitForFunction(() => document.getElementById('stdout')?.textContent === '42\n')
  await page.reload()
  await page.waitForSelector('.cm-content')
  assert.equal(await run(), '42\n')
  const download = page.waitForEvent('download')
  await page.click('#download-source')
  const file = await download
  assert.equal(file.suggestedFilename(), 'main.duo')
  assert.equal(await Bun.file(await file.path()).text(), 'fn main() { print(39 + 3) }')
  await replace('fn main() { print(missing) }')
  await run('run', 'error')
  assert.match(await page.locator('#stderr').innerText(), /main\.duo:1:19\s+E205/)
  // The error is underlined, and the button leads to the column that the message names.
  assert.equal(await page.locator('.cm-error').textContent(), 'missing')
  assert.equal(await page.locator('#jump').innerText(), 'Go to line 1, column 19')
  await page.click('#jump')
  assert.equal(await page.locator('#position').innerText(), 'Line 1, column 19')
  await page.keyboard.press('ArrowRight')
  assert.equal(await page.locator('#position').innerText(), 'Line 1, column 20')
  await page.keyboard.press('Shift+ArrowRight')
  assert.equal(await page.locator('#position').innerText(), 'Line 1, column 21 (1 selected)')
  await page.keyboard.press('End')
  await page.keyboard.press('Enter')
  assert.equal(await page.locator('#position').innerText(), 'Line 2, column 1')
  assert.equal(await page.locator('.cm-error').count(), 0)
  for (const part of ['.cm-scroller', '#stderr', '#stdout'])
    assert.equal(
      await page.locator(part).evaluate((el) => getComputedStyle(el).fontVariantLigatures),
      'none',
      'Joined signs in ' + part,
    )
  await replace('fn main() { while true {} }')
  await page.click('[data-action="run"]')
  assert(await lessonsButton.isDisabled())
  await page.click('#stop')
  await page.locator('#status[data-state="error"]').waitFor()
  assert.match(await page.locator('#status').innerText(), /Stopped/)
  await page.click('#clear-output')
  assert.equal(await page.locator('#status').innerText(), '')
  await page.click('#reset')
  await page.click('#discard-edits')
  await page.waitForFunction(() => localStorage.getItem('duoryn:draft:new') === 'fn main() {\n    \n}\n')
  await choose('shop')
  assert.equal(await run(), records.output.shop)
  const guides = guideKeys.filter((key) => key !== 'one-page').map((key) => '/docs/' + key)
  for (const route of [
    '/docs/syntax/permissions#contracts',
    ...guides,
    '/docs/libraries/client',
    '/compare',
    '/benchmarks',
  ]) {
    await page.goto(base + route)
    if (route.includes('#'))
      await page.waitForSelector('.page-toc a[href="#contracts"][aria-current="location"]')
    for (const width of [1440, 1024, 768, 390, 320]) {
      await fits(page, width)
      await checkTables(page)
    }
  }
  await page.close()
  console.log(
    name,
    'passed navigation, layout, drafts, edited code, stdin, run/check/explain, errors and stop',
  )
}
async function clientNavigation(browser: Browser, name: string) {
  const p = await browser.newPage({
    viewport: { width: 1578, height: 900 },
    reducedMotion: name === 'chromium' ? 'no-preference' : 'reduce',
  })
  watch(p)
  await p.goto(base + '/ai')
  await p.waitForFunction(() => !!customElements.get('fyrqo-outlet'))
  const loads: string[] = []
  p.on('request', (req) => {
    if (req.isNavigationRequest()) loads.push(req.url())
  })
  async function arrived(path: string) {
    await p.waitForURL(base + path)
    const route = path.split(/[?#]/)[0]!
    await p.waitForSelector('link[rel="canonical"][href="' + site + route + '"]', { state: 'attached' })
    assert.deepEqual(loads, [], name + ' full page load to ' + path)
    assert.equal(await p.locator('main h1:visible').count(), 1)
    assert.equal(await p.locator('link[rel="canonical"]').count(), 1)
  }
  // The menu stays the same, and only its mark moves.
  let menu = ''
  for (const path of ['/docs/learn', '/docs/libraries/postgres', '/docs/syntax/permissions']) {
    await p.click('header .wide a[href="/docs"]')
    await arrived('/docs')
    await p.click('main .docs-grid a[href="' + path + '"]')
    await arrived(path)
    assert.equal(await p.locator('.pm-docs-open:visible, .pm-docs-nav summary').count(), 0)
    assert.equal(await p.locator('.pm-docs-nav [aria-current="page"]').getAttribute('href'), path)
    const names = (await p.locator('.pm-docs-nav .pm-nav-link').allTextContents()).join()
    assert.equal(names, menu || names)
    menu = names
    await p.waitForFunction(() => {
      const mark = document.querySelector('.pm-docs-nav [aria-current="page"]')!.getBoundingClientRect()
      const box = document.querySelector('.pm-docs-nav')!.getBoundingClientRect()
      return mark.top >= box.top && mark.bottom <= box.bottom
    })
    for (const width of [1578, 1024, 820]) {
      await fits(p, width)
      const issues = await p.locator('.pm-docs-nav').evaluate((index) => {
        const box = index.getBoundingClientRect()
        const clipped = Array.from(index.querySelectorAll<HTMLElement>('.pm-nav-link')).filter((link) => {
          const row = link.getBoundingClientRect()
          return (
            row.left < box.left + 4 || row.right > box.right - 4 || link.scrollWidth > link.clientWidth + 1
          )
        })
        return clipped.map((link) => link.textContent)
      })
      assert.deepEqual(issues, [], name + ' clipped navigation at ' + width)
    }
    await fits(p, 1578)
  }
  await p.click('.page-toc a[href="#contracts"]')
  await p.waitForSelector('.page-toc a[href="#contracts"][aria-current="location"]')
  await p.click('.pm-docs-nav a[href="/docs/learn"]')
  await arrived('/docs/learn')
  await p.click('#input .lesson-actions a.btn')
  await arrived('/playground?example=learn-input')
  await p.waitForSelector('.cm-content')
  await p.click('.cm-content')
  await p.keyboard.press('Control+a')
  await p.keyboard.insertText('fn main() { print(17) }')
  await p.waitForFunction(() => localStorage.getItem('duoryn:draft:learn-input')?.includes('print(17)'))
  await p.click('header .wide a[aria-current="page"]')
  await arrived('/playground?example=learn-input#main')
  assert.match(await p.locator('.cm-content').innerText(), /print\(17\)/)
  await p.click('#guide')
  await arrived('/docs/learn#input')
  await p.waitForSelector('.page-toc a[href="#input"][aria-current="location"]')
  await p.goBack()
  await arrived('/playground?example=learn-input#main')
  await p.waitForSelector('.cm-content')
  assert.match(await p.locator('.cm-content').innerText(), /print\(17\)/)
  await p.goForward()
  await arrived('/docs/learn#input')
  for (const path of ['/docs/libraries', '/compare', '/benchmarks', '/get-started', '/brand', '/']) {
    const selector =
      path === '/brand'
        ? 'footer a[href="/brand"]'
        : path === '/get-started'
          ? 'header a[href="/get-started#download"]'
          : 'header a[href="' + path + '"]'
    await p.locator(selector).first().click()
    await arrived(path === '/get-started' ? path + '#download' : path)
    if (path === '/brand' || path === '/') {
      await p.evaluate(() => {
        document.addEventListener('fyrqo:navigate-end', () => (document.body.dataset.revisited = 'true'), {
          once: true,
        })
      })
      await p.locator(selector).first().click()
      await p.waitForSelector('body[data-revisited]')
      await p.evaluate(() => delete document.body.dataset.revisited)
      await p.waitForSelector(path === '/brand' ? '#asset-form [type="submit"]:enabled' : '.metrics:visible')
    }
  }
  await p.click('#theme')
  assert.equal(await p.locator('html').getAttribute('data-mode'), 'light')
  await p.click('#tab-report')
  await p.waitForSelector('#sample-report:visible')
  await p.close()
  console.log(name, 'passed all routes, history, drafts and side navigation without a document reload')
}
async function functionReference(browser: Browser, name: string) {
  const p = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  watch(p)
  await p.goto(base + '/docs')
  await p.waitForFunction(() => !!customElements.get('fyrqo-outlet'))
  const dialog = p.locator('#search[open]')
  const field = p.locator('#search input')
  const results = p.locator('#search-results li')
  // The key opens the search, Escape closes it, and Ctrl K opens it again with the old words.
  await p.keyboard.press('/')
  await dialog.waitFor()
  await p.getByText('Popular topics').waitFor()
  assert.equal(await field.inputValue(), '')
  await p.keyboard.type('xyzzy')
  await p.locator('.search-state', { hasText: 'Nothing found' }).waitFor()
  assert.equal(await results.count(), 0)
  await p.keyboard.press('Escape')
  await p.waitForSelector('#search:not([open])', { state: 'attached' })
  await p.keyboard.press('Control+k')
  await dialog.waitFor()
  await p.keyboard.type('string to int')
  await p.locator('#search-results li[aria-selected="true"]', { hasText: 'parseInt' }).waitFor()
  await p.keyboard.press('ArrowDown')
  assert.equal(await field.getAttribute('aria-activedescendant'), 'result-1')
  await p.keyboard.press('ArrowUp')
  await p.keyboard.press('Enter')
  await p.waitForURL(base + '/docs/functions/numbers#parseInt')
  assert.equal(await dialog.count(), 0)
  await p.waitForSelector('.page-toc a[href="#parseInt"][aria-current="location"]')
  assert(await p.locator('#parseInt h3').evaluate((el) => el.getBoundingClientRect().top < innerHeight))
  // The example runs in the playground and prints what the page says.
  const entry = p.locator('#parseInt .fn-example').first()
  const code = await entry.locator('.fn-code').textContent()
  const output = await entry.locator('.fn-output').last().textContent()
  await entry.getByRole('link', { name: 'Try it' }).click()
  await p.waitForURL(base + '/playground?example=numbers.parseInt')
  await p.waitForSelector('.cm-content')
  await p.waitForFunction(() => document.querySelector('.cm-content')?.textContent?.includes('parseInt'))
  const shown = (await p.locator('.cm-line').allTextContents()).join('')
  assert.equal(shown.replace(/\s/g, ''), code!.replace(/\s/g, ''))
  await p.locator('[data-action="run"]').click()
  await p.locator('#status[data-state="ok"]').waitFor({ timeout: 25000 })
  assert.equal((await p.locator('#stdout').textContent())!.trimEnd(), output!.trimEnd())
  // A slash in the editor is a sign of the program.
  await p.click('.cm-content')
  await p.keyboard.type('/')
  assert.equal(await dialog.count(), 0)
  assert.equal(await p.locator('#guide').getAttribute('href'), '/docs/functions/numbers#parseInt')
  await p.click('#guide')
  await p.waitForURL(base + '/docs/functions/numbers#parseInt')
  // On a small screen the button of the header opens it, and a click beside it closes it.
  await p.setViewportSize({ width: 375, height: 760 })
  await p.locator('header [data-search]').click()
  await dialog.waitFor()
  await fits(p, 375, 760)
  await p.mouse.click(4, 755)
  await p.waitForSelector('#search:not([open])', { state: 'attached' })
  await p.close()
  console.log(name, 'passed the search and the examples of the function reference')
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
          'header .actions > a, .menu summary, button, .page-toc summary, pm-copy-button, .pm-docs-open, .pm-check-label',
        )) {
          const rect = el.getBoundingClientRect()
          if (rect.height && (rect.width < 43.5 || rect.height < 43.5))
            issues.push((el.id || el.className || el.tagName) + ' tap target')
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
  await p.tap('footer a[href="/brand"]')
  await p.waitForSelector('#asset-form button[type="submit"]:enabled')
  await p.tap('[value="icon"] + span')
  await p.tap('[value="4:5"] + span')
  await p.tap('[data-width="256"]')
  assert.equal(await p.locator('#asset-size').innerText(), '256 × 320 px · 4:5')
  const download = p.waitForEvent('download')
  await p.tap('button[value="png"]')
  assert.equal((await download).suggestedFilename(), 'duoryn-icon-on-dark-256x320.png')
  await p.tap('.menu summary')
  assert.equal(await p.locator('.sheet a[href="' + repository + '"]').isVisible(), true)
  await p.tap('.sheet a[href="/docs"]')
  await p.tap('main .docs-grid a[href="/docs/memory"]')
  await p.waitForURL('**/docs/memory')
  await p.tap('.pm-docs-open')
  await p.getByRole('dialog', { name: 'Documentation' }).waitFor()
  await p.waitForSelector('pm-drawer[open] .toc')
  await p.keyboard.press('Escape')
  await p.waitForSelector('pm-drawer[open]', { state: 'detached' })
  // The chapters stand in a list above the text, which is closed at first.
  assert.equal(await p.locator('.page-toc a:visible').count(), 0)
  await p.tap('.page-toc summary')
  const chapter = await p.locator('.page-toc a').nth(2).getAttribute('href')
  await p.tap('.page-toc a[href="' + chapter + '"]')
  await p.waitForFunction((hash) => location.hash === hash, chapter)
  await p.waitForFunction((hash) => {
    const top = document.querySelector(hash!)!.getBoundingClientRect().top
    return (
      top >= document.querySelector('.pm-docs-open')!.getBoundingClientRect().bottom - 1 && top < innerHeight
    )
  }, chapter)
  await p.tap('.pm-docs-open')
  await p.tap('pm-drawer a[href="/docs/learn"]')
  await p.waitForURL('**/learn')
  await p.tap('.pm-docs-open')
  await p.tap('pm-drawer a[href="/docs/syntax/values"]')
  await p.waitForURL('**/docs/syntax/values')
  await p.tap('.pm-docs-open')
  await p.getByRole('dialog', { name: 'Documentation' }).waitFor()
  await p.keyboard.press('Escape')
  await p.goto(base + '/compare')
  await p.tap('[data-phase-index="1"]')
  assert.equal(await p.locator('.operation [data-at="1"]:visible').count(), compared.length)
  await p.goto(base + '/benchmarks')
  await p.locator('.metrics').first().getByRole('button', { name: 'Memory' }).tap()
  assert.match(await p.locator('.chart figcaption span').first().innerText(), /1,000 waiting clients/)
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
  await p.locator('pm-select#program button[role="combobox"]').tap()
  await p.getByRole('option', { name: 'New program', exact: true }).tap()
  await p.waitForFunction(() => location.search === '?example=new')
  await p.tap('.cm-content')
  await fits(p, 390, 360)
  assert(await p.locator('.cm-content').evaluate((el) => parseFloat(getComputedStyle(el).fontSize) >= 16))
  await p.keyboard.insertText('Hello')
  await p.waitForFunction(() => localStorage.getItem('duoryn:draft:new')?.includes('Hello'))
  await fits(p, 390, 844)
  await p.tap('.learn-back')
  await p.waitForSelector('.page-toc details:not([open])', { state: 'attached' })
  await p.tap('.page-toc summary')
  await p.tap('.page-toc a[href="#input"]')
  await p.waitForURL('**/learn#input')
  await p.tap('#input .hint summary')
  assert(await p.locator('#input .hint p').isVisible())
  await p.tap('#input .lesson-actions .btn')
  await p.waitForSelector('.cm-content')
  await p.waitForSelector('[data-lesson="learn-input"]:visible')
  assert.equal(await p.inputValue('#stdin'), 'Ada')
  await p.tap('a[href="#stdin"]')
  await p.fill('#stdin', 'Zoë')
  await p.tap('#reset')
  await p.getByRole('dialog', { name: 'Reset this program?' }).waitFor()
  await p.tap('#keep-edits')
  assert.equal(await p.inputValue('#stdin'), 'Zoë')
  await p.tap('[data-action="run"]')
  await p.waitForSelector('#status[data-state="ok"]')
  assert.equal(await p.textContent('#stdout'), 'Welcome, Zoë!\n')
  await p.waitForFunction(() => {
    const rect = document.querySelector('#stdout')!.getBoundingClientRect()
    return (
      rect.top >= document.querySelector('.toolbar')!.getBoundingClientRect().bottom &&
      rect.bottom <= innerHeight
    )
  })
  await p.tap('a[href="#editor"]')
  await p.tap('.program-groups [aria-controls="program"]')
  await p.waitForURL('**/playground?example=hello')
  await p.tap('.program-groups [aria-controls="lesson"]')
  assert.equal(await p.inputValue('#stdin'), 'Zoë')
  await p.tap('#lesson button[role="combobox"]')
  const sheet = p.getByRole('listbox')
  await sheet.waitFor()
  assert.equal(await sheet.getByRole('option').count(), lessons.length)
  // The list is longer than the sheet, so its end has to be reachable.
  const last = sheet.getByRole('option').last()
  await last.scrollIntoViewIfNeeded()
  assert(
    await last.evaluate((el) => {
      const rect = el.getBoundingClientRect()
      return rect.top >= 0 && rect.bottom <= innerHeight
    }),
    'The last lesson is out of reach in the phone sheet',
  )
  assert.equal(await p.getByRole('option', { name: 'New program', exact: true }).count(), 0)
  await p.getByRole('option', { name: '1 · First program', exact: true }).tap()
  await p.waitForURL('**/playground?example=learn-hello')
  await p.tap('#lesson button[role="combobox"]')
  await p.getByRole('option', { name: '3 · Console input', exact: true }).tap()
  await p.waitForURL('**/playground?example=learn-input')
  assert.equal(await p.inputValue('#stdin'), 'Zoë')
  await p.tap('#guide')
  await p.waitForURL('**/learn#input')
  await p.tap('#input .lesson-actions a[href="#conditions"]')
  await p.waitForURL('**/learn#conditions')
  await p.close()
  console.log(
    name,
    'passed lessons, mobile execution, touch layouts, landscape navigation, docs, tables, mobile picker and editing',
  )
}
async function audit(browser: Browser) {
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 940 },
    permissions: ['clipboard-read', 'clipboard-write'],
  })
  const waiting = [...routes]
  async function look() {
    const p = await ctx.newPage()
    watch(p)
    await p.addInitScript({ path: 'node_modules/axe-core/axe.min.js' })
    for (let path = waiting.shift(); path; path = waiting.shift()) {
      await p.goto(base + path)
      if (path === '/playground') await p.waitForSelector('.cm-content')
      for (const width of [320, 360, 390, 720, 768, 840, 970, 1024, 1280, 1440]) await fits(p, width)
      if (path === '/') {
        await p.click('#tab-future')
        await p.locator('.replay').waitFor()
        if (await p.locator('.playing').count()) await p.locator('.replay').click()
        await p.locator('.replay').click()
        await p.waitForSelector('.playing')
        await p.click('[data-step="1"]')
        await p.locator('#sample-future pm-copy-button button').click()
        assert.match(await p.evaluate(() => navigator.clipboard.readText()), /fn main\(\)/)
        assert.equal(await p.locator('.feature-demos article a[href^="/playground?example="]').count(), 4)
        const ai = p.locator('[data-scene="ai"]')
        await ai.locator('button').click()
        assert(
          await ai.evaluate((el) =>
            el.getAnimations({ subtree: true }).some((a) => a.playState === 'running'),
          ),
        )
        await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }))
      }
      if (path === '/compare') {
        await p.click('[data-phase-index="0"]')
        await p.click('.play-phases')
        await p.waitForSelector('.memory-board.running[data-phase="1"]')
        await p.click('.play-phases')
        await p.waitForSelector('.memory-board.paused')
        await p.click('[data-phase-index="3"]')
        assert.equal(await p.locator('.play-phases').innerText(), 'Replay')
        await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }))
      }
      for (const [width, mode] of [
        [375, 'dark'],
        [1440, 'light'],
      ] as const) {
        await fits(p, width)
        // A color on its way from dark to light has no contrast yet, so wait for the end of all transitions.
        await p.evaluate(async (m) => {
          document.documentElement.dataset.mode = m
          const changes = document.getAnimations().filter((a) => a instanceof CSSTransition)
          await Promise.allSettled(changes.map((a) => a.finished))
        }, mode)
        const violations = await p.evaluate(async () => {
          const axe = (window as unknown as { axe: { run: () => Promise<AxeResults> } }).axe
          const { violations } = await axe.run()
          return violations.map((v) => [v.id, v.nodes[0]?.target, v.nodes[0]?.failureSummary])
        })
        for (const issue of violations) axErrors.add(path + ' ' + mode + ' ' + JSON.stringify(issue))
        await p.screenshot({
          path:
            'reports/' +
            (staticOnly ? 'static-' : '') +
            (path.slice(1).replaceAll('/', '-') || 'home') +
            '-' +
            width +
            '.png',
        })
      }
      console.log('Checked', path)
    }
    await p.close()
  }
  await Promise.all([look(), look(), look(), look()])
  const p = await ctx.newPage()
  watch(p)
  await p.goto(base + '/get-started')
  for (const url of [releasePage, ...downloads.map((item) => item.url)]) {
    assert.equal(await p.locator('main a[href="' + url + '"]').count(), 1)
  }
  assert.equal(await p.locator('a[href^="/downloads/"]').count(), 0)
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
  assert.match(await noJS.locator('#sample-service').innerText(), /serveHttp/)
  assert.equal(await noJS.locator('.showcase button:enabled').count(), 0)
  assert.equal(await noJS.locator('.barrow:visible').count(), serverKeys.length)
  assert.equal(await noJS.locator('.mistake-row:visible').count(), mistakes.length)
  await noJS.goto(base + '/compare')
  assert.equal(await noJS.locator('.operation [data-at="3"]:visible').count(), compared.length)
  await noJS.goto(base + '/docs/learn')
  assert.equal(await noJS.locator('section.lesson').count(), lessons.length)
  await fits(noJS, 1440)
  assert.equal(await noJS.locator('.page-toc a:visible').count(), lessons.length)
  await fits(noJS, 375)
  await noJS.click('.page-toc a[href="#input"]')
  await noJS.waitForURL('**/learn#input')
  for (const lesson of lessons) {
    const section = noJS.locator('#' + lesson.id)
    assert.equal(await section.locator('.lesson-output pre').last().textContent(), lesson.output)
    assert.equal(
      await section.locator('.lesson-actions .btn').getAttribute('href'),
      '/playground?example=learn-' + lesson.id,
    )
  }
  await noJS.goto(base + '/docs')
  // Every page of the documentation has its card. The first page and the lists have none.
  assert.equal(await noJS.locator('main .docs-grid a:visible').count(), docPages.length - 4)
  await fits(noJS, 1440)
  assert(await noJS.getByRole('banner').getByRole('link', { name: 'Duoryn on GitHub' }).isVisible())
  await noJS.goto(base + '/docs/overview')
  assert.equal(await noJS.locator('.prose figure:visible').count(), 4)
  assert.equal(
    await noJS
      .locator('.prose .read-result strong')
      .allTextContents()
      .then((a) => a.join('/')),
    '0 bytes/1 byte/2 bytes/64 MiB',
  )
  assert.equal(await noJS.locator('.prose tbody tr').count(), compared.length)
  for (const width of [320, 768, 1440]) {
    await fits(noJS, width)
    await checkTables(noJS)
    assert(
      await noJS
        .locator('.prose figure')
        .evaluateAll((figures) => figures.every((el) => el.scrollWidth <= el.clientWidth + 1)),
      'Diagram overflow at ' + width,
    )
  }
  await noJS.goto(base + '/brand')
  assert.equal(await noJS.locator('.asset-gallery a[download]:visible').count(), 8)
  await noJS.close()
  await ctx.close()
}
try {
  // `--chromium`, `--firefox` and `--webkit` choose some of them, so that they can run side by side.
  const engines = [chromium, firefox, webkit]
  const chosen = engines.filter((engine) => process.argv.includes('--' + engine.name()))
  for (const engine of chosen.length ? chosen : engines) {
    const browser = await engine.launch({
      downloadsPath,
      ...(engine === chromium ? { executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome' } : {}),
    })
    try {
      await exercise(browser, engine.name())
      await clientNavigation(browser, engine.name())
      await functionReference(browser, engine.name())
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
