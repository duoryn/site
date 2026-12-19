import { Intro, Link } from '../components/Common'
export const head = { title: 'Page not found · Duoryn', meta: [{ name: 'robots', content: 'noindex' }] }
export default function NotFound() {
  return (
    <div class="wrap inner">
      <Intro kicker="404" title="Page not found" intro="The address may have changed." />
      <Link href="/" text="Back to Duoryn" />
    </div>
  )
}
