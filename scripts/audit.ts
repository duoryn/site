import { preview } from '../server/preview'
const server = preview(0)
try {
  const node = 'scripts/audit/node_modules/.bin/node'
  if (!(await Bun.file(node).exists()))
    throw Error('Install the optional audit tools with bun install --cwd scripts/audit --frozen-lockfile')
  const proc = Bun.spawn([node, 'scripts/audit/audit.mjs', server.url.href], {
    stdout: 'inherit',
    stderr: 'inherit',
  })
  process.exitCode = await proc.exited
} finally {
  server.stop(true)
}
