import { Marked } from 'marked'
import { codeHtml, escapeText } from '../src/lib/code'
import { sourceUrl } from './release'
import { topics } from '../src/lib/topics'

export type Heading = { id: string; label: string }
// Which page has a chapter of the language guide.
let places = new Map<string, string>()
export const placeChapters = (map: Map<string, string>) => {
  places = map
}
export type Page = { html: string; headings: Heading[] }

// The files of the release's docs folder that have a page or a copy on the site.
export const published: Record<string, string> = {
  language: 'language',
  errors: 'errors',
  memory: 'memory',
  architecture: 'architecture',
  'server-trials': 'services',
  'production-readiness': 'production',
  versions: 'versions',
  comparison: 'comparison',
  'ai-guide': 'one-page',
}

// The chapters of the comparison whose tables are on the page of the benchmarks.
const measured = /^#(speed|everyday|work|the-same|from-a-change|repeat)-/

// The documents link to each other and to files of the repository. A link goes to
// the page here, to the Markdown copy, or to the file of the same version on GitHub.
export function relink(markdown: string, html: boolean) {
  return markdown.replace(/\]\(([^)\s#]+)(#[^)\s]*)?\)/g, (all, target: string, anchor = '') => {
    if (/^(https?:|mailto:|\/)/.test(target)) return all
    const path = new URL(target, 'file:///docs/').pathname.slice(1)
    const [, folder, name] = /^(docs|examples|src)\/([\w-]+)\.(?:md|duo)$/.exec(path) ?? []
    if (folder === 'docs' && name === 'reference') {
      if (!html) return '](/docs/reference.md)'
      const topic = topics.find(({ from }) => from && '#' + slug(from) === anchor)
      return `](${topic?.path ?? '/docs/functions'})`
    }
    if (folder === 'docs' && name && published[name]) {
      const key = published[name]
      if (!html) return `](/docs/${key}.md)`
      if (key === 'language') {
        if (!anchor) return '](/docs/syntax)'
        const path = places.get(anchor.slice(1))
        if (!path) throw Error('No page has the chapter ' + anchor)
        return `](${path}${anchor})`
      }
      if (key !== 'comparison') return `](/docs/${key}${anchor})`
      return `](${measured.test(anchor) ? '/benchmarks' : '/compare'}${anchor})`
    }
    if (folder === 'examples') return `](/examples/${name}.duo)`
    if (folder === 'src') return `](/source/${name}.duo)`
    return `](${sourceUrl(path.replace(/\/$/, ''))}${anchor})`
  })
}

// GitHub makes the same anchors, so links work in both places.
export const slug = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s_-]/gu, '')
    .trim()
    .replace(/\s/g, '-')

// How a cell of the comparison reads at a glance. The words stay visible.
function verdict(text: string) {
  if (/^(not built|stops|cannot happen|does not happen|yes)\b/.test(text)) return 'good'
  if (/goes on|^no$|^needs a proxy$|^hardly any$/.test(text)) return 'bad'
  if (/^crash/.test(text)) return 'warn'
  if (/^library$/.test(text)) return 'part'
  return ''
}

// A long key such as jobs/due/"mail"/TIME, or an address, may continue in a new line behind these signs.
export const breakableCode = (html: string) =>
  html.replace(
    /<code>(.*?)<\/code>/g,
    (_, text: string) => `<code>${text.replace(/[/,@](?=[^\s/])/g, '$&<wbr>')}</code>`,
  )

// The first heading is the title of the page and not part of the text.
export function render(markdown: string, label: string, marks = false): Page {
  const headings: Heading[] = []
  const used = new Set<string>()
  let example = 0
  const parser = new Marked({
    renderer: {
      heading({ tokens, depth, text }) {
        if (depth === 1) return ''
        const plain = text.replace(/[`*]/g, '')
        let id = slug(plain)
        for (let i = 1; used.has(id); i++) id = slug(plain) + '-' + i
        used.add(id)
        if (depth === 2) headings.push({ id, label: plain })
        return `<h${depth} id="${id}"><a href="#${id}">${this.parser.parseInline(tokens)}</a></h${depth}>`
      },
      table({ header, rows }) {
        // Keep real row and column headers in the static HTML. Narrow screens
        // show each row as a card and label its cells.
        const labels = header.map(({ text }) => escapeText(text.replace(/[`*]/g, '')))
        const compact = rows.every(
          ([key]) => key && (key.text.length <= 14 || key.tokens[0]?.type === 'link'),
        )
        const align = (i: number) => (header[i]?.align === 'right' ? ' data-align="end"' : '')
        const headCells = header
          .map(({ tokens }, i) => {
            const title = this.parser.parseInline(tokens) || '<span class="unseen">Topic</span>'
            return `<th scope="col"${align(i)}>${title}</th>`
          })
          .join('')
        const body = rows
          .map((row) => {
            const cells = row.map(({ tokens, text }, i) => {
              const html = breakableCode(this.parser.parseInline(tokens))
              // Operations that share an explanation stand below each other.
              if (i === 0)
                return `<th scope="row">${html.replaceAll('</code>, <code>', '</code><br><code>')}</th>`
              if (header.length < 3) return `<td${align(i)}>${html}</td>`
              // The label stands beside the cell on narrow screens, so its text is one element.
              const mark = marks && verdict(text.replaceAll('*', ''))
              return `<td${align(i)} data-label="${labels[i]}"${mark ? ` data-mark="${mark}"` : ''}><span>${html}</span></td>`
            })
            return `<tr>${cells.join('')}</tr>`
          })
          .join('')
        const kind = [
          compact ? ' data-compact' : '',
          header.length > 3 ? ' data-columns="many"' : '',
          labels[0] === 'Operation' ? ' data-operations' : '',
        ].join('')
        const name = labels.filter(Boolean).join(' · ')
        return `<div class="table-wrap pm-table-wrap" data-stack="auto"><table class="pm-table" data-hover${kind} aria-label="${name}"><thead><tr>${headCells}</tr></thead><tbody>${body}</tbody></table></div>`
      },
      code({ lang, text }) {
        return `<pre tabindex="0" role="region" aria-label="${label} example ${++example}"><code>${lang === 'duoryn' ? codeHtml(text) : escapeText(text)}</code></pre>`
      },
    },
  })
  const html = parser.parse(markdown, { async: false }) as string
  // Cloudflare would replace addresses such as ada@example.org in the examples.
  return { html: `<!--email_off-->${html}<!--/email_off-->`, headings }
}

// Cuts a document at its second level headings.
export function sections(markdown: string) {
  const [start = '', ...rest] = markdown.split(/^## /m)
  return {
    start: start.replace(/^# .*\n/, '').trim(),
    parts: rest.map((part) => {
      const end = part.indexOf('\n')
      return { title: part.slice(0, end).trim(), text: part.slice(end).trim() }
    }),
  }
}
