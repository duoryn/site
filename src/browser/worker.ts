import { execute, type Request } from '../generated/execute'

// Replaced by Bun at build time from the pinned release archive.
declare const COMPILER_WASM: string

self.onmessage = async (event: MessageEvent<Request>) => {
  try {
    const response = await fetch(COMPILER_WASM, { credentials: 'omit', mode: 'same-origin' })
    if (!response.ok) throw Error('Could not load Duoryn. Check your connection and try again.')
    const bytes = await response.arrayBuffer()
    self.postMessage({ loaded: true })
    // WebKit sometimes never finishes the asynchronous form. Nothing else waits in this worker.
    const compiler = new WebAssembly.Module(bytes)
    self.postMessage({ ready: true })
    // The compiler carries the standard library.
    self.postMessage(execute(compiler, {}, event.data))
  } catch (error) {
    self.postMessage({ error: error instanceof Error ? error.message : 'Unable to run this program.' })
  }
}
