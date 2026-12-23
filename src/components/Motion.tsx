import { onMount } from 'fyrqo'

type Board = { element: HTMLElement; play(): void; pause(): void; finish(): void }

// Four steps of a buffer's life. The board plays them once when it comes into view.
function memoryBoard(signal: AbortSignal, touched: (board: HTMLElement) => void): Board | undefined {
  const element = document.querySelector<HTMLElement>('.memory-board')
  if (!element) return
  const toggle = element.querySelector<HTMLButtonElement>('.play-phases')!
  const steps = Array.from(element.querySelectorAll<HTMLButtonElement>('[data-phase-index]'))
  const details = element.querySelectorAll<HTMLElement>('[data-at]')
  const last = steps.length - 1
  let index = last
  let timer: number | undefined
  function show(next: number) {
    index = next
    element!.dataset.phase = String(index)
    steps.forEach((b, i) => b.setAttribute('aria-pressed', String(i === index)))
    for (const item of details) item.hidden = item.dataset.at !== element!.dataset.phase
  }
  function stop(paused = false) {
    clearInterval(timer)
    timer = undefined
    element!.classList.remove('running')
    element!.classList.toggle('paused', paused)
    toggle.querySelector('span')!.textContent = index === last ? 'Replay' : 'Play'
  }
  function play() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || timer !== undefined) return
    if (index === last) show(0)
    element!.classList.remove('paused')
    element!.classList.add('running')
    toggle.querySelector('span')!.textContent = 'Pause'
    timer = window.setInterval(() => {
      show(index + 1)
      if (index === last) stop()
    }, 1850)
  }
  element.querySelector<HTMLElement>('.phase-controls')!.hidden = false
  steps.forEach((button, i) =>
    button.addEventListener(
      'click',
      () => {
        touched(element)
        show(i)
        stop()
      },
      { signal },
    ),
  )
  toggle.addEventListener(
    'click',
    () => {
      touched(element)
      if (timer !== undefined) stop(true)
      else play()
    },
    { signal },
  )
  return {
    element,
    play,
    pause: () => {
      if (timer !== undefined) stop(true)
    },
    finish: () => {
      show(last)
      stop()
    },
  }
}

export function Motion() {
  onMount(() => {
    const controller = new AbortController()
    const { signal } = controller
    const reduce = matchMedia('(prefers-reduced-motion: reduce)')
    const reads = document.querySelector<HTMLElement>('#reads')
    if (reads) {
      const controls = reads.querySelector<HTMLElement>('.read-options')!
      const buttons = controls.querySelectorAll<HTMLButtonElement>('[data-bytes]')
      const outcomes = reads.querySelectorAll<HTMLElement>('[data-outcome]')
      controls.hidden = false
      for (const button of buttons) {
        button.addEventListener(
          'click',
          () => {
            reads.dataset.live = button.dataset.bytes
            for (const item of buttons) item.setAttribute('aria-pressed', String(item === button))
            for (const item of outcomes) item.hidden = item.dataset.outcome !== reads.dataset.live
          },
          { signal },
        )
      }
    }
    for (const chart of document.querySelectorAll<HTMLElement>('.chart')) {
      const controls = chart.querySelector<HTMLElement>('.metrics')
      if (!controls) continue
      const buttons = controls.querySelectorAll<HTMLButtonElement>('[data-bars]')
      const rows = chart.querySelectorAll<HTMLElement>('.barrow')
      controls.hidden = false
      for (const button of buttons) {
        button.addEventListener(
          'click',
          () => {
            const bars: { scale: string; text: string }[] = JSON.parse(button.dataset.bars!)
            for (const item of buttons) item.setAttribute('aria-pressed', String(item === button))
            chart.querySelector('figcaption span')!.textContent = button.dataset.label!
            rows.forEach((row, i) => {
              row.querySelector<HTMLElement>('.bar')!.style.scale = bars[i]!.scale + ' 1'
              row.querySelector('span')!.textContent = bars[i]!.text
            })
          },
          { signal },
        )
      }
    }
    const once = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.intersectionRatio < 0.3) continue
          once.unobserve(entry.target)
          if (entry.target === board?.element) board.play()
          else entry.target.classList.add('animate')
        }
      },
      { threshold: 0.3 },
    )
    const board = memoryBoard(signal, (element) => once.unobserve(element))
    if (board) once.observe(board.element)
    for (const figure of document.querySelectorAll<HTMLElement>('[data-scene]')) {
      once.observe(figure)
      const replay = figure.querySelector<HTMLButtonElement>('.scene-replay')
      if (!replay) continue
      replay.hidden = false
      replay.addEventListener(
        'click',
        () => {
          once.unobserve(figure)
          figure.classList.add('animate')
          for (const anim of figure.getAnimations({ subtree: true })) {
            if (anim instanceof CSSAnimation) anim.currentTime = 0
          }
        },
        { signal },
      )
    }
    reduce.addEventListener('change', () => board?.finish(), { signal })
    document.addEventListener(
      'visibilitychange',
      () => {
        if (document.hidden) board?.pause()
      },
      { signal },
    )
    return () => {
      once.disconnect()
      controller.abort()
      board?.pause()
    }
  })
  return null
}
