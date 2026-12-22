import { execute, type Request } from '../generated/host'

// Replaced by Bun at build time from the pinned release archive.
declare const COMPILER_WASM: string
declare const STANDARD_LIBRARY: Record<string, string>

self.onmessage = async (event: MessageEvent<Request>) => {
  try {
    const response = await fetch(COMPILER_WASM, { credentials: 'omit', mode: 'same-origin' })
    if (!response.ok) throw Error('Could not load Duoryn. Check your connection and try again.')
    const compiler = await WebAssembly.compile(await response.arrayBuffer())
    self.postMessage({ ready: true })
    self.postMessage(execute(compiler, STANDARD_LIBRARY, event.data))
  } catch (error) {
    self.postMessage({ error: error instanceof Error ? error.message : 'Unable to run this program.' })
  }
}
