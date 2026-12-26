import { For } from 'fyrqo'
import { arrowRight } from '@prismora/icons'
import { Icon, Intro } from '../../../components/Common'
import { SearchLink } from '../../../components/GuideNav'
import { FunctionNav } from '../../../components/FunctionNav'
import { metadata } from '../../../lib/site'
import { groups, topicPath } from '../../../lib/topics'
import functions from '../../../generated/functions.json'
import release from '../../../generated/release.json'

export const head = metadata(
  '/docs/functions',
  'Duoryn functions — Every function by topic, with examples',
  'Find every function of Duoryn by topic. Text, numbers, lists, files, HTTP, databases and more, each with its types, a complete example and its output.',
)
const pages: Record<string, (typeof functions)['basics']> = functions

export default function Functions() {
  return (
    <div class="wrap inner docs-layout pm-docs">
      <FunctionNav />
      <article class="docs pm-docs-main">
        <Intro
          kicker={`Docs · Duoryn ${release.version}`}
          title="Functions"
          intro="Everything that you can call, by topic. Each function has its types, a complete example with its output, and its edge cases: what you get for empty, wrong and extreme values."
        />
        <SearchLink large />
        <For each={groups}>
          {(group) => (
            <>
              <h2 class="docs-group">{group.title}</h2>
              <div class="fn-topics">
                <For each={group.topics}>
                  {(topic) => (
                    <section class="box">
                      <h3>
                        <a href={topicPath(topic.key)}>
                          {topic.title}
                          <Icon i={arrowRight} />
                        </a>
                      </h3>
                      <p>{topic.summary}</p>
                      <ul class="fn-names">
                        <For each={pages[topic.key]!.chapters.flatMap((chapter) => chapter.entries)}>
                          {({ id, label }) => (
                            <li>
                              <a href={topicPath(topic.key) + '#' + id}>{label}</a>
                            </li>
                          )}
                        </For>
                      </ul>
                    </section>
                  )}
                </For>
              </div>
            </>
          )}
        </For>
      </article>
    </div>
  )
}
