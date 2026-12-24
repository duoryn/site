import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { resolve } from 'node:path'
import { measured, samples, unpack, version } from './release'

// Runs the examples with the released compiler and records what the site prints.
const bench = resolve(process.argv[2] ?? '../duoryn-benchmarks/results.json')
const files = await unpack()
const temp = mkdtempSync(tmpdir() + '/duoryn-samples-')
const compiler = temp + '/duoryn'
try {
  for (const [path, contents] of files) {
    if (!/^(duoryn$|examples\/)/.test(path)) continue
    mkdirSync(resolve(temp, path, '..'), { recursive: true })
    writeFileSync(resolve(temp, path), contents, { mode: path === 'duoryn' ? 0o755 : 0o644 })
  }
  function cli(...args: string[]) {
    const result = Bun.spawnSync([compiler, ...args], { cwd: temp, env: {} })
    if (result.exitCode) throw Error(result.stderr.toString())
    return { out: result.stdout.toString(), err: result.stderr.toString() }
  }
  const output = Object.fromEntries(samples.map((name) => [name, cli('run', `examples/${name}.duo`).out]))
  const proof = JSON.parse(cli('explain', 'examples/future.duo', '--memory', '--json').out)
  const stats = JSON.parse(cli('simulate', 'examples/future.duo', '--json').err)

  // Hold the checksum and input constant. Only the final read changes.
  const checksum = `fn checksum(data: Bytes) -> Int noalloc uses none {
    var sum = 0
    for b in data { sum += b }
    return sum
}
`
  const reads = [
    ['Length', 'packet.len', 0],
    ['First', 'packet[0]', 1],
    ['Both ends', 'packet[0] + packet[packet.len - 1]', 2],
    ['Variable', 'packet[i]', 67108864],
  ] as const
  const readCases = reads.map(([label, expression, expected]) => {
    const source = `${checksum}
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

  // The same packet as the operating system sees it. The program waits at each point.
  const phaseSource = `${checksum}
fn main() uses input, console {
    let packet = bytes(64 * 1024 * 1024, 65)
    print(memoryLive())
    let _ = readLine()
    assert(checksum(packet) == 4362076160)
    print(memoryLive())
    let _ = readLine()
    let next = bytes(64 * 1024 * 1024, 66)
    print(memoryLive())
    let _ = readLine()
    assert(packet[0] == 65 && packet[packet.len - 1] == 65)
    assert(checksum(next) == 4429185024)
    print(memoryLive())
    let _ = readLine()
}
`
  writeFileSync(temp + '/phases.duo', phaseSource)
  cli('build', 'phases.duo', '-o', 'phases')
  const child = Bun.spawn([temp + '/phases'], { cwd: temp, env: {}, stdin: 'pipe', stdout: 'pipe' })
  const phases = []
  const reader = child.stdout.getReader()
  for (const label of [
    'The packet is filled',
    'After the scan',
    'A second packet arrives',
    'After its scan',
  ]) {
    const { value } = await reader.read()
    const liveBytes = Number(new TextDecoder().decode(value))
    const status = readFileSync(`/proc/${child.pid}/status`, 'utf8')
    phases.push({ label, liveBytes, rssKib: Number(/VmRSS:\s+(\d+) kB/.exec(status)![1]) })
    child.stdin.write('\n')
    child.stdin.flush()
  }
  child.stdin.end()
  if (await child.exited) throw Error('The program with the phases failed')
  if (phases.map((p) => p.liveBytes).join() !== '67108864,2,67108866,0')
    throw Error('Unexpected phases ' + JSON.stringify(phases))

  // The service of the examples answers a good and a wrong order.
  const port = await new Promise<number>((done) => {
    const probe = createServer().listen(0, '127.0.0.1', () => {
      const { port } = probe.address() as { port: number }
      probe.close(() => done(port))
    })
  })
  const serviceSource = readFileSync(temp + '/examples/service.duo', 'utf8')
  writeFileSync(temp + '/service.duo', serviceSource.replace('listen(8080)', `listen(${port})`))
  cli('build', 'service.duo', '-o', 'service')
  const server = Bun.spawn([temp + '/service'], { cwd: temp, env: {}, stdout: 'ignore', stderr: 'ignore' })
  const service = []
  for (const body of [
    '{"items": [{"name": "tea", "cents": 250, "count": 2}]}',
    '{"items": [{"name": "tea", "cents": "2.50"}]}',
  ]) {
    let response: Response | undefined
    for (let i = 0; !response && i < 50; i++) {
      response = await fetch(`http://127.0.0.1:${port}/`, { method: 'POST', body }).catch(() => undefined)
      if (!response) await Bun.sleep(50)
    }
    if (!response) throw Error('The service does not answer')
    service.push({ body, status: response.status, answer: await response.text() })
  }
  server.kill('SIGTERM')
  await server.exited
  if (service.map((s) => s.status).join() !== '200,400') throw Error('Unexpected ' + JSON.stringify(service))

  const languages = JSON.parse(readFileSync(bench, 'utf8'))
  if (
    languages.machine.duoryn_sha256 !== measured.compiler ||
    !languages.machine.versions.Duoryn.startsWith('duoryn ' + measured.version) ||
    !proof.functions.some((f: { memory: { action: string; retained_bytes: number }[] }) =>
      f.memory.some((m) => m.action === 'automatic' && m.retained_bytes === 2),
    ) ||
    stats.released_by_projection_bytes !== 67108862
  )
    throw Error('Example, release and measurement mismatch')
  copyFileSync(bench, 'release/languages.json')
  writeFileSync(
    'release/examples.json',
    JSON.stringify({ version, output, proof, stats, readCases, phases, phaseSource, service }, null, 2) +
      '\n',
  )
  console.log('Checked', version, output, phases, service)
} finally {
  rmSync(temp, { recursive: true, force: true })
}
