import { mkdirSync, mkdtempSync, rmSync, readFileSync, writeFileSync, copyFileSync } from 'node:fs'
import { benchmarkLanguages } from '../src/lib/site'
import { resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { archive, digest, compilerHash, unpack, samples, version } from './release'

const lang = resolve(process.argv[2] ?? '../duoryn')
const bench = resolve(process.argv[3] ?? '../duoryn-benchmarks/benchmarks')
const dist = resolve(lang, 'dist')
const checksum = readFileSync(resolve(dist, archive + '.sha256'), 'utf8').trim()
if (checksum !== `${digest}  ${archive}`) throw Error('Check the release pin and checksum first')
const files = await unpack(dist)
const temp = mkdtempSync(tmpdir() + '/duoryn-samples-')
try {
  for (const [path, contents] of files) {
    if (!/^(duoryn|std\/|examples\/)/.test(path)) continue
    mkdirSync(resolve(temp, path, '..'), { recursive: true })
    writeFileSync(resolve(temp, path), contents, { mode: path === 'duoryn' ? 0o755 : 0o644 })
  }
  function cli(...args: string[]) {
    const result = Bun.spawnSync([temp + '/duoryn', ...args], { cwd: temp, env: {} })
    if (result.exitCode) throw Error(result.stderr.toString())
    return { out: result.stdout.toString(), err: result.stderr.toString() }
  }
  const output = Object.fromEntries(samples.map((name) => [name, cli('run', `examples/${name}.duo`).out]))
  const proof = JSON.parse(cli('explain', 'examples/future.duo', '--memory', '--json').out)
  const stats = JSON.parse(cli('simulate', 'examples/future.duo', '--json').err)
  const results = JSON.parse(readFileSync(bench + '/results.json', 'utf8'))
  const evolution = JSON.parse(readFileSync(bench + '/evolution.json', 'utf8'))
  const unpinned = JSON.parse(readFileSync(bench + '/evolution-unpinned.json', 'utf8'))
  if (
    [results, evolution, unpinned].some((record) => record.compiler_sha256 !== compilerHash) ||
    [results.versions, results.flags, results.arithmetic.languages, results.buffer.languages].some(
      (group) =>
        Object.keys(group).length !== benchmarkLanguages.length ||
        benchmarkLanguages.some((language) => !Object.hasOwn(group, language)),
    ) ||
    !results.versions['Duoryn 0.4'].startsWith('duoryn ' + version) ||
    !proof.functions.some((f: any) =>
      f.memory.some((m: any) => m.action === 'automatic' && m.retained_bytes === 2),
    ) ||
    evolution.measurements['0.4'].after_scan.live_bytes !== 2 ||
    stats.released_by_projection_bytes !== 67108862
  )
    throw Error('Example, release and measurement mismatch')
  mkdirSync('release', { recursive: true })
  for (const suffix of ['', '.sha256'])
    copyFileSync(dist + '/' + archive + suffix, 'release/' + archive + suffix)
  for (const name of ['results.json', 'evolution.json', 'evolution-unpinned.json'])
    copyFileSync(bench + '/' + name, 'release/' + name)
  writeFileSync('release/examples.json', JSON.stringify({ version, output, proof, stats }, null, 2) + '\n')
  console.log('Checked', version, output)
} finally {
  rmSync(temp, { recursive: true, force: true })
}
