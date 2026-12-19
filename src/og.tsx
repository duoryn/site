import { readFileSync } from 'node:fs'
import { previewArt } from '../scripts/art'
import type { Route } from './lib/site'

const headlines = {
  '/': ['Keep only', 'what you need.', 'The Duoryn programming language'],
  '/get-started': ['Get started', 'with Duoryn.', 'Download, build and run a program'],
  '/learn': ['Learn', 'Duoryn.', 'Nine lessons to run in your browser'],
  '/docs': ['Language', 'reference.', 'Syntax, memory and the compiler'],
  '/examples': ['Code', 'examples.', 'Seven programs to read and edit'],
  '/playground': ['Duoryn', 'playground.', 'Write and run code in your browser'],
  '/benchmarks': ['Native', 'benchmarks.', 'Duoryn, C, C++, Rust and Zig'],
  '/ai': ['Duoryn for', 'AI assistants.', 'Prompts, reference files and examples'],
  '/brand': ['Duoryn', 'brand assets.', 'Download the logo and icon in SVG or PNG'],
} satisfies Record<Route, [string, string, string]>

const image = (svg: string) => 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64')
const logo = image(readFileSync('public/favicon.svg', 'utf8'))

// Fyrqo renders this component to a PNG for each prerendered page at build time.
export default function Preview({ path }: { path: Route }) {
  const [first, second, caption] = headlines[path]
  return (
    <div style="display:flex;width:100%;height:100%;background:#070c16;color:white;font-family:Space Grotesk;font-weight:700">
      <img
        src={image(previewArt(path))}
        width="760"
        height="580"
        style="position:absolute;left:520px;top:23px"
        alt=""
      />
      <div style="display:flex;flex-direction:column;justify-content:space-between;margin:73px 0 82px 72px">
        <div style="display:flex;align-items:center;font-size:48px;letter-spacing:-2px">
          <img src={logo} width="65" height="65" style="margin-right:14px" alt="" />
          <span>Duoryn</span>
        </div>
        <div style="display:flex;flex-direction:column;font-size:78px;line-height:1.05;letter-spacing:-4px">
          <span>{first}</span>
          <span style="color:#5ef8d1">{second}</span>
        </div>
        <span style="font-size:29px;font-weight:500;letter-spacing:-0.65px;color:#b6c9e5">{caption}</span>
      </div>
    </div>
  )
}
