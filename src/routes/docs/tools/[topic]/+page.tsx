import type { PageProps } from 'fyrqo'
import { Topic, topicEntries, topicHead } from '../../../../components/Topic'

export const prerender = { entries: topicEntries('tools') }
export const head = ({ params }: PageProps<'/docs/tools/[topic]'>) => topicHead('tools', params.topic)
export default function Page({ params }: PageProps<'/docs/tools/[topic]'>) {
  return <Topic section="tools" name={params.topic} />
}
