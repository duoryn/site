import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync, rmSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { archive, stem, version, digest, hash, compilerHash, fetchAsset, webArchive } from './release'

const temp = mkdtempSync(join(tmpdir(), 'duoryn-install-'))
try {
  const sums = readFileSync('release/SHA256SUMS', 'utf8')
  const live = await fetchAsset('SHA256SUMS')
  assert.equal(new TextDecoder().decode(live), sums)
  for (const filename of [archive, webArchive]) {
    const bytes = await fetchAsset(filename)
    assert(sums.split('\n').includes(hash(bytes) + '  ' + filename))
    if (filename === archive) {
      assert.equal(hash(bytes), digest)
      writeFileSync(join(temp, filename), bytes)
    }
  }
  const checksum = await fetchAsset(archive + '.sha256')
  assert.equal(new TextDecoder().decode(checksum).trim(), digest + '  ' + archive)
  writeFileSync(join(temp, archive + '.sha256'), checksum)
  function cmd(cwd: string, ...args: string[]) {
    const proc = Bun.spawnSync(args, { cwd, env: { PATH: '/nonexistent' }, timeout: 60000 })
    assert.equal(proc.exitCode, 0, args.join(' ') + '\n' + proc.stderr.toString())
    return proc.stdout.toString()
  }
  cmd(temp, '/usr/bin/sha256sum', '-c', archive + '.sha256')
  // GNU tar launches gzip through PATH. Compiler and application run without a system PATH.
  const unpack = Bun.spawnSync(['/usr/bin/tar', '-xzf', archive], { cwd: temp, env: { PATH: '/usr/bin' } })
  assert.equal(unpack.exitCode, 0, unpack.stderr.toString())
  const folder = join(temp, stem)
  const duo = (...args: string[]) => cmd(folder, './duoryn', ...args)
  assert.equal(hash(readFileSync(join(folder, 'duoryn'))), compilerHash)
  assert(duo('--version').includes(version))
  assert.equal(duo('run', 'examples/hello.duo'), 'Hello, humanity!\n')
  duo('new', 'demo')
  const output = duo('run', 'demo')
  duo('test', 'demo')
  duo('build', 'demo', '-o', 'demo-app')
  assert.equal(cmd(folder, './demo-app'), output)
  duo('explain', 'examples/future.duo', '--memory')
  assert(duo('simulate', 'examples/future.duo', '--json').includes('Both buffers released.'))
  assert(duo('verify', '--production').includes('100000 randomized memory and collection cases passed'))
  duo('install', 'local', 'stable')
  duo('install', 'local', 'candidate')
  duo('rollback', 'local', 'stable')
  assert.equal(cmd(folder, './local/current/duoryn', 'run', 'examples/ai.duo'), duo('run', 'examples/ai.duo'))
  for (let i = 1; i <= 3; i++) {
    const report = duo('verify')
    assert(
      report.includes('Compiler reproduced byte for byte') && report.includes('Duoryn verification passed'),
    )
    console.log('Verified the downloaded compiler and runtime, build', i)
  }
  console.log('Quickstart commands and archive verified from an empty directory.')
} finally {
  rmSync(temp, { recursive: true, force: true })
}
