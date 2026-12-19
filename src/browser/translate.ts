// Bridge for the exact instruction templates in Duoryn 0.4 native.duo,
// optimize.duo and arithmetic.duo. Follow direct calls and branches only.
// Data, including source literals, is never parsed as instructions. Reject any
// unknown template. Neither the compiler nor its output runs as native code.
type Code = number[]
const u = (n: number) => {
  const bytes = []
  do {
    const low = n & 127
    n >>>= 7
    bytes.push(low | (n ? 128 : 0))
  } while (n)
  return bytes
}
function signed(n: bigint) {
  const bytes = []
  for (;;) {
    const b = Number(n & 127n)
    n >>= 7n
    if (n === (b & 64 ? -1n : 0n)) return [...bytes, b]
    bytes.push(b | 128)
  }
}
const vec = (bytes: Code) => u(bytes.length).concat(bytes)
const section = (id: number, bytes: Code) => [id].concat(vec(bytes))
const text = (name: string) => vec(Array.from(new TextEncoder().encode(name)))
const i32 = (n: number) => [0x41, ...signed(BigInt(n))]
const i64 = (n: bigint | number) => [0x42, ...signed(BigInt(n))]
const get = (i: number) => [0x20, i]
const set = (i: number) => [0x21, i]
const tee = (i: number) => [0x22, i]
const load = (offset = 0) => [0x29, 0, ...u(offset)]
const store = [0x37, 0, 0]
const SP = 0,
  FP = 1,
  LABEL = 2,
  A = 3,
  C = 4,
  D = 5,
  R12 = 6,
  X = 10,
  Y = 11,
  F = 12
const base = 0x10000
export const workspaceSize = 64 * 1024 * 1024
export const imageBase = (workspace: boolean) => base + (workspace ? workspaceSize : 0)
export const stackTop = (workspace: boolean) => imageBase(workspace) + 4 * 1024 * 1024
export const mask = 0x0fffffff
const addr = (reg: number) => [...get(reg), 0xa7, ...i32(mask), 0x71]
const stack = (n: number) => [...get(SP), ...i32(n), 0x6a, ...set(SP)]
const push = (value: Code) => [...get(SP), ...i32(8), 0x6b, ...tee(SP), ...value, ...store]
const pop = (reg: number) => [...get(SP), ...load(), ...set(reg), ...stack(8)]
const local = (n: number) => [...get(FP), ...i32(n), 0x6a]
const failIf = [0x04, 0x40, 0x10, 1, 0x0b]
const minInt = i64(-(1n << 63n))
const opAdd = 0x7c,
  opSub = 0x7d,
  opMul = 0x7e
function arithmetic(op: number, right: Code) {
  const out = [...get(A), ...tee(X), ...right, ...tee(Y), op, ...set(A)]
  if (op === opMul) {
    // Division by the first operand must recover the second. Protect both
    // overflow cases for a multiplicand of -1, including MIN / -1.
    out.push(
      ...get(X),
      0x50,
      0x45,
      0x04,
      0x40,
      ...get(Y),
      ...i64(-1),
      0x51,
      ...get(X),
      ...minInt,
      0x51,
      0x71,
      ...failIf,
      ...get(X),
      ...i64(-1),
      0x51,
      ...get(A),
      ...minInt,
      0x51,
      0x71,
      ...failIf,
      ...get(A),
      ...get(X),
      0x7f,
      ...get(Y),
      0x52,
      ...failIf,
      0x0b,
    )
  } else {
    // Addition overflows if the result differs in sign from both operands.
    out.push(
      ...get(X),
      ...get(A),
      0x85,
      ...get(Y),
      ...get(op === opAdd ? A : X),
      0x85,
      0x83,
      ...i64(0),
      0x53,
      ...failIf,
    )
  }
  return out
}
const patterns = new Map<string, number[]>()
function pattern(s: string) {
  if (!patterns.has(s))
    patterns.set(
      s,
      s.split(' ').map((b) => parseInt(b, 16)),
    )
  return patterns.get(s)!
}
const intCompare: Record<number, number> = {
  0x94: 0x51,
  0x95: 0x52,
  0x9c: 0x53,
  0x9f: 0x55,
  0x9e: 0x57,
  0x9d: 0x59,
}
const floatCompare: Record<number, number> = {
  0x94: 0x61,
  0x95: 0x62,
  0x92: 0x63,
  0x97: 0x64,
  0x96: 0x65,
  0x93: 0x66,
}
const floatOp: Record<number, number> = { 0x58: 0xa0, 0x5c: 0xa1, 0x59: 0xa2, 0x5e: 0xa3 }
type Step = { code: Code; next: number; target?: number; end?: boolean }

