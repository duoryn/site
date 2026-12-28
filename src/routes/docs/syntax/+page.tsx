import { Category } from '../../../components/Category'
import { metadata } from '../../../lib/site'

export const head = metadata(
  '/docs/syntax',
  'Duoryn syntax — Every word and sign with an example',
  'Learn how a Duoryn program is written. Values, if and match, loops, functions, records, enums, errors, permissions, packages and tests, each with examples.',
)
export default function Syntax() {
  return (
    <Category
      section="syntax"
      title="Syntax"
      intro="Every word and sign of the language. Each one has an example that you can run, its output, and what happens at the edges."
    />
  )
}
