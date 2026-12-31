import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname } from 'node:path'
import { tryCase, writeEdges, type Edges } from './edges'
import {
  edgesHash,
  edgesOf,
  exampleHash,
  examplesOf,
  fileOf,
  forgotten,
  isFile,
  looseExamplesOf,
  readTopic,
  sessionHash,
  sessionOf,
} from './functions'
import type { Example, Known, Release } from './functions'
import { topics as pages } from '../src/lib/topics'
import { compilerHash, hostFiles, releaseBytes, unpack, version } from './release'

// Runs every example of docs/syntax, docs/functions and docs/libraries with the released compiler and with the portable edition,
// and records the functions of the release.
//   bun scripts/check-functions.ts [--write] [--all] [KEY...]
// --write puts the real output into the files. Look at the difference afterwards.
const args = process.argv.slice(2)
const write = args.includes('--write')
const again = args.includes('--all')
const keys = args.filter((a) => !a.startsWith('--'))
const files = await unpack()
const text = (name: string) => new TextDecoder().decode(files.get(name)!)

function reference() {
  const sections: Release['sections'] = {}
  for (const part of text('docs/reference.md').split(/^## /m).slice(1)) {
    const known: Known[] = []
    for (const line of part.split('\n')) {
      const [, first, meaning] = /^\| (`.*?`) \| (.*) \|$/.exec(line) ?? []
      if (!first) continue
      for (const [, signature] of first.matchAll(/`([^`]+)`/g)) {
        const name = /^(?:\w+(?:\[[^\]]*\])?\.)?(\w+)/.exec(signature!)?.[1]
        if (!name) throw Error('No name in ' + signature)
        known.push({ name, signature: signature!, text: meaning! })
      }
    }
    sections[part.slice(0, part.indexOf('\n')).trim()] = known
  }
  return sections
}
// The words of the compiler about its own commands. A page has to describe each of them.
async function commands() {
  const folder = mkdtempSync(tmpdir() + '/duoryn-help-')
  try {
    writeFileSync(folder + '/duoryn', files.get('duoryn')!, { mode: 0o755 })
    const help = (words: string[]) =>
      Bun.spawnSync([folder + '/duoryn', ...words, '--help']).stdout.toString()
    const names = new Set(Array.from(help([]).matchAll(/^ {2}([a-z]+)\b/gm), (match) => match[1]!))
    return [...names].flatMap((name): Known[] => {
      const [forms = '', options = ''] = help([name]).trimEnd().split('\n\n')
      const words = Array.from(options.matchAll(/^ {2}(\S+(?: [A-Z])?) +(.+)$/gm), ([, key, text]) => [
        key,
        text,
      ])
      const list = words.map(([key, text]) => `- \`${key}\` – ${text}`).join('\n')
      return Array.from(forms.matchAll(/^(duoryn .+)\n {2}(.+)$/gm), ([, signature, text]) => ({
        ...{ name, signature: signature!, text: `${text}.` },
      })).map((known, i, all) =>
        i === all.length - 1 && list ? { ...known, text: known.text + '\n\n' + list } : known,
      )
    })
  } finally {
    rmSync(folder, { recursive: true, force: true })
  }
}
function modules() {
  const found: Release['modules'] = {}
  for (const path of files.keys()) {
    const name = /^std\/(\w+)\.duo$/.exec(path)?.[1]
    if (!name) continue
    const functions: Known[] = []
    const types: Known[] = []
    let comment: string[] = []
    const lines = text(path).split('\n')
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i]!
      if (line.startsWith('/// ') || line === '///') comment.push(line.slice(4))
      else {
        const [, kind, id] = /^(fn|record|enum) (\w+)/.exec(line) ?? []
        const meaning = comment.join('\n')
        comment = []
        if (kind === 'fn')
          functions.push({
            name: id!,
            signature: line.replace(/^fn /, '').replace(/ \{.*$/, ''),
            text: meaning,
          })
        else if (kind) {
          let end = i
          if (!/\}\s*$/.test(line)) while (lines[end] !== '}') end++
          types.push({ name: id!, signature: lines.slice(i, end + 1).join('\n'), text: meaning })
          i = end
        }
      }
    }
    found[name] = { functions, types }
  }
  return found
}

