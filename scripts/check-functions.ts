import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { exampleHash, examplesOf, folder, readTopic, topicFiles } from './functions'
import type { Example, Known, Release } from './functions'
import { releaseBytes, unpack, version } from './release'

// Runs every example of docs/functions with the released compiler and with the portable edition,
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
const release: Release = { version, sections: reference(), modules: modules(), examples: {} }
const before = !again && recorded?.version === version ? recorded.examples : {}

const temp = mkdtempSync(tmpdir() + '/duoryn-functions-')
let wrong = 0
try {
  writeFileSync(temp + '/duoryn', files.get('duoryn')!, { mode: 0o755 })
  writeFileSync(temp + '/portable.mjs', await releaseBytes(`duoryn-${version}-portable.mjs`))
  type Work = { key: string; name: string; example: Example }
  const topics = topicFiles().map((key) => readTopic(key, release))
  const work: Work[] = topics.flatMap((topic) =>
    examplesOf(topic).map(({ entry, example }) => ({ key: topic.key, name: entry.names[0]!, example })),
  )
  for (const { key, missing } of topics)
    if (missing.length && (!keys.length || keys.includes(key))) {
      wrong++
      console.log(`== ${key}: not described: ${missing.join(', ')}`)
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
      const path = `${folder}/${key}.md`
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
  let next = 0
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      while (next < work.length) {
        const number = next++
        await check(work[number]!, number)
      }
    }),
  )
  if (!wrong && !keys.length) {
    writeFileSync('release/functions.json', JSON.stringify(release, null, 1) + '\n')
    const portable = Object.values(release.examples).filter((e) => e.portable).length
    console.log(`${work.length} examples are right, ${portable} of them also run in a browser`)
  } else console.log(`${wrong} mistakes`)
} finally {
  rmSync(temp, { recursive: true, force: true })
}
process.exit(wrong ? 1 : 0)
