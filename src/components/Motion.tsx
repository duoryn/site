import { onMount } from 'fyrqo'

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
      const controls = chart.querySelector<HTMLElement>('.metrics')!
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
    const board = document.querySelector<HTMLElement>('.memory-board')!
    const toggle = board.querySelector<HTMLButtonElement>('.play-phases')!
    const steps = Array.from(board.querySelectorAll<HTMLButtonElement>('[data-phase-index]'))
    const details = board.querySelectorAll<HTMLElement>('[data-at]')
    let index = steps.length - 1
    let timer: number | undefined
    function show(next: number) {
      index = next
      board.dataset.phase = String(index)
      steps.forEach((b, i) => b.setAttribute('aria-pressed', String(i === index)))
      for (const item of details) item.hidden = item.dataset.at !== board.dataset.phase
    }
    function stop(paused = false) {
      clearInterval(timer)
      timer = undefined
      board.classList.remove('running')
      board.classList.toggle('paused', paused)
      toggle.querySelector('span')!.textContent = index === steps.length - 1 ? 'Replay' : 'Play'
    }
    function play() {
      if (reduce.matches || timer !== undefined) return
      if (index === steps.length - 1) show(0)
      board.classList.remove('paused')
      board.classList.add('running')
      toggle.querySelector('span')!.textContent = 'Pause'
      timer = window.setInterval(() => {
        show(index + 1)
        if (index === steps.length - 1) stop()
      }, 1850)
    }
    const once = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.intersectionRatio < 0.3) continue
          once.unobserve(entry.target)
          if (entry.target === board) play()
          else entry.target.classList.add('animate')
        }
      },
      { threshold: 0.3 },
    )
    board.querySelector<HTMLElement>('.phase-controls')!.hidden = false
    once.observe(board)
    steps.forEach((button, i) =>
      button.addEventListener(
        'click',
        () => {
          once.unobserve(board)
          show(i)
          stop()
        },
        { signal },
      ),
    )
    toggle.addEventListener(
      'click',
      () => {
        once.unobserve(board)
        if (timer !== undefined) stop(true)
        else play()
      },
      { signal },
    )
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
    reduce.addEventListener(
      'change',
      () => {
        show(steps.length - 1)
        stop()
      },
      { signal },
    )
    document.addEventListener(
      'visibilitychange',
      () => {
        if (document.hidden && timer !== undefined) stop(true)
      },
      { signal },
    )
    return () => {
      once.disconnect()
      controller.abort()
      stop()
    }
  })
  return null
}
