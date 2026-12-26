import type { PageProps } from 'fyrqo'
import { arrowLeft, arrowRight } from '@prismora/icons'
import { Icon, Intro, Link } from '../../../../components/Common'
import { FunctionNav } from '../../../../components/FunctionNav'
import { metadata } from '../../../../lib/site'
import { topicOf, topicPath, topics } from '../../../../lib/topics'
import functions from '../../../../generated/functions.json'
import release from '../../../../generated/release.json'

export const prerender = { entries: () => topics.map(({ key }) => ({ topic: key })) }
export const head = ({ params }: PageProps<'/docs/functions/[topic]'>) => {
  const { key, title, summary } = topicOf(topicPath(params.topic))!
  return metadata(
    topicPath(key),
    `${title} in Duoryn — Functions with examples`,
    `${summary} Every function with its types, a complete example and its output.`,
  )
}
const pages: Record<string, (typeof functions)['basics']> = functions

export default function Topic({ params }: PageProps<'/docs/functions/[topic]'>) {
  const place = topics.findIndex(({ key }) => key === params.topic)
  const topic = topics[place]!
  const before = topics[place - 1]
  const next = topics[place + 1]
  return (
    <div class="wrap inner docs-layout pm-docs">
      <FunctionNav topic={topic.key} />
      <article class="docs pm-docs-main">
        <Intro kicker={`Functions · Duoryn ${release.version}`} title={topic.title} intro={topic.summary} />
        <Link href={topicPath(topic.key) + '.md'} text="Markdown" diagonal />
        <div class="prose functions" innerHTML={pages[topic.key]!.html} />
        <nav class="guide-steps" aria-label="More topics">
          {before && (
            <a href={topicPath(before.key)}>
              <Icon i={arrowLeft} />
              <span>
                <small>Previous</small>
                {before.title}
              </span>
            </a>
          )}
          {next && (
            <a href={topicPath(next.key)} class="next">
              <span>
                <small>Next</small>
                {next.title}
              </span>
              <Icon i={arrowRight} />
            </a>
          )}
        </nav>
      </article>
    </div>
  )
}