const recorded = existsSync('release/functions.json')
  ? (JSON.parse(readFileSync('release/functions.json', 'utf8')) as Release)
  : undefined
const release: Release = {
  version,
  compiler: compilerHash,
  sections: { ...reference(), Commands: await commands() },
  modules: modules(),
  examples: {},
}
// Two builds of one version can differ, so the compiler decides whether a result still counts.
const before = !again && recorded?.compiler === compilerHash ? recorded.examples : {}

const temp = mkdtempSync(tmpdir() + '/duoryn-functions-')
let wrong = 0
try {
  writeFileSync(temp + '/duoryn', files.get('duoryn')!, { mode: 0o755 })
  writeFileSync(temp + '/portable.mjs', await releaseBytes(`duoryn-${version}-portable.mjs`))
  type Work = { key: string; name: string; example: Example }
  const topics = pages.map((page) => readTopic(page, release))
  const work: Work[] = topics.flatMap((topic) => [
    ...looseExamplesOf(topic).map((example) => ({ key: topic.id, name: 'introduction', example })),
    ...examplesOf(topic).map(({ entry, example }) => ({ key: topic.id, name: entry.names[0]!, example })),
  ])
  for (const name of forgotten(topics)) {
    wrong++
    console.log('== not described: ' + name)
  }
  async function start(command: string[], cwd: string, input: string) {
    const child = Bun.spawn(command, {
      cwd,
      env: { TZ: 'UTC' },
      stdin: new TextEncoder().encode(input),
      stdout: 'pipe',
      stderr: 'pipe',
      timeout: 20000,
    })
    const [out, err] = await Promise.all([
      new Response(child.stdout).text(),
      new Response(child.stderr).text(),
    ])
    return { code: await child.exited, out, err }
  }
  async function check({ key, name, example }: Work, number: number) {
    const known = before[exampleHash(example)]
    if (known || (keys.length && !keys.includes(key))) {
      if (known) release.examples[exampleHash(example)] = known
      return
    }
    const fail = (why: string) => {
      wrong++
      console.log(`== ${key}, ${name}: ${why}`)
    }
    const cwd = `${temp}/${number}`
    mkdirSync(cwd)
    writeFileSync(cwd + '/main.duo', example.code)
    const style = await start(['../duoryn', 'fmt', '--check', 'main.duo'], cwd, '')
    if (style.code) return fail('not in the format of duoryn fmt\n' + (style.out + style.err).trim())
    const lint = await start(['../duoryn', 'lint', 'main.duo'], cwd, '')
    if (lint.code) return fail('lint: ' + (lint.out + lint.err).trim())
    if (example.kind === 'check') {
      if (example.output !== undefined) return fail('a program that is only checked has no output')
      release.examples[exampleHash(example)] = { portable: false }
      return
    }
    const input = example.input ?? ''
    const stops = example.kind === 'stops'
    const tests = example.kind === 'test'
    const native = await start(['../duoryn', tests ? 'test' : 'run', 'main.duo'], cwd, input)
    // A failing test is a part of what the reference shows.
    if (!tests && stops !== (native.code !== 0))
      return fail(`ends with ${native.code}\n${native.out}${native.err}`)
    // What a program that stops says about itself is a part of its lesson, but not the callers.
    const shown = tests
      ? native.out + native.err
      : stops
        ? native.out + native.err.split('\n')[0]!.trim() + '\n'
        : native.out
    if (shown !== (example.output ?? '')) {
      if (!write) return fail(`prints\n${shown}\nand not\n${example.output ?? ''}`)
      const path = fileOf(pages.find(({ id }) => id === key)!)
      const source = readFileSync(path, 'utf8')
      const program = '```duoryn' + (stops || tests ? ' ' + example.kind : '') + '\n' + example.code + '```'
      const old = example.output === undefined ? '' : '\n\n```output\n' + example.output + '```'
      const at = source.indexOf(program + old)
      if (at < 0) return fail('the program cannot be found again')
      if (/^```/m.test(shown)) return fail('the output holds a fence')
      example.output = shown.endsWith('\n') ? shown : shown + '\n'
      writeFileSync(
        path,
        source.slice(0, at) +
          program +
          '\n\n```output\n' +
          example.output +
          '```' +
          source.slice(at + (program + old).length),
      )
      console.log(`${key}, ${name}: wrote\n${shown}`)
    }
    if (tests) {
      release.examples[exampleHash(example)] = { portable: false }
      return
    }
    rmSync(cwd, { recursive: true, force: true })
    mkdirSync(cwd)
    writeFileSync(cwd + '/main.duo', example.code)
    const bun = process.execPath
    const other = await start([bun, '../portable.mjs', 'run', 'main.duo'], cwd, input)
    release.examples[exampleHash(example)] = {
      portable: !stops && other.code === 0 && other.out === native.out,
    }
  }
  // Edge cases run natively. What the playground does has to agree where a program needs nothing
  // else. Its compiler stays loaded in a few workers, because loading takes longer than a case.
  const lanes = Math.max(4, navigator.hardwareConcurrency / 2)
  const web = await unpack('web')
  for (const name of [...hostFiles, 'compiler.wasm']) writeFileSync(`${temp}/${name}`, web.get(name)!)
  writeFileSync(
    temp + '/player.ts',
    `import { readFileSync } from 'node:fs'
import { execute } from './execute'
const compiler = new WebAssembly.Module(readFileSync(import.meta.dir + '/compiler.wasm'))
self.onmessage = (event) => {
  let done
  try {
    done = execute(compiler, {}, { mode: 'run', source: event.data, input: '' })
  } catch (error) {
    done = { exitCode: 1, stdout: '', stderr: 'main.duo:0: ' + error }
  }
  self.postMessage(done)
}
`,
  )
  const players = Array.from({ length: lanes }, () => new Worker(temp + '/player.ts'))
  const free = [...players]
  const waiting: ((player: Worker) => void)[] = []
  async function play(program: string) {
    const player = free.pop() ?? (await new Promise<Worker>((resolve) => waiting.push(resolve)))
    try {
      return await new Promise<{ code: number; out: string; err: string }>((resolve, reject) => {
        player.onmessage = ({ data }) => resolve({ code: data.exitCode, out: data.stdout, err: data.stderr })
        player.onerror = (event) => reject(Error('the playground failed: ' + event.message))
        player.postMessage(program)
      })
    } finally {
      const next = waiting.shift()
      if (next) next(player)
      else free.push(player)
    }
  }
  type Cases = { key: string; name: string; modules: string[]; edges: Edges }
  const groups: Cases[] = topics.flatMap((topic) =>
    edgesOf(topic).map(({ entry, edges }) => ({
      key: topic.id,
      name: entry.names[0]!,
      modules: topic.module,
      edges,
    })),
  )
  async function checkCases({ key, name, modules, edges }: Cases, number: number) {
    const known = before[edgesHash(edges)]
    if (known || (keys.length && !keys.includes(key))) {
      if (known) release.examples[edgesHash(edges)] = known
      return
    }
    const old = writeEdges(edges)
    let portable = true
    for (const [i, one] of edges.cases.entries()) {
      const fail = (why: string) => {
        wrong++
        console.log(`== ${key}, ${name}, ${one.code.replaceAll('\n', '; ')}: ${why}`)
      }
      let runs = 0
      const via = (command: string[]) => async (program: string) => {
        const cwd = `${temp}/${number}-${i}-${runs++}`
        mkdirSync(cwd)
        writeFileSync(cwd + '/main.duo', program)
        const done = await start([...command, 'run', 'main.duo'], cwd, '')
        rmSync(cwd, { recursive: true, force: true })
        return done
      }
      try {
        const { mark, result, type } = await tryCase(edges, one, modules, via(['../duoryn']))
        if (one.mark !== undefined && !write && (one.mark !== mark || one.result !== result))
          fail(`gives\n${mark} ${result}\nand not\n${one.mark} ${one.result}`)
        else if (one.mark === undefined && !write) fail('has no result yet')
        if (write && (one.mark !== mark || one.result !== result)) {
          one.mark = mark
          one.result = result
          console.log(`${key}, ${name}: ${one.code.replaceAll('\n', '; ')}  ${mark} ${result}`)
        }
        if (edges.setup.some((part) => part.startsWith('uses '))) portable = false
        else {
          const other = await tryCase(edges, one, modules, play, type)
          if (other.mark !== mark || other.result !== result) {
            portable = false
            console.log(
              `${key}, ${name}: ${one.code}: the portable edition gives ${other.mark} ${other.result}`,
            )
          }
        }
      } catch (error) {
        fail(error instanceof Error ? error.message : String(error))
      }
    }
    if (writeEdges(edges) !== old) {
      const path = fileOf(pages.find(({ id }) => id === key)!)
      const source = readFileSync(path, 'utf8')
      if (!source.includes('```edges\n' + old + '```')) {
        wrong++
        console.log(
          `== ${key}, ${name}: the edge cases cannot be found again, one empty line may be too much`,
        )
      } else
        writeFileSync(
          path,
          source.replace('```edges\n' + old + '```', () => '```edges\n' + writeEdges(edges) + '```'),
        )
    }
    release.examples[edgesHash(edges)] = { portable }
  }
  async function checkSession(topic: (typeof topics)[number], number: number) {
    const session = sessionOf(topic)
    if (!session.length || before[sessionHash(session)]) {
      if (session.length) release.examples[sessionHash(session)] = { portable: false }
      return
    }
    const cwd = `${temp}/${number}`
    mkdirSync(cwd)
    for (const part of session) {
      if (isFile(part)) {
        mkdirSync(dirname(cwd + '/' + part.file), { recursive: true })
        writeFileSync(cwd + '/' + part.file, part.text)
        continue
      }
      let shown = ''
      for (const [, command] of part.shell.matchAll(/^\$ (.+)$/gm)) {
        const child = Bun.spawn(['sh', '-c', command + ' 2>&1'], {
          cwd,
          env: { PATH: `${temp}:/usr/bin:/bin`, TZ: 'UTC' },
          stdout: 'pipe',
          timeout: 30000,
        })
        shown += `$ ${command}\n${await new Response(child.stdout).text()}`
      }
      if (shown === part.shell) continue
      if (!write) {
        wrong++
        console.log(`== ${topic.path}: the terminal shows\n${shown}\nand not\n${part.shell}`)
        continue
      }
      const path = fileOf(topic)
      const source = readFileSync(path, 'utf8')
      writeFileSync(
        path,
        source.replace('```console\n' + part.shell + '```', () => '```console\n' + shown + '```'),
      )
      console.log(`${topic.path}: wrote\n${shown}`)
      part.shell = shown
    }
    release.examples[sessionHash(session)] = { portable: false }
  }
  const jobs = [
    ...topics.map((topic, i) => () => checkSession(topic, work.length + groups.length + i)),
    ...work.map((item, i) => () => check(item, i)),
    ...groups.map((item, i) => () => checkCases(item, work.length + i)),
  ]
  let next = 0
  await Promise.all(
    Array.from({ length: lanes }, async () => {
      while (next < jobs.length) await jobs[next++]!()
    }),
  )
  for (const player of players) player.terminate()
  if (!wrong && !keys.length) {
    writeFileSync('release/functions.json', JSON.stringify(release, null, 1) + '\n')
    const portable = work.filter(({ example }) => release.examples[exampleHash(example)]!.portable).length
    const cases = groups.reduce((sum, { edges }) => sum + edges.cases.length, 0)
    console.log(
      `${work.length} examples are right, ${portable} of them also run in a browser, and ${cases} edge cases`,
    )
  } else console.log(`${wrong} mistakes`)
} finally {
  rmSync(temp, { recursive: true, force: true })
}
process.exit(wrong ? 1 : 0)
