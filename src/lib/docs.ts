import { guidePath, guides, type Guide } from './site'
import { groupsIn, type Section } from './topics'

export type DocPage = { path: string; title: string; summary: string; name?: string }
export type DocSection = {
  title: string
  summary: string
  /** The page that shows everything of this section. */
  path?: string
  groups: { title: string; pages: DocPage[] }[]
}
const guide = (key: Guide): DocPage => ({ path: guidePath(key), ...guides[key] })
const pagesOf = (section: Section) =>
  groupsIn(section).map(({ title, topics }) => ({
    title: section === 'syntax' || section === 'tools' ? '' : title,
    pages: topics.map(({ path, title, summary, uses }) => ({
      path,
      title,
      summary,
      ...(section === 'libraries' ? { name: uses.join(', ') } : {}),
    })),
  }))

// The one menu of the documentation. Every page shows all of it, in this order.
export const docSections: DocSection[] = [
  {
    title: 'Start',
    summary: 'Install Duoryn and write your first programs.',
    groups: [
      {
        title: '',
        pages: [
          { path: '/docs', title: 'Overview', summary: 'Everything in the documentation at a glance.' },
          {
            path: '/get-started',
            title: 'Install',
            summary: 'Download Duoryn, start a project and set up your editor.',
          },
          {
            path: '/docs/learn',
            title: 'Lessons',
            summary: 'Short lessons to run in your browser, without an installation.',
          },
          {
            path: '/docs/service',
            title: 'Build a small service',
            summary: 'From an empty folder to a service under systemd in seven steps.',
          },
          guide('one-page'),
        ],
      },
    ],
  },
  {
    title: 'Syntax',
    summary: 'How you write a program: every word and sign of the language with an example.',
    path: '/docs/syntax',
    groups: pagesOf('syntax'),
  },
  {
    title: 'Functions',
    summary: 'What is built into the language. You can call all of it at once, without a use line.',
    path: '/docs/functions',
    groups: pagesOf('functions'),
  },
  {
    title: 'Libraries',
    summary: 'What comes with Duoryn and is loaded with one line, such as use http.',
    path: '/docs/libraries',
    groups: pagesOf('libraries'),
  },
  {
    title: 'Check and build',
    summary: 'From a source file to a finished application, with the compiler and your editor.',
    groups: [{ title: '', pages: [...pagesOf('tools').flatMap(({ pages }) => pages), guide('errors')] }],
  },
  {
    title: 'Production',
    summary: 'Run a service, and what has been tested.',
    groups: [{ title: '', pages: [guide('services'), guide('production'), guide('versions')] }],
  },
  {
    title: 'How it works',
    summary: 'Memory, the compiler and the server from the inside.',
    groups: [{ title: '', pages: [guide('overview'), guide('memory'), guide('architecture')] }],
  },
]
export const docPages = docSections.flatMap(({ path, title, summary, groups }) => [
  ...(path ? [{ path, title: 'All ' + title.toLowerCase(), summary }] : []),
  ...groups.flatMap(({ pages }) => pages),
])
export const slugOf = (title: string) => title.toLowerCase().replaceAll(' ', '-')
