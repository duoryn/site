import { onMount } from 'fyrqo'

export function Controls() {
  onMount(() => {
    const root = document.documentElement
    const theme = document.getElementById('theme')
    function toggle() {
      const mode = root.dataset.mode === 'light' ? 'dark' : 'light'
      root.dataset.mode = mode
      try {
        localStorage.setItem('duoryn:theme', mode)
      } catch {
        /* session-only */
      }
    }
    theme?.addEventListener('click', toggle)
    if (document.querySelector('pm-copy-button')) void import('@prismora/elements/copy-button')
    const mobile = document.querySelector<HTMLDetailsElement>('.menu')
    const toc = document.querySelector<HTMLDetailsElement>('details.toc')
    const narrow = matchMedia('(max-width: 740px)')
    const adjustContents = () => {
      if (toc) toc.open = !narrow.matches
    }
    adjustContents()
    if (toc) narrow.addEventListener('change', adjustContents)
    // Keep the reader's place visible in long guides without scrolling the page
    // or interrupting someone browsing the contents with a mouse or keyboard.
    const headings = Array.from(toc?.querySelectorAll<HTMLAnchorElement>('a[href^="#"]') ?? [], (link) => ({
      link,
      target: document.getElementById(link.hash.slice(1)),
    })).reverse()
    let current: HTMLAnchorElement | undefined
    let frame = 0
    function markSection() {
      frame = 0
      if (!toc) return
      const line = Math.min(150, window.innerHeight * 0.25)
      const active = headings.find(({ target }) => target && target.getBoundingClientRect().top <= line)?.link
      if (active === current) return
      current?.removeAttribute('aria-current')
      current = active
      if (!active) return
      active.setAttribute('aria-current', 'location')
      if (narrow.matches || !toc.open || toc.matches(':focus-within, :hover')) return
      const y = active.offsetTop - toc.scrollTop
      if (y < 48 || y + active.offsetHeight > toc.clientHeight)
        toc.scrollTop = active.offsetTop - toc.clientHeight / 2
    }
    function trackSection() {
      if (!frame) frame = requestAnimationFrame(markSection)
    }
    if (headings.length) {
      trackSection()
      window.addEventListener('scroll', trackSection, { passive: true })
      window.addEventListener('resize', trackSection)
    }
    const close = (ev: Event) => {
      for (const menu of [mobile, narrow.matches && toc]) {
        if (menu && menu.open && (!menu.contains(ev.target as Node) || (ev.target as Element).closest('a')))
          menu.open = false
      }
    }
    const escape = (ev: KeyboardEvent) => {
      if (ev.key !== 'Escape') return
      const active = mobile?.open ? mobile : narrow.matches && toc?.open ? toc : null
      if (active) {
        active.open = false
        active.querySelector('summary')?.focus()
      }
    }
    document.addEventListener('click', close)
    document.addEventListener('keydown', escape)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', trackSection)
      window.removeEventListener('resize', trackSection)
      narrow.removeEventListener('change', adjustContents)
      theme?.removeEventListener('click', toggle)
      document.removeEventListener('click', close)
      document.removeEventListener('keydown', escape)
    }
  })
  return null
}
