import { createHash } from 'node:crypto'
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { repository } from '../src/lib/site'

export const version = '0.21.0'
export const target = 'linux-x86_64'
export const stem = `duoryn-${version}-${target}`
export const archive = stem + '.tar.gz'
const webStem = `duoryn-${version}-playground`
export const webArchive = webStem + '.tar.gz'
export const compilerHash = 'a486cf5cd8e231f995e0b9aed12e04454c1c2a11abfa24e55c0a7cc4563d90c4'
export const compilerBytes = 4_312_177
// The compiler behind release/languages.json. Later versions are faster in two of the
// programs and equal in the others. The measurements are still those of 0.5.0, and `measuredWith` says so beside them.
export const measured = {
  version: '0.5.0',
  compiler: 'be1d3ca4708d0c9ecd7c714cee5cc568d32f68af896adc939302f1ed1c3f7622',
} as const
export const hash = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex')
// Console programs of the release that the site shows and the playground runs.
export const samples = [
  'hello',
  'orders',
  'report',
  'shop',
  'results',
  'future',
  'blocks',
  'retention',
  'ai',
] as const
const releases = repository + '/releases'
export const releasePage = releases + '/tag/v' + version
export const sourceUrl = (path: string) =>
  repository + (/\.\w+$/.test(path) ? '/blob/v' : '/tree/v') + version + '/' + path
export const assetUrl = (file: string) => releases + '/download/v' + version + '/' + file

// Pin all public downloads together. Verify before unpacking the compiler or
// using the release's WebAssembly engine and TypeScript in the worker build.
const pins = new Map<string, string>()
for (const line of readFileSync('release/SHA256SUMS', 'utf8').trim().split(/\r?\n/)) {
  const [, checksum, name] = /^([a-f0-9]{64})  ([a-zA-Z0-9._-]+)$/.exec(line) ?? []
  if (!checksum || !/^[-.]/.test(name?.replace('duoryn-' + version, '') ?? '') || pins.has(name!))
    throw Error('Invalid release manifest')
  pins.set(name!, checksum)
}
function pin(file: string) {
  const checksum = pins.get(file)
  if (!checksum) throw Error('Missing release pin for ' + file)
  return checksum
}
export const digest = pin(archive)
export const packages = [
  ['linux-x86_64', 'Linux x86-64', 'Native'],
  ['linux-arm64', 'Linux ARM64', 'Native'],
  ['macos-arm64', 'macOS Apple silicon', 'Portable'],
  ['macos-x86_64', 'macOS Intel', 'Portable'],
  ['windows-x86_64', 'Windows x64', 'Portable'],
  ['windows-arm64', 'Windows ARM64', 'Portable'],
] as const
export const downloads = packages.map(([platform, name, edition]) => {
  const format = platform.startsWith('windows') ? '.zip' : '.tar.gz'
  const filename = 'duoryn-' + version + '-' + platform + format
  return { platform, name, edition, format, url: assetUrl(filename), sha256: pin(filename) }
})
export const moduleDownload = {
  url: assetUrl('duoryn-' + version + '-portable.mjs'),
  sha256: pin('duoryn-' + version + '-portable.mjs'),
}

export const editorDownload = {
  url: assetUrl('duoryn-' + version + '.vsix'),
  sha256: pin('duoryn-' + version + '.vsix'),
}

export async function fetchAsset(name: string) {
  const response = await fetch(assetUrl(name), { signal: AbortSignal.timeout(60000) })
  if (!response.ok) throw Error('GitHub Releases returned ' + response.status + ' for ' + name)
  return response.bytes()
}

export async function releaseBytes(file: string) {
  const expected = pin(file)
  const cache = join('.runtime/releases', expected)
  const override = process.env.DUORYN_RELEASE_DIR
  const local = override ? join(override, file) : cache
  const cached = override || existsSync(local)
  const bytes = cached ? readFileSync(local) : await fetchAsset(file)
  if (hash(bytes) !== expected) throw Error('Incorrect GitHub release digest for ' + file)
  if (!cached) {
    mkdirSync('.runtime/releases', { recursive: true })
    writeFileSync(cache, bytes)
  }
  return bytes
}

export const hostFiles = [
  'execute.ts',
  'host.ts',
  'layout.ts',
  'translate.ts',
  'seals.ts',
  'files.ts',
  'disk.ts',
  'shared.ts',
]
export async function unpack(kind: 'native' | 'web' = 'native') {
  const web = kind === 'web'
  const bytes = await releaseBytes(web ? webArchive : archive)
  const prefix = (web ? webStem : stem) + '/'
  const entries = await new Bun.Archive(bytes).files()
  const files = new Map<string, Uint8Array>()
  for (const [path, file] of entries) {
    if (!path.startsWith(prefix)) continue
    const name = path.slice(prefix.length)
    if (
      !/^(duoryn|(execute|host|layout|translate|seals|files|disk|shared)\.ts|compiler\.(wasm|size|sha256)|(docs|examples|src|src\/core|std)\/[\w-]+\.(duo|md))$/.test(
        name,
      )
    )
      continue
    files.set(name, await file.bytes())
  }
  if (web) {
    if (
      new TextDecoder().decode(files.get('compiler.sha256')).trim() !== compilerHash ||
      ![...hostFiles, 'compiler.wasm', 'compiler.size'].every((name) => files.has(name))
    )
      throw Error('Unexpected playground package')
  } else if (!files.has('duoryn') || hash(files.get('duoryn')!) !== compilerHash)
    throw Error('Unexpected compiler')
  return files
}

export function prepareRuntime(files: Map<string, Uint8Array>) {
  mkdirSync('.runtime/std', { recursive: true })
  for (const [name, bytes] of files) {
    if (name !== 'duoryn' && !name.startsWith('std/')) continue
    writeFileSync('.runtime/' + name, bytes)
    chmodSync('.runtime/' + name, name === 'duoryn' ? 0o755 : 0o644)
  }
}
