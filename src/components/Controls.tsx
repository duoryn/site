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
    // The search is a link to the list of all functions until its code has arrived.
    const dialog = document.getElementById('search') as HTMLDialogElement
    async function search() {
      if (dialog.open) return
      dialog.showModal()
      const { openSearch } = await import('../lib/search')
      openSearch(dialog)
    }
    function find(ev: MouseEvent) {
      if (ev.button || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return
      if (!(ev.target as Element).closest?.('[data-search]')) return
      ev.preventDefault()
      ev.stopPropagation()
      if (mobile) mobile.open = false
      void search()
    }
    function shortcut(ev: KeyboardEvent) {
      const at = ev.composedPath()[0] as HTMLElement
      const writing = at.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(at.tagName ?? '')
      const command = (ev.ctrlKey || ev.metaKey) && !ev.shiftKey && !ev.altKey && ev.key.toLowerCase() === 'k'
      if (ev.defaultPrevented || !(command || (ev.key === '/' && !writing && !ev.ctrlKey && !ev.metaKey)))
        return
      ev.preventDefault()
      void search()
    }
    // The router of the site listens as well, so this one comes first.
    document.addEventListener('click', find, true)
    document.addEventListener('keydown', shortcut)
    document.addEventListener('click', close)
    document.addEventListener('keydown', escape)
    return () => {
      theme?.removeEventListener('click', toggle)
      document.removeEventListener('fyrqo:navigate-end', loadCopyButtons)
      document.removeEventListener('click', find, true)
      document.removeEventListener('keydown', shortcut)
      document.removeEventListener('click', close)
      document.removeEventListener('keydown', escape)
    }
  })
  return null
}
