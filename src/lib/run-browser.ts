import type { Request } from '../generated/execute'
import type { Result } from '../../server/runner'

// One worker per operation. Termination also stops synchronously looping Wasm.
export function runBrowser(
  path: string,
  request: Request,
  signal: AbortSignal,
  onReady: () => void,
): Promise<Result> {
  return new Promise((resolve, reject) => {
    if (!window.Worker || !window.WebAssembly)
      throw Error('Browser execution needs WebAssembly and web workers. Download main.duo to run it locally.')
    if (request.source.length > 32768) throw Error('Source exceeds 32 KiB.')
    if (request.input.length > 8192) throw Error('Input exceeds 8 KiB.')
    let worker: Worker
    let timer = 0
    const finish = (error?: string, result?: Result) => {
      clearTimeout(timer)
      worker.terminate()
      signal.removeEventListener('abort', stop)
      if (result) resolve(result)
      else reject(Error(error || 'Browser execution failed.'))
    }
    const stop = () => finish('Stopped.')
    signal.addEventListener('abort', stop, { once: true })
    const start = () => {
      worker = new Worker(path)
      worker.onmessage = ({ data }) => {
        if (data.loaded) {
          // Compiling takes far less than a second. A worker that got stuck there is replaced.
          timer = window.setTimeout(() => {
            worker.terminate()
            start()
          }, 6000)
        } else if (data.ready) {
          clearTimeout(timer)
          onReady()
        } else if (data.error) finish(data.error)
        else finish(undefined, data)
      }
      worker.onerror = () =>
        finish('Could not start Duoryn in this browser. Reload the page or download main.duo.')
      worker.postMessage(request)
    }
    start()
  })
}
