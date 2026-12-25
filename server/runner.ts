import { mkdtempSync, mkdirSync, rmSync, writeFileSync, openSync, closeSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { resolve } from 'node:path'

// Classic seccomp BPF for the pinned Linux x86-64 compiler and its single-process ELF.
// No networking, new processes, mount operations or host filesystem access.
function policy(compiler: boolean) {
  const rules: number[] = []
  const stmt = (op: number, yes: number, no: number, k: number) =>
    rules.push(op, 0, yes, no, k & 255, (k >>> 8) & 255, (k >>> 16) & 255, k >>> 24)
  stmt(0x20, 0, 0, 4) // seccomp_data.arch
  stmt(0x15, 1, 0, 0xc000003e)
  stmt(6, 0, 0, 0x80000000) // kill on any other architecture
  stmt(0x20, 0, 0, 0) // seccomp_data.nr
  for (const syscall of [
    0,
    1,
    3, // input and output only
    ...(compiler ? [2, 8, 79, 89, 91, 95] : []), // compiler can read sources and write its ELF with the rights of a new file
    9,
    11,
    25,
    28, // mmap, munmap, mremap, madvise
    15,
    60,
    61,
    231, // sigreturn, exit and wait4 (Bubblewrap init)
    59, // execve of the single executable mounted for this phase
  ]) {
    stmt(0x15, 0, 1, syscall)
    stmt(6, 0, 0, 0x7fff0000)
  }
  stmt(6, 0, 0, 0x50001) // EPERM
  return Uint8Array.from(rules)
}

export const limits = { source: 262144, input: 8192, output: 65536, time: 4000 }
export type Mode = 'run' | 'explain' | 'check'
export type Result = { stdout: string; stderr: string; exitCode: number; reason: string; elapsed: number }
export async function execute(
  source: string,
  input: string,
  mode: Mode,
  signal: AbortSignal,
): Promise<Result> {
  if (process.platform !== 'linux' || process.arch !== 'x64') throw Error('Linux x86-64 is required')
  const start = performance.now()
  const dir = mkdtempSync(resolve(tmpdir(), 'duoryn-web-'))
  try {
    mkdirSync(dir + '/out')
    writeFileSync(dir + '/main.duo', source, { mode: 0o600 })
    const result = await phase(dir, mode, '', signal)
    if (result.exitCode || result.reason || mode !== 'run' || signal.aborted) return result
    const run = await phase(dir, 'app', input, signal)
    return { ...run, elapsed: Math.round(performance.now() - start) }
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

async function phase(dir: string, mode: Mode | 'app', input: string, signal: AbortSignal): Promise<Result> {
  const start = performance.now()
  let fd = -1
  const compiler = mode !== 'app'
  const mounts = compiler
    ? [
        '--ro-bind',
        resolve('.runtime/duoryn'),
        '/duoryn',
        '--ro-bind',
        resolve('.runtime/std'),
        '/std',
        '--ro-bind',
        dir + '/main.duo',
        '/main.duo',
        '--symlink',
        '/duoryn',
        '/proc/self/exe',
        '--bind',
        dir + '/out',
        '/out',
      ]
    : ['--ro-bind', dir + '/out/program', '/program']
  const args =
    mode === 'app'
      ? ['/program']
      : mode === 'run'
        ? ['/duoryn', 'build', 'main.duo', '-o', '/out/program']
        : mode === 'explain'
          ? ['/duoryn', 'explain', 'main.duo', '--memory']
          : ['/duoryn', 'check', 'main.duo']
  try {
    writeFileSync(dir + '/policy', policy(compiler), { mode: 0o600 })
    fd = openSync(dir + '/policy', 'r')
    const command = [
      '/usr/bin/prlimit',
      '--cpu=3:3',
      '--as=268435456:268435456',
      '--stack=8388608:8388608',
      '--fsize=2097152:2097152',
      '--core=0:0',
      '--nofile=64:64',
      '--',
      '/usr/bin/bwrap',
      '--unshare-all',
      '--unshare-user',
      '--disable-userns',
      '--new-session',
      '--die-with-parent',
      '--clearenv',
      '--cap-drop',
      'ALL',
      ...mounts,
      '--chdir',
      '/',
      '--remount-ro',
      '/',
      '--seccomp',
      '3',
      '--',
      ...args,
    ]
    const proc = Bun.spawn(command, { env: {}, stdio: ['pipe', 'pipe', 'pipe', fd] })
    let reason = ''
    const stop = (message: string) => {
      if (!reason) reason = message
      proc.kill('SIGKILL')
    }
    const cancel = () => stop('Stopped')
    signal.addEventListener('abort', cancel, { once: true })
    if (signal.aborted) cancel()
    const timer = setTimeout(() => stop('Time limit reached'), limits.time)
    try {
      let remaining = limits.output
      async function read(stream: ReadableStream<Uint8Array>) {
        const decoder = new TextDecoder()
        let result = ''
        for await (const chunk of stream) {
          result += decoder.decode(chunk.subarray(0, remaining), { stream: true })
          if (chunk.length > remaining) {
            remaining = 0
            stop('Output limit reached')
            break
          }
          remaining -= chunk.length
        }
        return result + decoder.decode()
      }
      const stdout = read(proc.stdout),
        stderr = read(proc.stderr)
      if (input) proc.stdin.write(input)
      proc.stdin.end()
      const [out, err, exitCode] = await Promise.all([stdout, stderr, proc.exited])
      if (err.startsWith('bwrap:') || err.startsWith('prlimit:')) throw Error('Sandbox setup failed: ' + err)
      if (proc.signalCode && !reason)
        reason =
          proc.signalCode === 'SIGKILL' ? 'Resource limit reached' : 'Program stopped by ' + proc.signalCode
      return { stdout: out, stderr: err, exitCode, reason, elapsed: Math.round(performance.now() - start) }
    } finally {
      clearTimeout(timer)
      signal.removeEventListener('abort', cancel)
      if (proc.exitCode === null) proc.kill('SIGKILL')
    }
  } finally {
    if (fd >= 0) closeSync(fd)
  }
}

let active = 0
const error = (message: string, status: number) => Response.json({ error: message }, { status })
export async function runRequest(req: Request) {
  const host = req.headers.get('host') ?? ''
  if (!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host) || req.headers.get('origin') !== 'http://' + host)
    return error('Use the local playground.', 403)
  if (req.method !== 'POST' || req.headers.get('content-type') !== 'application/json')
    return error('Expected a JSON POST.', 400)
  const length = Number(req.headers.get('content-length'))
  if (!length || length > 100000) return error('Request is too large or empty.', 413)
  const body = await req.json().catch(() => null)
  if (
    !body ||
    typeof body.source !== 'string' ||
    !body.source.trim() ||
    typeof body.input !== 'string' ||
    !['run', 'explain', 'check'].includes(body.mode)
  )
    return error('Supply a program and a valid command.', 400)
  if (Buffer.byteLength(body.source) > limits.source || Buffer.byteLength(body.input) > limits.input)
    return error('Limit the source to 256 KiB and input to 8 KiB.', 413)
  if (active >= 2) return error('Both runners are busy. Try again in a moment.', 429)
  active++
  try {
    return Response.json(await execute(body.source, body.input, body.mode, req.signal), {
      headers: { 'Cache-Control': 'no-store' },
    })
  } catch (e) {
    console.error(e)
    return error('The local sandbox is unavailable. Check Bubblewrap and prlimit.', 503)
  } finally {
    active--
  }
}
