import { existsSync, readFileSync } from 'node:fs'
import { runRequest } from './runner'
import { hash, compilerHash } from '../scripts/release'
import { outputDir } from '../scripts/target'

function readHeaders(root: string) {
  return Object.fromEntries(
    readFileSync(root + '_headers', 'utf8')
      .split('\n/*\n')
      .at(-1)!
      .split(/\n(?=\S)/)[0]!
      .trim()
      .split('\n')
      .map((entry) => {
        const i = entry.indexOf(':')
        return [entry.slice(0, i).trim(), entry.slice(i + 1).trim()]
      }),
  )
}
const types: Record<string, string> = {
  duo: 'text/plain; charset=utf-8',
  sha256: 'text/plain; charset=utf-8',
  md: 'text/markdown; charset=utf-8',
  gz: 'application/gzip',
  wasm: 'application/wasm',
  woff2: 'font/woff2',
}
export function preview(port = 4080, local = false) {
  const root = outputDir(local) + '/static/'
  const security = readHeaders(root)
  const files = new Set(Array.from(new Bun.Glob('**/*').scanSync({ cwd: root, onlyFiles: true })))
  if (!files.has('index.html')) throw Error('Run bun run build before preview')
  const gzip = new Map<string, Uint8Array<ArrayBuffer>>()
  for (const file of files) {
    if (/\.(html|svg|js|wasm|css|txt|md|xml|json|duo)$/.test(file)) {
      gzip.set(file, Bun.gzipSync(readFileSync(root + file)))
    }
  }
  const ready =
    local && existsSync('.runtime/duoryn') && hash(readFileSync('.runtime/duoryn')) === compilerHash
  return Bun.serve({
    hostname: '127.0.0.1',
    port,
    maxRequestBodySize: 100000,
    async fetch(req) {
      const path = new URL(req.url).pathname
      if (local && path === '/api/run') {
        if (!ready)
          return Response.json(
            { error: 'Restore the verified release with bun run content.' },
            { status: 503 },
          )
        return runRequest(req)
      }
      if (req.method !== 'GET' && req.method !== 'HEAD') return new Response(null, { status: 405 })
      const key = path.slice(1).replace(/\/$/, '')
      const file = (key ? [key, key + '/index.html', key + '.html'] : ['index.html']).find(
        (name) => files.has(name) && name !== '_headers',
      )
      const body = Bun.file(root + (file ?? '404.html'))
      const headers = new Headers(security)
      headers.set(
        'Content-Type',
        types[file?.split('.').at(-1) ?? ''] ?? body.type ?? 'application/octet-stream',
      )
      headers.set('X-Content-Type-Options', 'nosniff')
      headers.set(
        'Cache-Control',
        path.startsWith('/_fyrqo/') ? 'public, max-age=31536000, immutable' : 'no-cache',
      )
      if (file?.startsWith('downloads/')) headers.set('Content-Disposition', 'attachment')
      const zipped = gzip.get(file ?? '404.html')
      const compress =
        zipped &&
        req.headers
          .get('accept-encoding')
          ?.split(',')
          .some((c) => c.trim() === 'gzip')
      if (zipped) headers.set('Vary', 'Accept-Encoding')
      if (compress) headers.set('Content-Encoding', 'gzip')
      return new Response(req.method === 'HEAD' ? null : compress ? zipped : body, {
        status: file ? 200 : 404,
        headers,
      })
    },
  })
}
if (import.meta.main) {
  const server = preview(Number(process.env.PORT ?? 4080), true)
  console.log('Duoryn website and local playground at ' + server.url)
}
