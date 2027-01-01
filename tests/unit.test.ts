import { mkdtempSync, rmSync, writeFileSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { lessons } from '../src/lib/lessons'
import { execute as executeBrowser } from '../src/generated/execute'
import { compile } from '../src/generated/host'
import { translate } from '../src/generated/translate'
import { describe, expect, test } from 'bun:test'
import { execute, limits, runRequest, type Mode } from '../server/runner'
import { highlight } from '../src/lib/code'
import {
  unpack,
  version,
  measured,
  compilerBytes,
  prepareRuntime,
  samples,
  hash,
  digest,
  archive,
  releaseBytes,
} from '../scripts/release'
import records from '../release/examples.json'
import { goesOn, mistakes, warned } from '../src/lib/mistakes'
import { compared, languages, serverKeys } from '../src/lib/results'
import programs from '../release/mistakes.json'
import { complete } from '../src/lib/service'
import { prepare, search } from '../src/lib/search'
import { edgeProgram, readEdges, writeEdges } from '../scripts/edges'
import {
  edgesHash,
  edgesOf,
  examplesOf,
  exampleHash,
  forgotten,
  looseExamplesOf,
  readRelease,
  readTopic,
} from '../scripts/functions'
import pages from '../src/generated/functions.json'
import { topicPath } from '../src/lib/topic-path'
import { topics } from '../src/lib/topics'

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
    expect(records.stats.peak_bytes).toBe(67108874)
  })
  test('publishes measurements of a named compiler with every language', () => {
    expect(languages.machine.duoryn_sha256).toBe(measured.compiler)
    expect(languages.machine.versions.Duoryn).toContain(measured.version)
    for (const group of Object.values(languages.speed.programs))
      for (const name of ['Duoryn', 'C', 'C++', 'Rust', 'Zig', 'Rust, checked', 'Zig, checked'] as const)
        expect(group[name].ms).toBeGreaterThan(0)
    expect(Object.keys(languages.areas.areas).length).toBe(28)
    for (const name of serverKeys) {
      expect(languages.server.reuse[name].rps).toBeGreaterThan(1000)
      expect(languages.memory[name]['start ms']).toBeGreaterThan(0)
    }
    expect(mistakes.length).toBe(15)
    expect(compared.map(goesOn)).toEqual([0, 13, 12, 7, 4])
    expect(compared.map(warned)).toEqual([0, 3, 4, 3, 0])
    // The recorded programs behave as in the measurements.
    for (const { title, programs: row } of programs)
      for (const language of compared)
        expect(row[language].result).toBe(
          languages.mistakes[title as keyof typeof languages.mistakes][language],
        )
  })
  test('the compiler of this release still treats every mistake as the page says', () => {
    const folder = mkdtempSync(resolve(tmpdir(), 'duoryn-mistakes-'))
    const call = (...args: string[]) => {
      const result = Bun.spawnSync(args, { cwd: folder })
      return [result.exitCode, (result.stdout.toString() + result.stderr.toString()).trim()] as const
    }
    try {
      for (const { id, arguments: words, programs: row } of programs) {
        const { code, compiler, message, status, output } = row.Duoryn as Record<string, string | undefined>
        if (!code) continue
        writeFileSync(resolve(folder, id + '.duo'), code)
        const [built, said] = call(resolve('.runtime/duoryn'), 'build', id + '.duo', '-o', id)
        expect([id, built !== 0]).toEqual([id, compiler !== undefined])
        if (compiler) {
          expect(said).toContain(compiler)
          continue
        }
        const [ended, printed] = call(resolve(folder, id), ...words)
        expect([id, ended]).toEqual([id, Number(status ?? 0)])
        expect(printed).toContain(message ?? output!)
      }
    } finally {
      rmSync(folder, { recursive: true, force: true })
    }
  })
  test('names the size of the compiler that people download', () => {
    expect(files.get('duoryn')!.length).toBe(compilerBytes)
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
  test('the finished service of the guide passes its own tests', () => {
    const folder = mkdtempSync(resolve(tmpdir(), 'duoryn-service-'))
    try {
      writeFileSync(resolve(folder, 'main.duo'), complete + '\n')
      const duoryn = (...args: string[]) => {
        const result = Bun.spawnSync([resolve('.runtime/duoryn'), ...args, 'main.duo'], { cwd: folder })
        return [result.exitCode, result.stdout.toString() + result.stderr.toString()] as const
      }
      expect(duoryn('fmt', '--check')[0]).toBe(0)
      expect(duoryn('lint')[0]).toBe(0)
      const [code, output] = duoryn('test')
      expect(output).toContain('0 failed')
      expect(code).toBe(0)
    } finally {
      rmSync(folder, { recursive: true, force: true })
    }
  })
  test('escapes code for static previews', () => {
    const html = highlight('fn main() { print("<b>&") } // <svg>')
    expect(html).toContain('&lt;b&gt;&amp;')
    expect(html).not.toContain('<svg>')
  })
})
describe('function reference', () => {
  const release = readRelease()
  test('describes every function of the release with an example that ran', () => {
    expect(release.version).toBe(version)
    const read = topics.map((topic) => readTopic(topic, release))
    expect(forgotten(read)).toEqual([])
    for (const topic of read) {
      const examples = [...looseExamplesOf(topic), ...examplesOf(topic).map(({ example }) => example)]
      for (const example of examples) expect(release.examples).toHaveProperty(exampleHash(example))
    }
    const all = new Set(read.flatMap((t) => t.chapters.flatMap((c) => c.entries.flatMap((e) => e.names))))
    const text = new TextDecoder().decode(files.get('docs/reference.md'))
    // The sections of the reference that no topic names would be forgotten otherwise.
    for (const section of Object.keys(release.sections))
      if (section !== 'Commands') expect(text).toContain('## ' + section)
    for (const [section, known] of Object.entries(release.sections))
      if (!known.some(({ name }) => all.has(name)))
        expect(known.map((k) => section + ': ' + k.name)).toEqual([])
    const used = new Set(read.flatMap((t) => t.module))
    // Only other modules of the library load these.
    expect(Object.keys(release.modules).filter((name) => !used.has(name))).toEqual([
      'hpack',
      'http2line',
      'uibar',
      'uireader',
    ])
  })
  test('finds the page of every example', () => {
    for (const { id, path } of topics) expect(topicPath(id)).toBe(path)
  })
  test('has checked edge cases for every function', () => {
    const read = topics.map((topic) => readTopic(topic, release))
    let count = 0
    const without: string[] = []
    // What a window shows, or a machine without a system does, is no value for a table. These functions have programs as examples.
    for (const topic of read.filter(
      ({ section, group }) => section !== 'tools' && !['Desktop', 'Systems'].includes(group),
    )) {
      const having = new Set(edgesOf(topic).map(({ entry }) => entry))
      without.push(
        ...topic.chapters.flatMap((c) => c.entries.filter((e) => !having.has(e)).map((e) => e.names[0]!)),
      )
      for (const { edges } of edgesOf(topic)) {
        expect(release.examples).toHaveProperty(edgesHash(edges))
        expect(edges.cases.filter(({ mark }) => !mark)).toEqual([])
        count += edges.cases.length
      }
    }
    // It writes a line for a request that somebody has sent.
    expect(without).toEqual(['logRequest'])
    expect(count).toBeGreaterThan(3000)
  })
  test('reads and writes edge cases', () => {
    const body = `uses files
record Item {
    name: Text
}
let list = [3, 1]
let other = 7
> let n = list[1]
  n + 1
# A note.
= 2
> list[7]
! list index 7 outside range, the list has 2 items
`
    const edges = readEdges(body, 'here')
    expect(edges.setup.length).toBe(4)
    expect(edges.cases[0]).toEqual({
      code: 'let n = list[1]\nn + 1',
      note: 'A note.',
      mark: '=',
      result: '2',
    })
    expect(writeEdges(edges)).toBe(body)
    expect(edgeProgram(edges, edges.cases[0]!, ['math'], (value) => `print(${value})`)).toBe(`use math
record Item {
    name: Text
}
fn main() uses files, console {
    let list = [3, 1]
    let n = list[1]
    print(n + 1)
}
`)
    expect(() => readEdges('let a = 1\n', 'here')).toThrow('here: no edge cases')
    expect(() => readEdges('> 1\n= 1\n= 2\n', 'here')).toThrow('unknown line')
  })
  test('finds functions with the words of beginners', async () => {
    const items = prepare(await Bun.file('public/generated/search.json').json())
    const expected = {
      substring: 'slice',
      'string to int': 'parseInt',
      'how to split a string': 'split',
      append: 'push',
      sleep: 'sleepMillis',
      'length of list': 'len',
      'length of a text': 'len',
      substing: 'slice',
      'read file': 'readText',
      println: 'print',
      '0.1 + 0.2': 'decimal',
      sort: 'sorted',
      'for loop': 'for',
      timeoutMillis: 'MySql',
      'web server': 'Web server',
      compile: 'check',
      '&&': '&&',
      E206: 'E206 A value has the wrong type',
    }
    for (const [query, title] of Object.entries(expected))
      expect([
        query,
        ...search(items, query)
          .slice(0, 3)
          .map((f) => f[1]),
      ]).toContain(title)
    expect(search(items, 'xyzzy')).toEqual([])
    expect(search(items, '  ')).toEqual([])
  })

  test('gives every box of a page a name of its own', () => {
    for (const { id, section } of topics) {
      if (section === 'tools') continue
      const { html } = pages[id as keyof typeof pages]
      const names = [...html.matchAll(/role="region" aria-label="([^"]*)"/g)].map((m) => m[1])
      expect(names.length).toBeGreaterThan(0)
      expect(names.filter((name, i) => names.indexOf(name) !== i)).toEqual([])
    }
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
      'fn main() uses input, console { print(readLine()?.getOr("") + "!") print(readLine()?.getOr("")) }',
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
    const result = await run('fn main() uses files, console { print(readFile("/etc/hostname")?.asText()) }')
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
    expect((await req({ source: 'ä'.repeat(140000) })).status).toBe(413)
    expect((await req({ input: 'x'.repeat(8193) })).status).toBe(413)
  })
})

