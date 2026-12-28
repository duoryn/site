import type { PageProps } from 'fyrqo'
import { Topic, topicEntries, topicHead } from '../../../../components/Topic'

export const prerender = { entries: topicEntries('libraries') }
export const head = ({ params }: PageProps<'/docs/libraries/[topic]'>) => topicHead('libraries', params.topic)
export default function Page({ params }: PageProps<'/docs/libraries/[topic]'>) {
  return <Topic section="libraries" name={params.topic} />
}
