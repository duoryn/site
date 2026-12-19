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
      narrow.removeEventListener('change', adjustContents)
      theme?.removeEventListener('click', toggle)
      document.removeEventListener('click', close)
      document.removeEventListener('keydown', escape)
    }
  })
  return null
}
