import { Category } from '../../../components/Category'
import { metadata } from '../../../lib/site'

export const head = metadata(
  '/docs/functions',
  'Duoryn functions — Everything built into the language',
  'Find every built-in function of Duoryn. Numbers, text, lists, maps, JSON, files, the store and more, each with its types, a complete example and its output.',
)
export default function Functions() {
  return (
    <Category
      section="functions"
      title="Functions"
      intro="These functions are built into the language, so you can call them at once. For servers, databases, mail and more there are libraries, which you load with one line."
    />
  )
}
