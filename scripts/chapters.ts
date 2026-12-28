import type { Topic } from './functions'
import { slug } from './pages'

// The language guide of the release is one long text. The site shows each of its chapters on the
// page that it belongs to. A page names them in its header, and none may be missing or stand twice.
export type Chapter = { title: string; id: string; text: string; parts: { title: string; text: string }[] }
const cut = (text: string, mark: RegExp) => {
  const [start = '', ...rest] = text.split(mark)
  return {
    start: start.trim(),
    rest: rest.map((part) => ({
      title: part.slice(0, part.indexOf('\n')).trim(),
      text: part.slice(part.indexOf('\n')).trim(),
    })),
  }
}
// This heading comes with the guide of version 0.17.0.
export const withServer = (guide: string) => {
  const place = '\n`staticFile` serves what its folder contains'
  return guide.includes('\n### The HTTP server\n')
    ? guide
    : guide.replace(place, () => '\n### The HTTP server\n' + place)
}
export function chaptersOf(guide: string, topics: Topic[]) {
  const named = new Set(topics.flatMap((topic) => topic.guide))
  const found = new Map<string, Chapter>()
  for (const { title, text } of cut(guide, /^## /m).rest) {
    const { start, rest } = cut(text, /^### /m)
    found.set(title, {
      ...{ title, id: slug(title), text: start },
      parts: rest.filter((part) => !named.has(part.title)),
    })
    for (const part of rest)
      if (named.has(part.title)) found.set(part.title, { ...part, id: slug(part.title), parts: [] })
  }
  // Where a link into the guide leads now.
  const places = new Map<string, string>()
  for (const topic of topics)
    for (const title of topic.guide) {
      const chapter = found.get(title)
      if (!chapter) throw Error(`${topic.path}: the guide has no chapter ${title}`)
      for (const id of [chapter.id, ...chapter.parts.map((part) => slug(part.title))]) {
        if (places.has(id)) throw Error(`${topic.path}: the chapter ${title} stands on another page too`)
        places.set(id, topic.path)
      }
    }
  const lost = [...found.keys()].filter((title) => !named.has(title))
  if (lost.length) throw Error('No page shows these chapters of the guide: ' + lost.join(', '))
  return { chapters: (topic: Topic) => topic.guide.map((title) => found.get(title)!), places }
}
