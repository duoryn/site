import list from './topics.json'

// The topics of the function reference, in the order of the index.
export const topics = list
export const topicPath = (key: string) => `/docs/functions/${key}` as const
export const topicOf = (path: string) => topics.find(({ key }) => topicPath(key) === path)
export const groups = [...new Set(topics.map(({ group }) => group))].map((title) => ({
  title,
  topics: topics.filter(({ group }) => group === title),
}))
