// Finds functions, chapters, lessons and error codes. The list is a file of the build.
type Found = [kind: string, title: string, url: string, text: string, words?: string]
type Item = { found: Found; title: string; parts: string[]; words: string[]; text: string; kind: string[] }

// Words that say nothing about what somebody looks for.
const small = new Set(
  'a an and are as at by can do does for from get how i in into is it my of on or that the this to use want what with you your'.split(
    ' ',
  ),
)
const split = (text: string) =>
  text
    .toLowerCase()
    .split(/[\s,;:()]+/)
    .filter(Boolean)
export const prepare = (list: Found[]): Item[] =>
  list.map((found) => ({
    found,
    title: found[1].toLowerCase(),
    // decimalFixed has the parts decimal and fixed.
    parts: split(found[1].replace(/([a-z0-9])([A-Z])/g, '$1 $2')),
    words: (found[4] ?? '').toLowerCase().split(',').filter(Boolean),
    text: found[3].toLowerCase(),
    kind: split(found[0]),
  }))

function rate(item: Item, token: string): number {
  const { title, parts, words, text, kind } = item
  if (title === token) return 50
  if (title.startsWith(token)) return 32
  if (words.includes(token)) return 28
  if (parts.some((part) => part.startsWith(token))) return 24
  if (words.some((word) => split(word).includes(token))) return 16
  if (token.length > 2 && title.includes(token)) return 12
  if (token.length > 2 && words.some((word) => split(word).some((w) => w.startsWith(token)))) return 10
  // "splitting" and "strings" find "split" and "string".
  if (token.length > 4 && [...parts, ...words].some((word) => word.length > 3 && token.startsWith(word)))
    return 8
  if (split(text).some((word) => word.startsWith(token))) return 5
  // The len of the topic Lists is the length of a list.
  if (kind.some((word) => word.startsWith(token))) return 5
  return 0
}
// Whether one letter too many, too few, wrong or exchanged with the next one separates the words.
function near(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 1 || a.length < 4) return false
  let i = 0
  while (i < a.length && a[i] === b[i]) i++
  const [x, y] = [a.slice(i), b.slice(i)]
  return (
    x.slice(1) === y.slice(1) ||
    x === y.slice(1) ||
    x.slice(1) === y ||
    (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2))
  )
}
export function search(items: Item[], query: string): Found[] {
  const whole = query.trim().toLowerCase().replace(/\s+/g, ' ')
  const all = split(whole)
  const useful = all.filter((token) => !small.has(token))
  const tokens = useful.length ? useful : all
  if (!tokens.length) return []
  const ranked = (score: (item: Item) => number) =>
    items
      .map((item, i) => ({ item, i, score: score(item) }))
      .filter((r) => r.score > 0)
      .sort((a, b) => b.score - a.score || a.item.title.length - b.item.title.length || a.i - b.i)
      .slice(0, 40)
      .map((r) => r.item.found)
  const bonus = (item: Item) =>
    (item.title === whole ? 100 : 0) +
    (item.found[0] === 'Topic' && item.title.startsWith(whole) ? 90 : 0) +
    (item.words.includes(whole) ? 70 : 0) +
    (item.found[4] ? 3 : 0)
  const every = ranked((item) => {
    const rates = tokens.map((token) => rate(item, token))
    return rates.every(Boolean) ? rates.reduce((a, b) => a + b) / tokens.length + bonus(item) : 0
  })
  if (every.length) return every
  const some = ranked((item) => {
    const rates = tokens.map((token) => rate(item, token)).filter((n) => n > 5)
    return rates.length * 2 >= tokens.length ? rates.reduce((a, b) => a + b, 0) : 0
  })
  if (some.length) return some
  return ranked((item) =>
    tokens.some((token) => [item.title, ...item.parts, ...item.words].some((word) => near(token, word)))
      ? 1
      : 0,
  )
}

// What the dialog offers before anybody has written something.
const first = [
  ...['syntax/first-program', 'functions/text', 'functions/numbers', 'functions/lists'],
  ...['functions/files', 'libraries/http', 'libraries/decimal'],
]
let list: Promise<Item[]> | undefined
const started = new WeakSet<HTMLDialogElement>()
export function openSearch(dialog: HTMLDialogElement) {
  const input = dialog.querySelector('input')!
  const results = dialog.querySelector('ul')!
  const state = dialog.querySelector('.search-state')!
  let active = -1
  function mark(next: number) {
    const options = Array.from(results.children)
    options[active]?.setAttribute('aria-selected', 'false')
    active = options.length ? (next + options.length) % options.length : -1
    const option = options[active]
    option?.setAttribute('aria-selected', 'true')
    option?.scrollIntoView({ block: 'nearest' })
    if (option) input.setAttribute('aria-activedescendant', option.id)
    else input.removeAttribute('aria-activedescendant')
  }
  async function show() {
    let items: Item[]
    try {
      list ??= fetch('/generated/search.json').then(async (response) => {
        if (!response.ok) throw Error('No list')
        return prepare(await response.json())
      })
      items = await list
    } catch {
      list = undefined
      state.textContent = 'The search could not be loaded. Please try again.'
      return
    }
    const query = input.value.trim()
    const found = query
      ? search(items, query)
      : first.flatMap((key) => items.filter((i) => i.found[2] === '/docs/' + key).map((i) => i.found))
    results.replaceChildren(
      ...found.map(([kind, title, url, text], i) => {
        const option = document.createElement('li')
        option.id = 'result-' + i
        option.role = 'option'
        option.ariaSelected = 'false'
        const link = document.createElement('a')
        link.href = url
        link.tabIndex = -1
        for (const [tag, content] of [
          ['strong', title],
          ['small', kind],
          ['span', text],
        ] as const) {
          if (!content) continue
          const part = document.createElement(tag)
          part.textContent = content
          link.append(part)
        }
        option.append(link)
        return option
      }),
    )
    input.setAttribute('aria-expanded', String(found.length > 0))
    state.textContent = !query
      ? 'Popular topics'
      : found.length
        ? found.length + (found.length === 1 ? ' result' : ' results')
        : `Nothing found for “${query}”. Try one other word, such as list, text or file.`
    active = -1
    mark(0)
    results.scrollTop = 0
  }
  if (!started.has(dialog)) {
    started.add(dialog)
    input.addEventListener('input', () => void show())
    input.addEventListener('keydown', (event) => {
      if (event.isComposing) return
      if (event.key === 'ArrowDown') mark(active + 1)
      else if (event.key === 'ArrowUp') mark(active - 1)
      else if (event.key === 'Enter') results.children[active]?.querySelector('a')?.click()
      // A search field would only empty itself at the first Escape.
      else if (event.key === 'Escape') dialog.close()
      else return
      event.preventDefault()
    })
    dialog.addEventListener('click', (event) => {
      const at = event.target as Element
      if (at === dialog || at.closest('a, [data-close]')) dialog.close()
    })
  }
  input.focus()
  input.select()
  void show()
}
