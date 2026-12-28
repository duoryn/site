import type { PmDrawer } from '@prismora/elements/drawer'
import { onMount } from 'fyrqo'

// Where the menu stood on the page before, so that it does not jump.
let place = 0

export function GuideControls() {
  onMount(() => {
    const events = new AbortController()
    const { signal } = events
    const sidebar = document.getElementById('guide-index')!
    const nav = sidebar.querySelector('nav')!
    const drawer = document.getElementById('docs-drawer') as PmDrawer
    const trigger = document.querySelector<HTMLElement>('.pm-docs-open')!
    const reading = document.getElementById('reading')!
    const wide = matchMedia('(width >= 50rem)')
    const sections = Array.from(document.querySelectorAll<HTMLAnchorElement>('.page-toc a'), (link) => ({
      link,
      target: document.getElementById(link.hash.slice(1))!,
    })).reverse()
    const index = document.querySelector<HTMLElement>('.page-toc')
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
      reading.textContent = current?.querySelector('.pm-nav-label')?.textContent ?? ''
      if (!current) return
      current.setAttribute('aria-current', 'location')
      if (index && !index.matches(':focus-within, :hover')) show(index, current)
    }
    function show(list: HTMLElement, link: HTMLElement) {
      const { top, bottom } = link.getBoundingClientRect()
      const box = list.getBoundingClientRect()
      if (top < box.top + 6 || bottom > box.bottom - 6)
        list.scrollTop += (top + bottom - box.top - box.bottom) / 2
    }
    const page = nav.querySelector<HTMLElement>('[aria-current="page"]')
    sidebar.scrollTop = place
    if (page && wide.matches) show(sidebar, page)
    sidebar.addEventListener('scroll', () => (place = sidebar.scrollTop), { passive: true, signal })
    // On a narrow screen the list stands above the text, closed.
    const small = matchMedia('(width < 75rem)')
    const details = index?.querySelector('details')
    const fold = () => {
      if (details) details.open = !small.matches
    }
    fold()
    small.addEventListener('change', fold, { signal })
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
        page?.scrollIntoView({ block: 'center' })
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
