import list from './topics.json'

export type Section = 'syntax' | 'functions' | 'libraries' | 'tools'
export type TopicInfo = Omit<(typeof list)[number], 'section' | 'path'> & {
  section: Section
  path: `/docs/${string}`
}
// The pages about the language, its functions and its libraries, in the order of the menu.
export const topics = list as TopicInfo[]
export const topicOf = (path: string) => topics.find((topic) => topic.path === path)
export const topicsIn = (section: Section) => topics.filter((topic) => topic.section === section)
export const groupsIn = (section: Section) =>
  [...new Set(topicsIn(section).map(({ group }) => group))].map((title) => ({
    title,
    topics: topicsIn(section).filter(({ group }) => group === title),
  }))
