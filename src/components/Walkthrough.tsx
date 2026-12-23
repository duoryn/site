import { onMount } from 'fyrqo'

// The three steps of the packet on the home page.
export const events = [
  ['Scan', '64 MiB', 'Read every byte to calculate the checksum.'],
  ['Release', '2 bytes', 'Only the first and last bytes will be read again.'],
  ['Finish', '0 bytes', 'After both buffers are used, their payloads are released.'],
]

export function Walkthrough() {
  onMount(() => {
    const root = document.querySelector<HTMLElement>('.home')!
    const tabs = Array.from(root.querySelectorAll<HTMLButtonElement>('.tabs [role="tab"]'))
    const steps = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-step]'))
    const replay = root.querySelector<HTMLButtonElement>('[data-replay]')!
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    const timeouts: number[] = []
    const eventsController = new AbortController()
    const { signal } = eventsController
    function stop() {
      timeouts.splice(0).forEach((id) => window.clearTimeout(id))
      root.classList.remove('playing')
      replay.querySelector('span')!.textContent = 'Replay'
    }
    function choose(i: number) {
      root.dataset.stage = String(i)
      for (const [k, b] of steps.entries()) b.setAttribute('aria-pressed', String(k === i))
      root.querySelector('#detail')!.textContent = events[i]![2]!
      root.querySelector('.metric strong')!.textContent = events[i]![1]!
    }
    function run() {
      stop()
      if (motion.matches) {
        choose(1)
        return
      }
      choose(0)
      root.classList.add('playing')
      replay.querySelector('span')!.textContent = 'Stop'
      timeouts.push(
        window.setTimeout(() => choose(1), 1250),
        window.setTimeout(() => choose(2), 3050),
        window.setTimeout(() => {
          stop()
          choose(1)
        }, 4500),
      )
    }
    function select(i: number) {
      stop()
      for (const [k, b] of tabs.entries()) {
        b.setAttribute('aria-selected', String(i === k))
        b.tabIndex = k === i ? 0 : -1
        document.getElementById(b.getAttribute('aria-controls')!)!.hidden = k !== i
      }
      const link = root.querySelector<HTMLAnchorElement>('#edit-link')!
      link.href = tabs[i]!.dataset.href!
      link.querySelector('span')!.textContent = tabs[i]!.dataset.action!
    }
    for (const [i, b] of tabs.entries()) {
      b.addEventListener('click', () => select(i), { signal })
      b.addEventListener(
        'keydown',
        (e) => {
          const n = (
            { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: tabs.length - 1 } as Record<string, number>
          )[e.key]
          if (n === undefined) return
          e.preventDefault()
          const next = (n + tabs.length) % tabs.length
          select(next)
          tabs[next]!.focus()
        },
        { signal },
      )
    }
    for (const [i, b] of steps.entries())
      b.addEventListener(
        'click',
        () => {
          stop()
          choose(i)
        },
        { signal },
      )
    replay.addEventListener('click', () => (timeouts.length ? stop() : run()), { signal })
    motion.addEventListener(
      'change',
      () => {
        stop()
        choose(1)
      },
      { signal },
    )
    // A client navigation can display the static page before this module arrives.
    for (const button of [...tabs, ...steps, replay]) button.disabled = false
    choose(1)
    if (!motion.matches) run()
    return () => {
      eventsController.abort()
      stop()
    }
  })
  return null
}
