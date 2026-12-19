import type { PmSelect } from '@prismora/elements/select'
import { onMount } from 'fyrqo'
import { runBrowser } from '../lib/run-browser'
import sources from '../generated/source.json'
import type { Result, Mode } from '../../server/runner'

const examples: Record<string, string> = {
  ...sources,
  input: 'fn main() uses input, console {\n    let name = input()\n    print("Hello, " + name + "!")\n}\n',
  new: 'fn main() {\n    \n}\n',
}

export function PlayControls() {
  onMount(() => {
    const select = document.getElementById('program') as PmSelect
    void import('@prismora/elements/select')
    const plain = document.getElementById('plain') as HTMLTextAreaElement
    const el = (name: string) => document.getElementById(name)!
    const events = new AbortController()
    const { signal } = events
    const actionButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-action]'))
    const stdin = el('stdin') as HTMLTextAreaElement
    let controller: AbortController | undefined
    let cm: ReturnType<typeof import('../lib/editor').editor> | undefined
    const lessons = document.querySelectorAll<HTMLElement>('[data-lesson]')
    for (const lesson of lessons) examples[lesson.dataset.lesson!] = lesson.dataset.source! + '\n'
    let key = new URLSearchParams(location.search).get('example') ?? 'hello'
    if (!Object.hasOwn(examples, key)) key = 'hello'
    const drafts = new Map<string, string>()
    const storageKey = () => 'duoryn:draft:' + key
    let source = ''
    function save(text: string) {
      source = text
      drafts.set(key, text)
      try {
        localStorage.setItem(storageKey(), text)
        el('saved').textContent = 'Draft saved in this browser'
      } catch {
        el('saved').textContent = 'Draft kept in this tab'
      }
    }
    function clear() {
      el('console').scrollTop = 0
      for (const id of ['stdout', 'stderr', 'status', 'command']) el(id).textContent = ''
      el('jump').hidden = true
      delete el('status').dataset.state
    }
    function load(reset = false) {
      let saved = drafts.get(key)
      try {
        saved ??= localStorage.getItem(storageKey()) ?? undefined
      } catch {
        /* session-only */
      }
      source = (!reset ? saved : undefined) ?? examples[key]!
      select.value = key
      if (cm) cm.set(source)
      else plain.value = source
      if (reset) save(source)
      el('saved').textContent = !reset && saved !== undefined ? 'Draft restored' : 'Local session'
      stdin.value = key === 'input' ? 'Ada' : ''
      for (const lesson of lessons) {
        lesson.hidden = lesson.dataset.lesson !== key
        if (!lesson.hidden) stdin.value = lesson.dataset.input ?? ''
      }
      clear()
      el('status').textContent = 'Press Run to see your output here.'
    }
    function busy(value: boolean) {
      stdin.readOnly = value
      select.disabled = value
      ;(el('reset') as HTMLButtonElement).disabled = value
      ;(el('clear-output') as HTMLButtonElement).disabled = value
      for (const b of actionButtons) {
        b.disabled = value
        if (b.dataset.action === 'run') b.hidden = value
      }
      el('stop').hidden = !value
    }
    async function run(mode: Mode = 'run') {
      if (controller) return
      if (matchMedia('(max-width: 830px)').matches && document.activeElement instanceof HTMLElement)
        document.activeElement.blur()
      const operation = new AbortController()
      controller = operation
      clear()
      busy(true)
      el('command').textContent = `$ duoryn ${mode} main.duo${mode === 'explain' ? ' --memory' : ''}`
      const status = el('status')
      const ready = () => {
        status.textContent =
          mode === 'run' ? 'Compiling and running…' : mode === 'check' ? 'Checking…' : 'Analyzing memory…'
      }
      let timer = window.setTimeout(() => operation.abort('timeout'), 20000)
      try {
        let result: Result
        if (import.meta.env.FYRQO_PUBLIC_LOCAL_RUNNER === '1') {
          ready()
          const response = await fetch('/api/run', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ source, mode, input: stdin.value }),
            signal: operation.signal,
          })
          if (!response.headers.get('content-type')?.includes('application/json'))
            throw Error('Runner unavailable. Start the local website with bun run preview.')
          const body = (await response.json()) as Result & { error?: string }
          if (!response.ok) throw Error(body.error || 'Could not run this program.')
          result = body
        } else {
          status.textContent = 'Loading Duoryn…'
          result = await runBrowser(
            document.querySelector<HTMLElement>('.workspace')!.dataset.worker!,
            { source, input: stdin.value, mode },
            operation.signal,
            () => {
              clearTimeout(timer)
              timer = window.setTimeout(() => operation.abort('timeout'), 10000)
              ready()
            },
          )
        }
        el('stdout').textContent = result.stdout
        el('stderr').textContent = result.stderr
        const line = result.stderr.match(/main\.duo:(\d+):/)
        if (line && cm) {
          el('jump').textContent = 'Go to line ' + line[1]
          el('jump').onclick = () => {
            el('editor').scrollIntoView({ block: 'center' })
            cm?.goto(Number(line[1]))
          }
          el('jump').hidden = false
        }
        status.dataset.state = result.exitCode === 0 && !result.reason ? 'ok' : 'error'
        status.textContent = `${result.reason || 'Exit code ' + result.exitCode} · ${result.elapsed} ms`
      } catch (err) {
        status.dataset.state = 'error'
        status.textContent = operation.signal.aborted
          ? operation.signal.reason === 'timeout'
            ? 'Request timed out.'
            : 'Stopped.'
          : err instanceof Error
            ? err.message
            : 'Could not run this program.'
      } finally {
        clearTimeout(timer)
        busy(false)
        controller = undefined
        if (!signal.aborted && matchMedia('(max-width: 830px)').matches) {
          el('console').scrollIntoView({ block: 'nearest' })
        }
      }
    }
    load()
    plain.addEventListener('input', () => save(plain.value), { signal })
    plain.addEventListener(
      'keydown',
      (e) => {
        if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
          e.preventDefault()
          void run()
        }
      },
      { signal },
    )
    void import('../lib/editor')
      .then(({ editor }) => {
        if (!signal.aborted) cm = editor(el('editor'), source, save, () => void run())
      })
      .catch(() => {
        el('saved').textContent = 'Plain text editor'
      })
    select.addEventListener(
      'pm-change',
      () => {
        if (!select.value || !Object.hasOwn(examples, select.value)) return
        key = select.value
        history.replaceState(null, '', '?example=' + key)
        load()
      },
      { signal },
    )
    for (const btn of actionButtons)
      btn.addEventListener('click', () => void run(btn.dataset.action as Mode), { signal })
    const click = (id: string, fn: () => void) => el(id).addEventListener('click', fn, { signal })
    click('stop', () => controller?.abort())
    click('reset', () => {
      if (source === examples[key] || confirm('Restore the example and discard your edits?')) load(true)
    })
    click('clear-output', clear)
    click('download-source', () => {
      const a = document.createElement('a')
      a.href = URL.createObjectURL(new Blob([source], { type: 'text/plain' }))
      a.download = 'main.duo'
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 1000)
    })
    async function copy(text: string) {
      try {
        await navigator.clipboard.writeText(text)
        el('saved').textContent = 'Copied to clipboard'
      } catch {
        el('saved').textContent = 'Clipboard unavailable. Select and copy the text.'
      }
    }
    click('copy-source', () => void copy(source))
    click('copy-output', () => void copy((el('stdout').textContent ?? '') + (el('stderr').textContent ?? '')))
    return () => {
      events.abort()
      controller?.abort()
      cm?.destroy()
    }
  })
  return null
}
