import { mkdirSync, writeFileSync } from 'node:fs'
import { launch } from 'chrome-launcher'
import lighthouse from 'lighthouse'
const chrome = await launch({
  chromeFlags: ['--headless', '--disable-dev-shm-usage', '--disable-background-networking'],
})
try {
  const { lhr, report } = await lighthouse(process.argv[2], {
    port: chrome.port,
    output: 'html',
    logLevel: 'error',
    onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo'],
  })
  mkdirSync('reports', { recursive: true })
  writeFileSync('reports/lighthouse.html', report)
  const scores = Object.fromEntries(
    Object.entries(lhr.categories).map(([key, value]) => [key, Math.round(value.score * 100)]),
  )
  console.log(scores)
  const details = Object.values(lhr.audits)
    .filter((a) => a.score !== null && a.score < 0.9 && a.scoreDisplayMode !== 'informative')
    .map((a) => [a.id, a.displayValue || a.explanation])
  console.log(details.slice(0, 10))
  writeFileSync('reports/lighthouse.json', JSON.stringify(lhr))
  if (Object.values(scores).some((n) => n < 95)) process.exitCode = 1
} finally {
  await chrome.kill()
}
