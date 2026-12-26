import { For } from 'fyrqo'
import { braces, library } from '@prismora/icons'
import { Icon } from './Common'
import { GuideNav } from './GuideNav'
import { groups, topicPath } from '../lib/topics'
import functions from '../generated/functions.json'
import '../styles/tables.css'
import '../styles/functions.css'

const pages: Record<string, (typeof functions)['basics']> = functions

// All topics, and the functions of the open one below their chapters.
export function FunctionNav({ topic }: { topic?: string }) {
  return (
    <GuideNav page="docs" title="Functions">
      <div class="pm-nav-group">
        <a class="pm-nav-link" href="/docs">
          <Icon i={library} />
          All guides
        </a>
        <a class="pm-nav-link" href="/docs/functions" aria-current={topic ? undefined : 'page'}>
          <Icon i={braces} />
          All functions
        </a>
      </div>
      <For each={groups}>
        {(group) => (
          <div class="pm-nav-group">
            <p class="fn-group">{group.title}</p>
            <For each={group.topics}>
              {({ key, title }) => (
                <div class="pm-nav-item">
                  <a
                    class="pm-nav-link"
                    href={topicPath(key)}
                    aria-current={key === topic ? 'page' : undefined}
                  >
                    <span class="pm-nav-label">{title}</span>
                  </a>
                  {key === topic && (
                    <div class="pm-nav-children" data-guide="">
                      <For each={pages[key]!.chapters}>
                        {(chapter) => (
                          <>
                            <a class="pm-nav-link fn-chapter" href={'#' + chapter.id}>
                              <span class="pm-nav-label">{chapter.label}</span>
                            </a>
                            <For each={chapter.entries}>
                              {({ id, label }) => (
                                <a class="pm-nav-link fn-name" href={'#' + id}>
                                  <span class="pm-nav-label">{label}</span>
                                </a>
                              )}
                            </For>
                          </>
                        )}
                      </For>
                    </div>
                  )}
                </div>
              )}
            </For>
          </div>
        )}
      </For>
    </GuideNav>
  )
}
