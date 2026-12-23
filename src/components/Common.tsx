import { arrowRight, arrowUpRight, play, type IconData } from '@prismora/icons'
import { codeHtml } from '../lib/code'
import type { Sample } from '../lib/site'

export function Icon(p: { i: IconData }) {
  return (
    <svg
      class="icon"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.8"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
      innerHTML={p.i.body}
    />
  )
}
export function Logo() {
  return (
    <a href="/" class="brand">
      <img src="/favicon.svg" width="39" height="39" alt="" />
      <span>Duoryn</span>
    </a>
  )
}
export function Start() {
  return (
    <a class="pm-button btn primary" href="/get-started">
      Get started <Icon i={arrowRight} />
    </a>
  )
}
export function Try(p: { sample?: Sample }) {
  return (
    <a class="pm-button btn secondary" href={p.sample ? '/playground?example=' + p.sample : '/playground'}>
      <Icon i={play} />
      {p.sample ? 'Open in playground' : 'Try playground'}
    </a>
  )
}
export function Link(p: { href: string; text: string; diagonal?: boolean }) {
  return (
    <a class="inline-link" href={p.href}>
      {p.text}
      <Icon i={p.diagonal ? arrowUpRight : arrowRight} />
    </a>
  )
}
export function Copy(p: { value: string; label?: string }) {
  return <pm-copy-button variant="ghost" label={p.label ?? 'Copy code'} value={p.value} />
}
export function Code(p: { code: string; label: string; from?: number }) {
  return (
    <pre class="source" tabindex="0" role="region" aria-label={p.label + ' source'}>
      <code innerHTML={codeHtml(p.code, p.from)} />
    </pre>
  )
}
export function Command(p: { command: string; label: string }) {
  return (
    <div class="command">
      <pre tabindex="0" role="region" aria-label={p.label}>
        <code>{p.command}</code>
      </pre>
      <Copy value={p.command} label="Copy command" />
    </div>
  )
}
export function Intro(p: { kicker: string; title: string; intro: string }) {
  return (
    <div class="intro">
      <p class="eyebrow">{p.kicker}</p>
      <h1>{p.title}</h1>
      <p class="lead">{p.intro}</p>
    </div>
  )
}
export function CodeBox(p: { name: string; code: string; label: string; copy?: string }) {
  return (
    <div class="box code-box">
      <div class="file">
        <span>
          <span class="file-dot" />
          {p.name}
        </span>
        <Copy value={p.copy ?? p.code} />
      </div>
      <Code code={p.code} label={p.label} />
    </div>
  )
}
