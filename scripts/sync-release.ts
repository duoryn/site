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
  // Hold the checksum and input constant. Only the final read changes.
  const reads = [
    ['Length', 'packet.len', 0],
    ['First', 'packet[0]', 1],
    ['Both ends', 'packet[0] + packet[packet.len - 1]', 2],
    ['Variable', 'packet[i]', 67108864],
  ] as const
  const readCases = reads.map(([label, expression, expected]) => {
    const source = `fn checksum(data: Bytes) -> Int noalloc uses none {
    var sum = 0
    for b in data { sum += b }
    return sum
}

fn later(packet: Bytes, i: Int) {
    assert(checksum(packet) == 4362076160)
    print(memoryLive())
    print(${expression})
}

fn main() {
    later(bytes(64 * 1024 * 1024, 65), 42)
}
`
    writeFileSync(temp + '/read.duo', source)
    const run = cli('simulate', 'read.duo', '--json')
    const liveBytes = Number(run.out.split('\n')[0])
    const stats = JSON.parse(run.err)
    if (
      liveBytes !== expected ||
      stats.released_by_projection_bytes !== 67108864 - expected ||
      stats.live_bytes !== 0
    )
      throw Error('Unexpected retained bytes for ' + expression)
    return { label, expression, liveBytes, source, output: run.out }
  })
  const results = JSON.parse(readFileSync(bench + '/results.json', 'utf8'))
  const bufferSource = readFileSync(resolve(bench, 'buffer/main.duo'))
  writeFileSync(temp + '/buffer.duo', bufferSource)
  const run = cli('simulate', 'buffer.duo', '--json', '--', String(results.buffer.input))
  const explanation = JSON.parse(cli('explain', 'buffer.duo', '--memory', '--json').out)
  const bufferBenchmark = {
    input: results.buffer.input,
    output: Number(run.out.trim()),
    stats: JSON.parse(run.err),
    completion: explanation.functions[0].completion_events,
  }
  const completionLine = (name: string) =>
    bufferBenchmark.completion.find((e: { binding: string }) => e.binding === name)?.line
  const evolution = JSON.parse(readFileSync(bench + '/evolution.json', 'utf8'))
  const unpinned = JSON.parse(readFileSync(bench + '/evolution-unpinned.json', 'utf8'))
  if (
    bufferBenchmark.input !== 67108864 ||
    bufferBenchmark.output !== results.buffer.output ||
    bufferBenchmark.stats.copied_bytes !== 16 ||
    bufferBenchmark.stats.live_bytes !== 0 ||
    !(completionLine('data') < completionLine('prefix')) ||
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
  writeFileSync(
    'release/examples.json',
    JSON.stringify({ version, output, proof, stats, bufferBenchmark, readCases }, null, 2) + '\n',
  )
  console.log('Checked', version, output)
} finally {
  rmSync(temp, { recursive: true, force: true })
}
