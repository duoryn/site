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
    function loadCopyButtons() {
      if (document.querySelector('pm-copy-button')) void import('@prismora/elements/copy-button')
    }
    loadCopyButtons()
    document.addEventListener('fyrqo:navigate-end', loadCopyButtons)
    const mobile = document.querySelector<HTMLDetailsElement>('.menu')
    const close = (ev: Event) => {
      if (mobile?.open && (!mobile.contains(ev.target as Node) || (ev.target as Element).closest('a')))
        mobile.open = false
    }
    const escape = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape' && mobile?.open) {
        mobile.open = false
        mobile.querySelector('summary')?.focus()
      }
    }
    document.addEventListener('click', close)
    document.addEventListener('keydown', escape)
    return () => {
      theme?.removeEventListener('click', toggle)
      document.removeEventListener('fyrqo:navigate-end', loadCopyButtons)
      document.removeEventListener('click', close)
      document.removeEventListener('keydown', escape)
    }
  })
  return null
}