class Image {
  view: DataView
  pc = 0
  functions = new Map<number, number>()
  count = 0
  origin: number
  constructor(private data: Uint8Array) {
    this.view = new DataView(data.buffer, data.byteOffset, data.length)
    this.origin = imageBase(this.view.getUint32(160, true) > base)
    if (
      !this.take('7f 45 4c 46 02 01 01') ||
      this.view.getUint32(24, true) !== 4194536 ||
      this.view.getUint32(96, true) !== data.length ||
      data.length > 1600000
    )
      throw Error('Unexpected Duoryn executable format.')
  }
  take(s: string) {
    const p = pattern(s)
    for (let i = 0; i < p.length; i++) if (this.data[this.pc + i] !== p[i]) return false
    this.pc += p.length
    return true
  }
  need(s: string) {
    if (!this.take(s)) this.unsupported()
  }
  byte() {
    return this.view.getUint8(this.pc++)
  }
  word() {
    const n = this.view.getInt32(this.pc, true)
    this.pc += 4
    return n
  }
  wide() {
    const n = this.view.getBigInt64(this.pc, true)
    this.pc += 8
    return n
  }
  relative() {
    const d = this.word()
    return this.pc + d
  }
  unsupported(): never {
    throw Error(
      'Unsupported Duoryn instruction at ' +
        this.pc +
        ' (' +
        Array.from(this.data.slice(this.pc, this.pc + 10), (x) => x.toString(16)).join(' ') +
        ').',
    )
  }
  fn(pc: number) {
    if (!this.functions.has(pc)) this.functions.set(pc, this.functions.size + 2)
    return this.functions.get(pc)!
  }
  instruction(start: number): Step {
    this.pc = start
    const done = (code: Code): Step => ({ code, next: this.pc })
    const value = (code: Code) => done([...code, ...set(A)])
    const branch = (code: Code): Step => {
      const target = this.relative()
      return { code, target, next: this.pc }
    }
    const checked = (op: number, rhs: Code) => {
      this.need('0f 80')
      this.word()
      return done(arithmetic(op, rhs))
    }
    const b = this.data[start]!
    if (b === 0xb8) {
      this.pc++
      return value(i64(this.word() >>> 0))
    }
    if (b === 0x50 || b === 0x51) {
      this.pc++
      return done(push(get(b === 0x50 ? A : C)))
    }
    if (b === 0x58 || b === 0x59) {
      this.pc++
      return done(pop(b === 0x58 ? A : C))
    }
    if (b === 0x6a) {
      this.pc++
      return done(push(i64(this.byte())))
    }
    if (b === 0xe8) {
      this.pc++
      return value([...get(SP), 0x10, ...u(this.fn(this.relative()))])
    }
    if (b === 0xe9) {
      this.pc++
      const target = this.relative()
      // Embedded strings have one direct jump over the literal to its address load.
      if (
        target >= this.pc + 24 &&
        this.data[target] === 0x48 &&
        this.data[target + 1] === 0x8d &&
        this.data[target + 2] === 5 &&
        this.view.getInt32(target + 3, true) === this.pc - target - 7
      ) {
        const p = this.pc
        this.pc = target + 7
        return value(i64(this.origin + p))
      }
      return { code: [], target, next: this.pc, end: true }
    }
    if (this.take('48 89 24 25 00 00 00 10')) return done([...i32(0), ...get(SP), 0xad, ...store])
    if (this.take('31 ff b8 3c 00 00 00 0f 05')) return { ...done([...i64(0), 0x0f]), end: true }
    if (this.take('55 48 89 e5')) {
      let saved = 0
      while (this.data[this.pc] === 0x41 && this.data[this.pc + 1] === 0x54 + saved) {
        saved++
        this.pc += 2
      }
      const frame = (this.take('48 81 ec') ? this.word() : 0) + 8 * saved
      return done([
        ...get(SP),
        ...i32(16),
        0x6b,
        ...tee(FP),
        ...i32(frame),
        0x6b,
        ...tee(SP),
        ...i32(this.origin + 1600000),
        0x49,
        0x04,
        0x40,
        0x00,
        0x0b,
      ])
    }
    if (this.take('c9 c3')) return { ...done([...get(A), 0x0f]), end: true }
    if (this.take('4c 8b')) {
      this.pc += 2
      return done([])
    } // Callee-saved registers are Wasm locals.
    if (this.take('48 83 c4')) return done(stack(this.byte()))
    if (this.take('48 81 c4')) return done(stack(this.word()))
    if (this.take('48 b8')) return value(i64(this.wide()))
    if (this.take('4c 89')) return value(get(R12 + (this.byte() - 224) / 8))
    if (this.take('49 89')) return done([...get(A), ...set(R12 + this.byte() - 196)])
    if (this.take('48 8b 45')) return value([...local(this.view.getInt8(this.pc++)), ...load()])
    if (this.take('48 8b 85')) return value([...local(this.word()), ...load()])
    if (this.take('48 89 45')) return done([...local(this.view.getInt8(this.pc++)), ...get(A), ...store])
    if (this.take('48 89 85')) return done([...local(this.word()), ...get(A), ...store])
    if (this.take('48 8b 04 24')) return value([...get(SP), ...load()])
    if (this.take('48 8b 00')) return value([...addr(A), ...load()])
    if (this.take('48 8b 80')) return value([...addr(A), ...load(this.word())])
    if (this.take('48 89 08')) return done([...addr(A), ...get(C), ...store])
    if (this.take('88 08')) return done([...addr(A), ...get(C), 0x3c, 0, 0])
    if (this.take('48 0f b6 00')) return value([...addr(A), 0x31, 0, 0])
    if (this.take('48 85 c0 0f 84')) return branch([...get(A), 0x50])
    if (this.take('48 85 c0 0f 85')) return branch([...get(A), 0x50, 0x45])
    if (this.take('48 83 f0 01')) return value([...get(A), ...i64(1), 0x85])
    if (this.take('4c 39')) {
      const r = R12 + (this.byte() - 224) / 8
      this.need('0f 8d')
      return branch([...get(A), ...get(r), 0x59])
    }
    if (this.take('48 3b 85')) {
      const at = this.word()
      this.need('0f 8d')
      return branch([...get(A), ...local(at), ...load(), 0x59])
    }
    if (this.take('49 ff')) {
      const r = R12 + this.byte() - 196
      return done([...get(r), ...i64(1), opAdd, ...set(r)])
    }
    if (this.take('48 ff 85')) {
      const slot = local(this.word())
      return done([...slot, ...slot, ...load(), ...i64(1), opAdd, ...store])
    }
    if (this.take('48 3b 01 0f 83')) return branch([...get(A), ...addr(C), ...load(), 0x5a])
    if (this.take('48 8b 51 10 48 85 d2 0f 8e'))
      return branch([...addr(C), ...load(16), ...tee(D), ...i64(0), 0x57])
    if (this.take('48 0f b6 04 02')) return value([...addr(D), ...get(A), 0xa7, 0x6a, 0x31, 0, 0])
    if (this.take('48 8b 44 c1 20'))
      return value([...addr(C), ...get(A), 0xa7, ...i32(3), 0x74, 0x6a, ...load(32)])
    if (this.take('48 3d 00 00 80 00 0f 83')) return branch([...get(A), ...i64(8388608), 0x5a])
    if (this.take('48 89 0c c5'))
      return done([...get(A), 0xa7, ...i32(3), 0x74, ...get(C), 0x37, 0, ...u(this.word() & mask)])
    if (this.take('48 8b 04 c5'))
      return value([...get(A), 0xa7, ...i32(3), 0x74, ...load(this.word() & mask)])
    if (this.take('48 89 c1 58')) return done([...get(A), ...set(C), ...pop(A)])
    if (this.take('48 39 c8 0f')) {
      const op = intCompare[this.byte()] ?? this.unsupported()
      this.need('c0 48 0f b6 c0')
      return value([...get(A), ...get(C), op, 0xad])
    }
    if (this.take('48 05')) return checked(opAdd, i64(this.word()))
    if (this.take('48 2d')) return checked(opSub, i64(this.word()))
    if (this.take('48 69 c0')) return checked(opMul, i64(this.word()))
    if (this.take('48 01 c8')) return checked(opAdd, get(C))
    if (this.take('48 29 c8')) return checked(opSub, get(C))
    if (this.take('48 0f af c1')) return checked(opMul, get(C))
    if (this.take('4c 01')) return checked(opAdd, get(R12 + (this.byte() - 224) / 8))
    if (this.take('4c 29')) return checked(opSub, get(R12 + (this.byte() - 224) / 8))
    if (this.take('49 0f af')) return checked(opMul, get(R12 + this.byte() - 196))
    if (this.take('48 03 85')) return checked(opAdd, [...local(this.word()), ...load()])
    if (this.take('48 2b 85')) return checked(opSub, [...local(this.word()), ...load()])
    if (this.take('48 0f af 85')) return checked(opMul, [...local(this.word()), ...load()])
    if (this.take('48 f7 d8')) {
      this.need('0f 80')
      this.word()
      return value([...get(A), ...minInt, 0x51, ...failIf, ...i64(0), ...get(A), opSub])
    }
    if (this.take('48 85 c9 0f 84')) {
      this.word()
      this.need('48 83 f9 ff 75 0c 48 89 c2 48 f7 da 0f 80')
      this.word()
      this.need('48 99 48 f7 f9')
      return value([
        ...get(C),
        0x50,
        ...get(A),
        ...minInt,
        0x51,
        ...get(C),
        ...i64(-1),
        0x51,
        0x71,
        0x72,
        ...failIf,
        ...get(A),
        ...get(C),
        this.take('48 89 d0') ? 0x81 : 0x7f,
      ])
    }
    if (this.take('48 89 c1 48 c1 f9 3f 81 e1')) {
      const d = this.word() + 1
      this.need('48 01 c8')
      const rem = this.take('25')
      if (rem) {
        this.word()
        this.need('48 29 c8')
      } else {
        this.need('48 c1 f8')
        this.byte()
      }
      return value([...get(A), ...i64(d), rem ? 0x81 : 0x7f])
    }
    if (this.take('48 89 c1 48 ba')) {
      // Recover d from the compiler's ceil(2^k / d) constant.
      const multiplier = BigInt.asUintN(64, this.wide())
      this.need('48 f7 ea 48 01 ca 48 c1 fa')
      const k = BigInt(64 + this.byte())
      const d = ((1n << k) + multiplier - 1n) / multiplier
      this.need('48 89 c8 48 c1 e8 3f 48 01 d0')
      let rem = false
      if (this.take('48 01 c1 48 c1 e0')) {
        this.byte()
        this.need('48 29 c1 48 89 c8')
        rem = true
      } else if (this.take('48 69 c0')) {
        if (this.data[this.pc + 4] === 0x48) {
          this.word()
          this.need('48 29 c1 48 89 c8')
          rem = true
        } else this.pc -= 3
      }
      return value([...get(A), ...i64(d), rem ? 0x81 : 0x7f])
    }
    if (this.take('48 0f ba f8 3f')) return value([...get(A), ...minInt, 0x85])
    if (this.take('f2 48 0f 2a c0 66 48 0f 7e c0')) return value([...get(A), 0xb9, 0xbd])
    if (this.take('66 48 0f 6e c0 f2 48 0f 2c c0')) return value([...get(A), 0xbf, 0xb0])
    if (this.take('f2 48 0f 2a c0')) return done([...get(A), 0xb9, ...set(F)])
    if (this.take('f2 48 0f 2a c8 f2 0f 5e c1 66 48 0f 7e c0'))
      return value([...get(F), ...get(A), 0xb9, 0xa3, 0xbd])
    if (this.take('66 48 0f 6e c8 58 66 48 0f 6e c0')) {
      const pair = [...get(SP), 0x2b, 0, 0, ...get(A), 0xbf, ...stack(8)]
      if (this.take('66 0f 2e c1 0f')) {
        const op = floatCompare[this.byte()] ?? this.unsupported()
        this.need(op === 0x62 ? 'c0 0f 9a c2 08 d0' : 'c0 0f 9b c2 20 d0')
        this.need('48 0f b6 c0')
        return value([...pair, op, 0xad])
      }
      this.need('f2 0f')
      const op = floatOp[this.byte()] ?? this.unsupported()
      this.need('c1 66 48 0f 7e c0')
      return value([...pair, op, 0xbd])
    }
    if (this.take('41 59 41 58 41 5a 5a 5e 5f 58 0f 05')) {
      const args = []
      for (let i = 6; i >= 0; i--) args.push(...get(SP), ...load(i * 8))
      return value([...args, 0x10, 0, ...stack(56)])
    }
    if (this.take('5e 5f f3 a4'))
      return done([
        ...get(SP),
        ...load(8),
        0xa7,
        ...i32(mask),
        0x71,
        ...get(SP),
        ...load(),
        0xa7,
        ...i32(mask),
        0x71,
        ...get(C),
        0xa7,
        0xfc,
        10,
        0,
        0,
        ...stack(16),
      ])
    if (this.take('5f f3 aa'))
      return done([
        ...get(SP),
        ...load(),
        0xa7,
        ...i32(mask),
        0x71,
        ...get(A),
        0xa7,
        ...get(C),
        0xa7,
        0xfc,
        11,
        0,
        ...stack(8),
      ])
    if (this.take('48 8d 05')) throw Error('Parallel work requires the native Duoryn compiler.')
    return this.unsupported()
  }