describe('Duoryn in WebAssembly', () => {
  const compiler = new WebAssembly.Module(translate(files.get('duoryn')!))
  const browser = (source: string, input = '', mode: Mode = 'run') =>
    executeBrowser(compiler, {}, { source, input, mode })
  test('matches the native compiler byte for byte before program translation', () => {
    const cwd = mkdtempSync(resolve(tmpdir(), 'duoryn-compiler-'))
    try {
      for (const name of samples) {
        const source = decode(name)
        const result = compile(compiler, {}, source, 'run')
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
      [
        'fn main() uses input, console { print(readLine()?.getOr("") + "!") print(readLine()?.getOr("")) }',
        'Welcome ☀\n世界',
      ],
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
    expect(() => browser('🌐'.repeat(65537))).toThrow('256 KiB')
    expect(() => browser(decode('hello'), 'ö'.repeat(4097))).toThrow('8 KiB')
    expect(browser('fn main(){ let x=bytes(536870912,1) print(x[0]) }').stderr).toContain('out of memory')
    const noisy = browser('fn main(){ for i in 0..18000 { print("hello") } }')
    expect(noisy.exitCode).toBe(1)
    expect(noisy.stdout.length).toBeLessThanOrEqual(65536)
    expect(noisy.stderr).toContain('64 KiB')
  })
  test('keeps program instances separate from the compiler and host', () => {
    for (const path of ['/etc/hostname', 'main.duo', '/std/math.duo']) {
      const result = browser('fn main() uses files, console { print(readFile("' + path + '")?.asText()) }')
      expect(result.exitCode).toBe(1)
      expect(result.stdout).toBe('')
      expect(result.stderr).toContain('needs Duoryn for Linux')
    }
    // The program gets an error as its result and prints it.
    const parallel = browser(decode('parallel'))
    expect(parallel.stdout).toBe('parallelMap cannot start another process\n'.repeat(2))
    expect(parallel.exitCode).toBe(0)
    expect(() => translate(new Uint8Array(4096))).toThrow('Unexpected Duoryn')
  })
})
