import type { PmDialog } from '@prismora/elements/dialog'
import type { PmSelect } from '@prismora/elements/select'
import { onMount } from 'fyrqo'
import { topicPath } from '../lib/topic-path'
import { runBrowser } from '../lib/run-browser'
import sources from '../generated/source.json'
import type { Result, Mode } from '../../server/runner'

// The service needs a network and runs with the Linux compiler only.
const { service: _, ...programs } = sources
const examples: Record<string, string> = {
  ...programs,
  input:
    'fn main() uses input, console {\n    let name = readLine()?.getOr("nobody")\n    print("Hello, " + name + "!")\n}\n',
  new: 'fn main() {\n    \n}\n',
}

export function PlayControls() {
  onMount(() => {
    void import('@prismora/elements/select')
    const resetDialog = document.querySelector<PmDialog>('pm-dialog#reset-dialog')!
    const plain = document.getElementById('plain') as HTMLTextAreaElement
    const el = (name: string) => document.getElementById(name)!
    const groups = Array.from(
      document.querySelectorAll<HTMLButtonElement>('.program-groups button'),
      (button) => ({
        button,
        picker: el(button.getAttribute('aria-controls')!) as PmSelect,
      }),
    )
    const guide = el('guide') as HTMLAnchorElement
    const events = new AbortController()
    const { signal } = events
    const actionButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-action]'))
    const stdin = el('stdin') as HTMLTextAreaElement
    let controller: AbortController | undefined
    let cm: ReturnType<typeof import('../lib/editor').editor> | undefined
    const lessons = document.querySelectorAll<HTMLElement>('[data-lesson]')
    for (const lesson of lessons) examples[lesson.dataset.lesson!] = lesson.dataset.source! + '\n'
    const wanted = new URLSearchParams(location.search).get('example') ?? 'hello'
    let key = Object.hasOwn(examples, wanted) ? wanted : 'hello'
    const drafts = new Map<string, string>()
    const inputs = new Map<string, string>()
    // What the examples of the function reference read.
    const given: Record<string, string> = {}
    const storageKey = () => 'duoryn:draft:' + key
    let source = ''
    let originalInput = ''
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
    function showPosition(line: number, column: number, selected: number) {
      el('position').textContent =
        `Line ${line}, column ${column}` + (selected ? ` (${selected} selected)` : '')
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
      const learning = key.startsWith('learn-')
      for (const { button, picker } of groups) {
        const active = picker.id === (learning ? 'lesson' : 'program')
        button.setAttribute('aria-pressed', String(active))
        picker.hidden = !active
        if (active) picker.value = key
      }
      // An example of the function reference is called TOPIC.FUNCTION.
      const [topic, name] = key.split('.')
      guide.href = learning
        ? '/docs/learn#' + key.slice('learn-'.length)
        : name
          ? `${topicPath(topic!)}#${name}`
          : '/docs/learn'
      guide.textContent = learning ? 'View lesson' : name ? 'About ' + name : 'Learn Duoryn'
      if (cm) cm.set(source)
      else plain.value = source
      if (reset) save(source)
      el('saved').textContent = !reset && saved !== undefined ? 'Draft restored' : 'Local session'
      stdin.value = key === 'input' ? 'Ada' : (given[key] ?? '')
      for (const lesson of lessons) {
        lesson.hidden = lesson.dataset.lesson !== key
        if (!lesson.hidden) stdin.value = lesson.dataset.input ?? ''
      }
      originalInput = stdin.value
      if (reset) inputs.delete(key)
      else stdin.value = inputs.get(key) ?? originalInput
      clear()
      el('status').textContent = 'Press Run to see your output here.'
    }
    function busy(value: boolean) {
      stdin.readOnly = value
      for (const { button, picker } of groups) {
        button.disabled = value
        picker.disabled = value
      }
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
        const place = result.stderr.match(/main\.duo:(\d+):(?:(\d+)\b)?/)
        if (place && cm) {
          const line = Number(place[1])
          const column = place[2] ? Number(place[2]) : undefined
          cm.mark(line, column)
          el('jump').textContent = `Go to line ${line}` + (column ? `, column ${column}` : '')
          el('jump').onclick = () => {
            el('editor').scrollIntoView({ block: 'center' })
            cm?.goto(line, column)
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
    async function loadFunction(topic: string) {
      busy(true)
      el('status').textContent = 'Loading the example…'
      try {
        const response = await fetch(`/generated/functions-${topic}.json`, { signal })
        const all = (await response.json()) as Record<string, { code: string; input: string; title: string }>
        const found = all[wanted]
        if (!found) throw Error('No such example')
        examples[wanted] = found.code
        given[wanted] = found.input
        const option = document.createElement('option')
        option.value = wanted
        option.textContent = 'Function ' + found.title
        el('program').append(option)
        key = wanted
        load()
      } catch {
        if (!signal.aborted) el('status').textContent = 'This example could not be loaded.'
      } finally {
        if (!signal.aborted) busy(false)
      }
    }
    load()
    const topic = /^([a-z0-9-]+)\.[\w.-]+$/.exec(wanted)?.[1]
    if (topic) void loadFunction(topic)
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
        if (!signal.aborted) cm = editor(el('editor'), source, save, () => void run(), showPosition)
      })
      .catch(() => {
        el('saved').textContent = 'Plain text editor'
      })
    for (const { button, picker } of groups) {
      // Each picker keeps its selection while the other collection is open.
      const choose = () => {
        const next = picker.value || picker.getAttribute('value')
        if (controller || !next || next === key || !Object.hasOwn(examples, next)) return
        inputs.set(key, stdin.value)
        key = next
        history.replaceState(history.state, '', '?example=' + key)
        load()
      }
      button.addEventListener('click', choose, { signal })
      picker.addEventListener('pm-change', choose, { signal })
    }
    for (const btn of actionButtons)
      btn.addEventListener('click', () => void run(btn.dataset.action as Mode), { signal })
    const click = (id: string, fn: () => void) => el(id).addEventListener('click', fn, { signal })
    click('stop', () => controller?.abort())
    click('reset', async () => {
      if (source === examples[key] && stdin.value === originalInput) return load(true)
      try {
        await import('@prismora/elements/dialog')
      } catch {
        if (!signal.aborted) el('saved').textContent = 'Could not open Reset. Your edits are safe.'
        return
      }
      if (!signal.aborted && !controller) resetDialog.show()
    })
    resetDialog.addEventListener('pm-open', () => el('keep-edits').focus(), { signal })
    click('keep-edits', () => void resetDialog.hide())
    click('discard-edits', () => {
      load(true)
      void resetDialog.hide()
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
