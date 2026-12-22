import { mkdtempSync, rmSync, writeFileSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { lessons } from '../src/lib/lessons'
import { compile, execute as executeBrowser } from '../src/generated/host'
import { translate } from '../src/generated/translate'
import { describe, expect, test } from 'bun:test'
import { execute, limits, runRequest, type Mode } from '../server/runner'
import { highlight } from '../src/lib/code'
import {
  unpack,
  version,
  prepareRuntime,
  samples,
  hash,
  digest,
  archive,
  releaseBytes,
} from '../scripts/release'
import records from '../release/examples.json'
import { benchmarkLanguages } from '../src/lib/site'
import bench from '../release/results.json'

const files = await unpack()
prepareRuntime(files)
const run = (source: string, input = '', mode: Mode = 'run', signal = new AbortController().signal) =>
  execute(source, input, mode, signal)
const decode = (name: string) => new TextDecoder().decode(files.get('examples/' + name + '.duo'))
describe('release', () => {
  test('pins the archive and verifies its live payload assertion', async () => {
    expect(hash(await releaseBytes(archive))).toBe(digest)
    const web = await unpack('web')
    expect(hash(web.get('compiler.wasm')!)).toBe(hash(translate(files.get('duoryn')!)))
    expect(records.version).toBe(version)
    const proof = records.proof.functions
      .flatMap((f) => f.memory)
      .find((m) => m.action === 'automatic' && m.binding === 'packet' && m.retained_bytes === 2)
    expect(proof?.positions).toEqual([0, -1])
    expect(records.stats.live_bytes).toBe(0)
    expect(records.stats.released_by_projection_bytes).toBe(67108862)
    expect(records.stats.peak_bytes).toBe(67108866)
  })
  test('publishes only the measured systems languages and reproducible medians', () => {
    const names = [...benchmarkLanguages].sort()
    expect(Object.keys(bench.versions).sort()).toEqual(names)
    expect(Object.keys(bench.flags).sort()).toEqual(names)
    expect(bench.arithmetic.output).toBe(371079184)
    expect(bench.buffer.output).toBe(1065025)
    for (const group of [bench.arithmetic, bench.buffer]) {
      expect(Object.keys(group.languages).sort()).toEqual(names)
      for (const sample of Object.values(group.languages)) {
        const sorted = [...sample.all_ms].sort((a, b) => a - b)
        const builds = [...sample.build_samples_ms].sort((a, b) => a - b)
        expect(sorted.length).toBe(bench.trials)
        expect(sorted[Math.floor(sorted.length / 2)]).toBe(sample.median_ms)
        expect(builds.length).toBe(bench.builds)
        expect(builds[Math.floor(builds.length / 2)]).toBe(sample.build_ms)
        expect(sample.peak_rss_kib).toBeGreaterThan(0)
      }
    }
  })
  test('the four guide programs reproduce their outputs and reject an unprovable limit', async () => {
    for (const item of records.readCases) {
      const result = await run(item.source)
      expect(result.exitCode).toBe(0)
      expect(result.stdout).toBe(item.output)
    }
    const dynamic = records.readCases.find((item) => item.expression === 'packet[i]')!
    const source = dynamic.source.replace('print(memoryLive())', 'retains packet <= 2B')
    const rejected = await run(source, '', 'check')
    expect(rejected.exitCode).toBe(1)
    expect(rejected.stderr).toContain('E304')
  })
  test('escapes code for static previews', () => {
    const html = highlight('fn main() { print("<b>&") } // <svg>')
    expect(html).toContain('&lt;b&gt;&amp;')
    expect(html).not.toContain('<svg>')
  })
})
describe('sandboxed Duoryn compiler', () => {
  for (const key of samples)
    test(key, async () => {
      const result = await run(decode(key))
      expect(result.exitCode).toBe(0)
      expect(result.stdout).toBe(records.output[key])
      expect(result.stderr).toBe('')
    })
  test('runs user code with stdin including Unicode', async () => {
    const result = await run(
      'fn main() uses input, console { print(input() + "!") print(input()) }',
      'Welcome ☀\nworld',
    )
    expect(result.stdout).toBe('Welcome ☀!\nworld\n')
  })
  test('renders check, explain and source diagnostics', async () => {
    expect((await run(decode('hello'), '', 'check')).stdout).toContain('OK')
    expect((await run(decode('future'), '', 'explain')).stdout).toContain('packet')
    const error = await run('fn main() { print(missing) }')
    expect(error.stderr).toContain('main.duo:1:')
    expect(error.exitCode).toBe(1)
  })
  test('no host file access or process creation in programs', async () => {
    const result = await run('fn main() uses files, console { print(readFile("/etc/hostname").asText()) }')
    expect(result.exitCode).not.toEqual(0)
    expect(result.stdout).toBe('')
    expect((await run(decode('parallel'))).stdout).not.toContain('16384')
  })
  test('applies output and allocation limits', async () => {
    const noisy = await run('fn main() { while true { print("test") } }')
    expect(noisy.reason).toBe('Output limit reached')
    expect(noisy.stdout.length).toBe(limits.output)
    const huge = await run('fn main() { let x = bytes(536870912,1) print(x[0]) }')
    expect(huge.stderr).toContain('out of memory')
  })
  test('stops a running program', async () => {
    const cancel = new AbortController()
    const result = run('fn main() { while true {} }', '', 'run', cancel.signal)
    setTimeout(() => cancel.abort(), 130)
    expect((await result).reason).toBe('Stopped')
  })
  test('bounds a non-terminating loop without a client', async () => {
    const result = await run('fn main() { while true {} }')
    expect(result.exitCode).not.toBe(0)
    expect(result.elapsed).toBeLessThan(5500)
  }, 7000)
  test('validates mode, length, origin and input before execution', async () => {
    function req(values: Record<string, unknown>, origin = 'http://localhost:4080') {
      const body = JSON.stringify({ source: decode('hello'), mode: 'run', input: '', ...values })
      return runRequest(
        new Request('http://localhost:4080/api/run', {
          method: 'POST',
          body,
          headers: {
            host: 'localhost:4080',
            origin,
            'content-type': 'application/json',
            'content-length': String(Buffer.byteLength(body)),
          },
        }),
      )
    }
    expect((await req({}, 'https://example.org')).status).toBe(403)
    expect((await req({ mode: 'build' })).status).toBe(400)
    expect((await req({ source: ' ' })).status).toBe(400)
    expect((await req({ source: 'ä'.repeat(17000) })).status).toBe(413)
    expect((await req({ input: 'x'.repeat(8193) })).status).toBe(413)
  })
})

describe('Duoryn in WebAssembly', () => {
  const compiler = new WebAssembly.Module(translate(files.get('duoryn')!))
  const library = Object.fromEntries(
    [...files]
      .filter(([name]) => name.startsWith('std/'))
      .map(([name, bytes]) => ['/' + name, new TextDecoder().decode(bytes)]),
  )
  const browser = (source: string, input = '', mode: Mode = 'run') =>
    executeBrowser(compiler, library, { source, input, mode })
  test('matches the native compiler byte for byte before program translation', () => {
    const cwd = mkdtempSync(resolve(tmpdir(), 'duoryn-compiler-'))
    try {
      for (const name of samples) {
        const source = decode(name)
        const result = compile(compiler, library, source, 'run')
        expect(result.exitCode).toBe(0)
        writeFileSync(resolve(cwd, 'main.duo'), source)
        const native = Bun.spawnSync([resolve('.runtime/duoryn'), 'build', 'main.duo', '-o', name], { cwd })
        expect(native.exitCode).toBe(0)
        expect(hash(result.image)).toBe(hash(readFileSync(resolve(cwd, name))))
      }
    } finally {
      rmSync(cwd, { recursive: true, force: true })
    }
  })
  for (const name of samples) {
    test('runs ' + name, () => {
      const result = browser(decode(name))
      expect(result.stderr).toBe('')
      expect(result.exitCode).toBe(0)
      expect(result.stdout).toBe(records.output[name])
    })
  }
  for (const lesson of lessons) {
    test('lesson ' + lesson.id + ' runs as printed in both consoles', async () => {
      for (const result of [browser(lesson.code, lesson.input), await run(lesson.code, lesson.input)]) {
        expect(result.stderr).toBe('')
        expect(result.exitCode).toBe(0)
        expect(result.stdout).toBe(lesson.output + '\n')
      }
    })
  }
  test('matches diagnostics, memory contracts and explanations', async () => {
    const source = lessons.find((l) => l.id === 'memory')!.code
    const extra = source.replace('print(memoryLive())', 'print(packet[1]) print(memoryLive())')
    const fixed = extra.replace('2B', '3B')
    expect(browser(extra, '', 'check').stderr).toContain('E304')
    expect(browser(fixed).stdout).toBe('532480\n65\n3\n65\n65\n')
    for (const [code, mode] of [
      [source, 'explain'],
      [extra, 'check'],
      [fixed, 'check'],
      ['fn main() { print(missing) }', 'run'],
    ] as const) {
      const native = await run(code, '', mode)
      const result = browser(code, '', mode)
      expect(result.stdout).toBe(native.stdout)
      expect(result.stderr).toBe(native.stderr)
      expect(result.exitCode).toBe(native.exitCode)
    }
  })
  test('processes user input, recursion, arithmetic and runtime errors', async () => {
    const programs = [
      ['fn main() uses input, console { print(input() + "!") print(input()) }', 'Welcome ☀\n世界'],
      [decode('math'), ''],
      [decode('generic'), ''],
      ['fn f(n:Int,k:Int){print(n/k) print(n%k) print(n/17) print(n%17)} fn main(){f(-44,5) f(412,3)}', ''],
      ['fn main(){let a=[42] print(a[5])}', ''],
      ['fn f(n:Int){print(n+1)} fn main(){f(9223372036854775807)}', ''],
      ['fn f(n:Int){print(n*3)} fn main(){f(9223372036854775807)}', ''],
    ] as const
    for (const [code, input] of programs) {
      const result = browser(code, input)
      const native = await run(code, input)
      expect(result.stdout).toBe(native.stdout)
      expect(result.exitCode).toBe(native.exitCode)
      if (native.exitCode === 0) expect(result.stderr).toBe('')
      else expect(result.stderr).not.toBe('')
    }
  })
  test('limits memory, output and UTF-8 input and source bytes', () => {
    expect(() => browser('🌐'.repeat(8193))).toThrow('32 KiB')
    expect(() => browser(decode('hello'), 'ö'.repeat(4097))).toThrow('8 KiB')
    expect(browser('fn main(){ let x=bytes(536870912,1) print(x[0]) }').stderr).toContain('out of memory')
    const noisy = browser('fn main(){ for i in 0..18000 { print("hello") } }')
    expect(noisy.exitCode).toBe(1)
    expect(noisy.stdout.length).toBeLessThanOrEqual(65536)
    expect(noisy.stderr).toContain('64 KiB')
  })
  test('keeps program instances separate from the compiler and host', () => {
    for (const path of ['/etc/hostname', 'main.duo', '/std/math.duo']) {
      const result = browser('fn main() uses files, console { print(readFile("' + path + '").asText()) }')
      expect(result.exitCode).toBe(1)
      expect(result.stdout).toBe('')
      expect(result.stderr).toContain('native Duoryn')
    }
    expect(() => browser(decode('parallel'))).toThrow('native Duoryn')
    expect(() => translate(new Uint8Array(4096))).toThrow('Unexpected Duoryn')
  })
})
