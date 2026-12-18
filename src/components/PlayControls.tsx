import type { PmSelect } from '@prismora/elements/select'
import { onMount } from 'fyrqo'
import sources from '../generated/source.json'
import release from '../generated/release.json'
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
    const stdin = document.querySelector<HTMLTextAreaElement>('#stdin')
    let controller: AbortController | undefined
    let cm: ReturnType<typeof import('../lib/editor').editor> | undefined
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
      if (release.staticOnly || !stdin) return
      stdin.value = key === 'input' ? 'Ada' : ''
      clear()
      el('status').textContent = 'Run the program to see its output here.'
    }
    function busy(value: boolean) {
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
      if (release.staticOnly) {
        el('download-source').click()
        return
      }
      if (controller || !stdin) return
      const operation = new AbortController()
      controller = operation
      clear()
      busy(true)
      el('command').textContent = `$ duoryn ${mode} main.duo${mode === 'explain' ? ' --memory' : ''}`
      const status = el('status')
      status.textContent = mode === 'run' ? 'Compiling and running…' : 'Checking…'
      const timer = window.setTimeout(() => operation.abort('timeout'), 11000)
      try {
        const response = await fetch('/api/run', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ source, mode, input: stdin.value }),
          signal: operation.signal,
        })
        if (!response.headers.get('content-type')?.includes('application/json'))
          throw Error('Runner unavailable. Start the local website with bun run preview.')
        const result = (await response.json()) as Result & { error?: string }
        if (!response.ok) throw Error(result.error || 'Could not run this program.')
        el('stdout').textContent = result.stdout
        el('stderr').textContent = result.stderr
        const line = result.stderr.match(/main\.duo:(\d+):/)
        if (line && cm) {
          el('jump').textContent = 'Go to line ' + line[1]
          el('jump').onclick = () => cm?.goto(Number(line[1]))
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
            : 'Local runner unavailable.'
      } finally {
        clearTimeout(timer)
        busy(false)
        controller = undefined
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
    if (!release.staticOnly) click('stop', () => controller?.abort())
    click('reset', () => {
      if (source === examples[key] || confirm('Restore the example and discard your edits?')) load(true)
    })
    if (!release.staticOnly) click('clear-output', clear)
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
    if (!release.staticOnly)
      click(
        'copy-output',
        () => void copy((el('stdout').textContent ?? '') + (el('stderr').textContent ?? '')),
      )
    return () => {
      events.abort()
      controller?.abort()
      cm?.destroy()
    }
  })
  return null
}
