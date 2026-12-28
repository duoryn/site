// The page of a topic by its id: json is /docs/functions/json and use-json is /docs/libraries/json.
export const topicPath = (id: string) => {
  const [, kind, key] = /^(use|syntax|tools)-(.+)$/.exec(id) ?? []
  return `/docs/${kind === 'use' ? 'libraries' : (kind ?? 'functions')}/${key ?? id}`
}