  // Each Duoryn function becomes one Wasm function. Forward edges break out
  // of nested blocks. Back edges select a loop header through br_table.
  body(entry: number) {
    const pending = [entry],
      targets = new Set([entry])
    const steps = new Map<number, Step>()
    while (pending.length) {
      let at = pending.pop()!
      while (!steps.has(at)) {
        if (++this.count > 300000) throw Error('Program exceeds the browser code limit.')
        const s = this.instruction(at)
        steps.set(at, s)
        if (s.target !== undefined) {
          if (s.target < entry || s.target >= this.data.length) this.unsupported()
          if (!targets.has(s.target)) pending.push(s.target)
          targets.add(s.target)
        }
        if (s.end) break
        at = s.next
      }
    }
    const blocks = [...targets].sort((a, b) => a - b)
    if (blocks.length > 1024) throw Error('Too many branches in one function for the browser.')
    const index = new Map(blocks.map((p, i) => [p, i]))
    const out = [3, 2, 0x7f, 9, 0x7e, 1, 0x7c, 0x03, 0x40]
    for (const _ of blocks) out.push(0x02, 0x40)
    out.push(...get(LABEL), 0x0e, ...u(blocks.length))
    for (let i = 0; i < blocks.length; i++) out.push(...u(i))
    out.push(0)
    for (const [i, start] of blocks.entries()) {
      out.push(0x0b)
      let at = start
      while (at !== blocks[i + 1]) {
        const s = steps.get(at)!
        out.push(...s.code)
        if (s.target !== undefined) {
          const to = index.get(s.target)!
          if (to <= i) out.push(...i32(to), ...set(LABEL))
          out.push(s.end ? 0x0c : 0x0d, ...u(to <= i ? blocks.length - 1 - i : to - 1 - i))
        }
        if (s.end) break
        at = s.next
      }
    }
    out.push(0x0b, 0, 0x0b)
    return vec(out)
  }

  module() {
    const main = this.fn(232)
    const bodies: Code[] = []
    for (const pc of this.functions.keys()) bodies.push(this.body(pc))
    const types = [3, 0x60, 7, ...Array(7).fill(0x7e), 1, 0x7e, 0x60, 0, 0, 0x60, 1, 0x7f, 1, 0x7e]
    const imports = [
      3,
      ...text('env'),
      ...text('sys'),
      0,
      0,
      ...text('env'),
      ...text('overflow'),
      0,
      1,
      ...text('env'),
      ...text('memory'),
      2,
      0,
      0,
    ]
    const code = u(bodies.length).concat(...bodies)
    const data = [1, 0, ...i32(this.origin), 0x0b, ...u(this.data.length)].concat(Array.from(this.data))
    return Uint8Array.from(
      [0, 97, 115, 109, 1, 0, 0, 0].concat(
        section(1, types),
        section(2, imports),
        section(3, u(bodies.length).concat(Array(bodies.length).fill(2))),
        section(7, [1, ...text('main'), 0, ...u(main)]),
        section(10, code),
        section(11, data),
      ),
    )
  }
}
export function translate(image: Uint8Array) {
  return new Image(image).module()
}
