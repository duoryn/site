// Local compatibility gate for a development seed. Never replaces the release archive.
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { execute } from '../src/generated/execute'
import { compile } from '../src/generated/host'
import { translate } from '../src/generated/translate'

const native = resolve(process.env.DUORYN ?? '../duoryn/duoryn')
const candidate = new WebAssembly.Module(translate(readFileSync(native)))
const cases: [string, string][] = [
  ['short circuit', 'fn main(){var n=0 for i in 0..20{if i<5 || i>10 && i!=15 {n+=i}} print(n)}'],
  [
    'buffers',
    'fn main(){var b=bytes(8192,65) b[66]=2 let c=b.slice(0,4096) b[66]=3 print(b.indexOf(3,1)) print(c[66]) print(c.indexOf(0,0))}',
  ],
  [
    'input',
    'fn main() uses input,console {print(readLine()?.getOr("")) match readUpTo(20){Ok(v){print(v.asText())} Err(e){print(e)}}}',
  ],
  [
    'lists',
    'record S{items:List<Text>} fn main(){var s=S{items:emptyList<Text>()} for i in 0..200{s=S{items:s.items.push(intText(i))}} print(s.items[112])}',
  ],
  ['peak', 'fn main() peak 8MiB { print(bytes(1024*1024).len) }'],
  [
    'float',
    'fn squares(x:Float)->Float{var y=x for i in 0..5{y=y*y+1.5*x-0.2} return y} fn main(){var v=0.2 for i in 0..4{print(floatText(squares(v))) v+=0.1} print(floatText(2.0*1e-3))}',
  ],
  [
    'recursive float locals',
    'fn f(x:Float,k:Int)->Float{if k==0{return x} var a=x var b=1.0 var c=2.0 var d=3.0 var e=4.0 for i in 0..2 {let y=f(x,k-1) a=a+b*c-d/e b=c c=d d=e e=y} return a+b+c+d+e} fn main(){let z=f(2.0,4) assert(z==258.6880024899242) print(floatText(z))}',
  ],
  [
    'comparisons',
    'fn main(){let n=0.0/0.0 print(n<=0.0) print(n!=n) var x=0.0 while x<3.0 {print(x*2.0+0.1>=2.1) x+=1.0}}',
  ],
  [
    'checked arithmetic',
    'fn main(){for x in [0,1,9223372036854775807]{match tryAdd(x,1){Ok(v){print(v)}Err(e){print(e)}} match tryMul(x,-2){Ok(v){print(v)} Err(e){print(e)}}}}',
  ],
  [
    'propagation',
    'fn twice(s:Text)->Result<Int>{let n=parseInt(s)? return tryMul(n,2)} fn main(){for s in ["15","x"] {match twice(s){Ok(v){print(v)}Err(e){print(e)}}}}',
  ],
  ['library', 'use math\nfn main(){print(clamp(42.0,0.0,20.0))}'],
]
const cwd = mkdtempSync(join(tmpdir(), 'duoryn-browser-'))
try {
  for (const [key, source] of cases) {
    const input = 'Ada\n1234'
    const file = join(cwd, 'main.duo')
    const out = join(cwd, 'program')
    writeFileSync(file, source)
    const built = Bun.spawnSync([native, 'build', 'main.duo', '-o', 'program'], { cwd })
    assert.equal(built.exitCode, 0, built.stderr.toString())
    const generated = compile(candidate, {}, source, 'run')
    assert.equal(generated.exitCode, 0, generated.stderr)
    assert.ok(Buffer.from(generated.image).equals(readFileSync(out)), key + ' byte mismatch')
    const app = Bun.spawnSync([out], { cwd, stdin: Buffer.from(input) })
    const result = execute(candidate, {}, { mode: 'run', source, input })
    assert.equal(app.exitCode, 0, app.stderr.toString())
    assert.equal(result.exitCode, 0, result.stderr)
    assert.equal(result.stdout, app.stdout.toString(), key)
    console.log('PASS', key)
  }
} finally {
  rmSync(cwd, { recursive: true, force: true })
}
