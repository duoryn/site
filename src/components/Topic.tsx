import { For } from 'fyrqo'
import { DocsPage, type Heading } from './DocsPage'
import { Copy, Intro, Link } from './Common'
import { metadata, repository } from '../lib/site'
import { topicsIn, type Section, type TopicInfo } from '../lib/topics'
import functions from '../generated/functions.json'
import release from '../generated/release.json'

type Content = {
  html: string
  chapters: Heading[]
  names: { id: string; label: string }[]
  types: string[]
  permissions: string[]
}
export const contents = functions as Record<string, Content>
const many = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`
export const countOf = ({ names, types }: Content, section: Section) =>
  many(names.length, section === 'syntax' ? 'form' : 'function') +
  (types.length ? ', ' + many(types.length, 'type') : '')
const words = {
  syntax: ['Syntax', 'Duoryn syntax', 'With a complete example for every form, its output and edge cases.'],
  functions: [
    'Functions',
    'Duoryn functions',
    'Every function with its types, a complete example and its output.',
  ],
  libraries: ['Libraries', 'Duoryn library', 'Quick start, all functions with examples, types and options.'],
  tools: ['Check and build', 'Duoryn compiler', 'With the commands and settings that you need.'],
} satisfies Record<Section, [string, string, string]>

const find = (section: Section, key: string) => topicsIn(section).find((topic) => topic.key === key)!
export const topicEntries = (section: Section) => () => topicsIn(section).map(({ key }) => ({ topic: key }))
export const topicHead = (section: Section, key: string) => {
  const { path, title, summary } = find(section, key)
  const [, name, text] = words[section]
  const start = section === 'libraries' ? `use ${find(section, key).uses.join(', ')} — ${title}` : title
  return metadata(path, `${start} · ${name}`, `${summary} ${text}`)
}
// What the page of a package says at its top: the name, what is in it and what it may reach.
function Facts({ topic, content }: { topic: TopicInfo; content: Content }) {
  const { permissions } = content
  const lines = topic.uses.map((name) => 'use ' + name).join('\n')
  return (
    <div class="library-facts">
      <p>
        {topic.uses.length > 1 ? 'These lines' : 'This line'} at the top of your file{' '}
        {topic.uses.length > 1 ? 'load' : 'loads'} the library. There is nothing to install.
      </p>
      <div class="library-use">
        <code>{lines}</code>
        <Copy value={lines} label="Copy" />
      </div>
      <dl>
        <div>
          <dt>Comes with</dt>
          <dd>Duoryn {release.version}</dd>
        </div>
        <div>
          <dt>Contents</dt>
          <dd>{countOf(content, 'libraries')}</dd>
        </div>
        <div>
          <dt>Permissions</dt>
          <dd>
            {permissions.length ? (
              <For each={permissions}>{(name) => <code>{name}</code>}</For>
            ) : (
              'none needed'
            )}
          </dd>
        </div>
        <div>
          <dt>Source</dt>
          <dd>
            <For each={topic.uses}>
              {(name) => <a href={`${repository}/blob/v${release.version}/std/${name}.duo`}>{name}.duo</a>}
            </For>
          </dd>
        </div>
      </dl>
    </div>
  )
}
export function Topic(p: { section: Section; name: string }) {
  const topic = find(p.section, p.name)
  const content = contents[topic.id]!
  return (
    <DocsPage path={topic.path} headings={content.chapters}>
      <Intro
        kicker={`${words[p.section][0]} · Duoryn ${release.version}`}
        title={topic.title}
        intro={topic.summary}
      />
      {p.section === 'libraries' && <Facts topic={topic} content={content} />}
      <Link href={topic.path + '.md'} text="Markdown" diagonal />
      <div class="prose functions" innerHTML={content.html} />
    </DocsPage>
  )
}
