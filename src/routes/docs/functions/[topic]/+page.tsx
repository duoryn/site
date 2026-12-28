import type { PageProps } from 'fyrqo'
import { Topic, topicEntries, topicHead } from '../../../../components/Topic'

export const prerender = { entries: topicEntries('functions') }
export const head = ({ params }: PageProps<'/docs/functions/[topic]'>) => topicHead('functions', params.topic)
export default function Page({ params }: PageProps<'/docs/functions/[topic]'>) {
  return <Topic section="functions" name={params.topic} />
}
