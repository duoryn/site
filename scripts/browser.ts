import { writeFileSync } from 'node:fs'
import { translate } from '../src/browser/translate'
import { hash } from './release'

function asset(name: string, extension: string, bytes: Uint8Array) {
  const path = '/generated/' + name + '-' + hash(bytes).slice(0, 16) + extension
  writeFileSync('public' + path, bytes)
  return path
}

// Runs on the Pages build host without executing the native compiler. The
// worker and its compiler are fetched on demand only by the playground.
export async function buildBrowser(files: Map<string, Uint8Array>) {
  const wasm = translate(files.get('duoryn')!)
  await WebAssembly.compile(wasm)
  const library = Object.fromEntries(
    ['math', 'http'].map((name) => {
      const path = 'std/' + name + '.duo'
      const bytes = files.get(path)
      if (!bytes) throw Error('Missing ' + path)
      return ['/' + path, new TextDecoder().decode(bytes)]
    }),
  )
  const result = await Bun.build({
    entrypoints: ['src/browser/worker.ts'],
    target: 'browser',
    format: 'iife',
    minify: true,
    define: {
      COMPILER_WASM: JSON.stringify(asset('duoryn', '.wasm', wasm)),
      STANDARD_LIBRARY: JSON.stringify(library),
    },
  })
  if (!result.success || result.outputs.length !== 1)
    throw Error(result.logs.join('\n') || 'Worker build failed')
  return asset('playground', '.js', new Uint8Array(await result.outputs[0]!.arrayBuffer()))
}
