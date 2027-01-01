import { For } from 'fyrqo'
import { DocsPage, SearchLink } from './DocsPage'
import { Intro } from './Common'
import { contents, countOf } from './Topic'
import { slugOf } from '../lib/docs'
import { groupsIn, type Section } from '../lib/topics'
import release from '../generated/release.json'

// The page of a main category: everything below it as cards, with the names that each page has.
export function Category(p: { section: Section; title: string; intro: string }) {
  const groups = groupsIn(p.section)
  const library = p.section === 'libraries'
  return (
    <DocsPage
      path={'/docs/' + p.section}
      headings={[
        ...(groups.length > 1 ? groups.map(({ title }) => ({ id: slugOf(title), label: title })) : []),
        { id: 'all-names', label: 'Every name' },
      ]}
    >
      <Intro kicker={`Docs · Duoryn ${release.version}`} title={p.title} intro={p.intro} />
      <SearchLink large />
      <For each={groups}>
        {(group) => (
          <>
            {groups.length > 1 && (
              <h2 class="docs-group" id={slugOf(group.title)}>
                {group.title}
              </h2>
            )}
            <div class="docs-grid">
              <For each={group.topics}>
                {(topic) => (
                  <a class="box" href={topic.path}>
                    <strong>{topic.title}</strong>
                    {library && <code>use {topic.uses.join(', ')}</code>}
                    <span>{topic.summary}</span>
                    <small>{countOf(contents[topic.id]!, p.section)}</small>
                  </a>
                )}
              </For>
            </div>
          </>
        )}
      </For>
      <h2 class="docs-group" id="all-names">
        Every name
      </h2>
      <For each={groups.flatMap(({ topics }) => topics)}>
        {(topic) => {
          const { names, types } = contents[topic.id]!
          return (
            <section class="name-list">
              <h3>
                <a href={topic.path}>{library ? 'use ' + topic.uses.join(', ') : topic.title}</a>
              </h3>
              <ul class="fn-names">
                <For each={names}>
                  {({ id, label }) => (
                    <li>
                      <a href={topic.path + '#' + id}>{label}</a>
                    </li>
                  )}
                </For>
                <For each={types}>
                  {(name) => (
                    <li>
                      <a class="fn-type" href={topic.path + '#type-' + name}>
                        {name}
                      </a>
                    </li>
                  )}
                </For>
              </ul>
            </section>
          )
        }}
      </For>
    </DocsPage>
  )
}
