import { readFileSync } from 'node:fs'
import { previewArt } from '../scripts/art'
import type { Route } from './lib/site'
import { topicOf } from './lib/topics'

const headlines = {
  '/': ['Keep only', 'what you need.', 'A safe, small language for services on Linux'],
  '/get-started': ['Get started', 'with Duoryn.', 'Download, build and run a program'],
  '/docs/learn': ['Learn', 'Duoryn.', 'Short lessons to run in your browser'],
  '/docs/service': ['Build a', 'small service.', 'From an empty folder to systemd in seven steps'],
  '/docs': ['Duoryn', 'documentation.', 'Guides, reference and what is tested'],
  '/docs/overview': ['How Duoryn', 'works.', 'Memory, snapshots and the compiler'],
  '/docs/one-page': ['Duoryn', 'on one page.', 'The short guide for people and assistants'],
  '/docs/syntax': ['The syntax', 'of Duoryn.', 'Every word and sign with an example'],
  '/docs/functions': ['Built-in', 'functions.', 'Every function with its types and an example'],
  '/docs/libraries': ['Libraries', 'of Duoryn.', 'Servers, databases, jobs, mail and more'],
  '/docs/errors': ['Error', 'messages.', 'Every code with its cause and repair'],
  '/docs/memory': ['Memory', 'in Duoryn.', 'Release, limits and measurements'],
  '/docs/architecture': ['Compiler', 'and server.', 'How Duoryn works inside'],
  '/docs/services': ['Services', 'on Linux.', 'systemd, containers, logs and metrics'],
  '/docs/production': ['Production', 'readiness.', 'What is tested and what is open'],
  '/docs/versions': ['Versions', 'and support.', 'What may change and what gets repairs'],
  '/playground': ['Duoryn', 'playground.', 'Write and run code in your browser'],
  '/compare': ['Duoryn, C, C++,', 'Rust and Zig.', 'Mistakes, architecture and tools compared'],
  '/compare/mistakes': ['Fifteen mistakes,', 'five languages.', 'Every program and what its compiler says'],
  '/benchmarks': ['Measured', 'side by side.', 'Duoryn, C, C++, Rust and Zig'],
  '/ai': ['Duoryn for', 'AI assistants.', 'A short guide, exact errors and a prompt'],
  '/brand': ['Duoryn', 'brand assets.', 'Download the logo and icon in SVG or PNG'],
} satisfies Partial<Record<Route, [string, string, string]>>

const kinds = {
  syntax: ['Duoryn', 'syntax.'],
  functions: ['Functions', 'with examples.'],
  libraries: ['Duoryn', 'libraries.'],
  tools: ['Duoryn', 'tools.'],
} as const
const heading = (path: string) => {
  const { section, title } = topicOf(path)!
  return [...kinds[section], title] as const
}
const image = (svg: string) => 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64')
const logo = image(readFileSync('public/favicon.svg', 'utf8'))

// Fyrqo renders this component to a PNG for each prerendered page at build time.
export default function Preview({ path }: { path: Route }) {
  const [first, second, caption] =
    path in headlines ? headlines[path as keyof typeof headlines] : heading(path)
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
