import type { PageProps } from 'fyrqo'
import { Topic, topicEntries, topicHead } from '../../../../components/Topic'

export const prerender = { entries: topicEntries('syntax') }
export const head = ({ params }: PageProps<'/docs/syntax/[topic]'>) => topicHead('syntax', params.topic)
export default function Page({ params }: PageProps<'/docs/syntax/[topic]'>) {
  return <Topic section="syntax" name={params.topic} />
}
