import type { PmDrawer } from '@prismora/elements/drawer'
import { onMount } from 'fyrqo'

export function GuideControls({ drawerId }: { drawerId: string }) {
  onMount(() => {
    const events = new AbortController()
    const { signal } = events
    const sidebar = document.getElementById('guide-index')!
    const nav = sidebar.querySelector('nav')!
    const drawer = document.getElementById(drawerId) as PmDrawer
    const trigger = document.querySelector<HTMLElement>('.pm-docs-open')!
    const reading = document.getElementById('reading')!
    const wide = matchMedia('(width >= 50rem)')
    const sections = Array.from(nav.querySelectorAll<HTMLAnchorElement>('a[href^="#"]'), (link) => ({
      link,
      target: document.getElementById(link.hash.slice(1))!,
    })).reverse()
    let current: HTMLAnchorElement | undefined
    let frame = 0
    function markSection() {
      frame = 0
      const threshold = Math.max(84, Math.min(150, innerHeight / 4))
      const next = (
        sections.find(({ target }) => target.getBoundingClientRect().top <= threshold) ?? sections.at(-1)
      )?.link
      if (next === current) return
      current?.removeAttribute('aria-current')
      current = next
      const topic = current?.closest('.pm-nav-item')?.querySelector('.toc-title') ?? current
      reading.textContent = topic?.querySelector('.pm-nav-label')?.textContent ?? ''
      if (!current) return
      current.setAttribute('aria-current', 'location')
      if (!wide.matches || sidebar.matches(':focus-within, :hover')) return
      const { top, bottom } = current.getBoundingClientRect()
      const box = sidebar.getBoundingClientRect()
      if (top < box.top + 6 || bottom > box.bottom - 6)
        sidebar.scrollTop += (top + bottom - box.top - box.bottom) / 2
    }
    function track() {
      if (!frame) frame = requestAnimationFrame(markSection)
    }
    window.addEventListener('scroll', track, { passive: true, signal })
    window.addEventListener('resize', track, { signal })
    track()

    // Move the same index into the mobile drawer, keeping one copy of every link.
    trigger.addEventListener(
      'click',
      async (event) => {
        event.preventDefault()
        try {
          await import('@prismora/elements/drawer')
          if (signal.aborted || wide.matches) return
          drawer.append(nav)
          drawer.show()
        } catch {
          location.hash = sidebar.id
        }
      },
      { signal },
    )
    drawer.addEventListener(
      'pm-open',
      () => {
        current?.scrollIntoView({ block: 'nearest' })
      },
      { signal },
    )
    drawer.addEventListener(
      'pm-close',
      () => {
        if (sidebar.isConnected) sidebar.append(nav)
      },
      { signal },
    )
    wide.addEventListener(
      'change',
      () => {
        if (wide.matches && drawer.open) void drawer.hide()
      },
      { signal },
    )
    nav.addEventListener(
      'click',
      (event) => {
        if ((event.target as Element).closest('a') && drawer.open) void drawer.hide()
      },
      { signal },
    )
    return () => {
      cancelAnimationFrame(frame)
      events.abort()
    }
  })
  return null
}
