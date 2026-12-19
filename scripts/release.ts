import { createHash } from 'node:crypto'
import { chmodSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

export const version = '0.4.0'
export const target = 'linux-x86_64'
export const stem = `duoryn-${version}-${target}`
export const archive = stem + '.tar.gz'
export const digest = '7660babb9ccc8d8bc04e9364cbd8ef6005187cf2de8200472166a51ccbae102c'
export const compilerHash = 'eb75e477e50451d7d45901392aada39d9d15740baf49abb4171c4a033cb6280b'
export const hash = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex')
export const samples = ['future', 'hello', 'shop', 'ai', 'blocks', 'retention', 'results'] as const
export const guides = ['overview', 'language', 'memory', 'architecture'] as const

export async function unpack(folder = 'release') {
  const bytes = readFileSync(join(folder, archive))
  if (hash(bytes) !== digest) throw new Error('Unexpected Duoryn archive digest')
  const entries = await new Bun.Archive(bytes).files()
  const files = new Map<string, Uint8Array>()
  for (const [path, file] of entries) {
    if (!path.startsWith(stem + '/')) continue
    const name = path.slice(stem.length + 1)
    if (!/^(duoryn|(docs|examples|src|std)\/[\w-]+\.(duo|md))$/.test(name)) continue
    files.set(name, await file.bytes())
  }
  if (!files.has('duoryn') || hash(files.get('duoryn')!) !== compilerHash)
    throw new Error('Unexpected compiler')
  return files
}

// Only the pinned executable and library are visible to the web runner.
export function prepareRuntime(files: Map<string, Uint8Array>) {
  mkdirSync('.runtime/std', { recursive: true })
  for (const [name, bytes] of files) {
    if (name !== 'duoryn' && !name.startsWith('std/')) continue
    writeFileSync('.runtime/' + name, bytes)
    chmodSync('.runtime/' + name, name === 'duoryn' ? 0o755 : 0o644)
  }
}
