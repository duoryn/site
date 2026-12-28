import { Category } from '../../../components/Category'
import { metadata } from '../../../lib/site'

export const head = metadata(
  '/docs/libraries',
  'Duoryn libraries — Web, databases, jobs, mail and security',
  'All libraries that come with Duoryn. HTTP server and client, PostgreSQL, MySQL, Redis, jobs, mail, cryptography and more, each with its functions and options.',
)
export default function Libraries() {
  return (
    <Category
      section="libraries"
      title="Libraries"
      intro="Everything here comes with Duoryn, so there is nothing to install. Load a library with its line at the top of your file. Its page shows a quick start, all functions with examples, and all types with their options."
    />
  )
}
