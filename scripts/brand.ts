import { mkdirSync, writeFileSync } from 'node:fs'
import { initWasm, Resvg } from '@resvg/resvg-wasm'
import satori from 'satori'
import { assets, brandPath, brandSvg, sizes, surfaces } from '../src/lib/brand'

import { iconBody } from './art'

export async function generateBrand() {
  // Outline the same Space Grotesk lettering used in the site header at build time.
  const font = await Bun.file(
    require.resolve('@fontsource/space-grotesk/files/space-grotesk-latin-700-normal.woff'),
  ).arrayBuffer()
  const text = await satori(
    {
      type: 'div',
      props: {
        style: {
          display: 'flex',
          height: '100%',
          alignItems: 'center',
          fontSize: 49.5,
          letterSpacing: '-2.55px',
          fontWeight: 700,
        },
        children: 'Duoryn',
      },
    },
    { width: 200, height: 64, fonts: [{ name: 'Space Grotesk', data: font, weight: 700 }] },
  )
  const lettering = text.match(/<path [^>]*d="([^"]+)"/)?.[1]
  if (!lettering || text.split('<path ').length !== 2) throw Error('Expected one vector wordmark')
  const dark = iconBody()
  const light = dark
    .replace('#86ffe1', '#12c7ab')
    .replace('#28dec4', '#009d98')
    .replace('#1283ee', '#1257d4')
    .replace('#58e5ff', '#00a6dc')
    .replace('#366fff', '#214ccf')
    .replace('#61e5ee', '#007d9a')
  const mono = dark.replace(/<defs>[\s\S]*?<\/defs>/, '').replaceAll(/ fill="[^"]+"/g, '')
  const art = { dark, light, mono, lettering }
  writeFileSync('src/generated/brand.json', JSON.stringify(art))
  mkdirSync('public/generated/brand', { recursive: true })
  await initWasm(await Bun.file(require.resolve('@resvg/resvg-wasm/index_bg.wasm')).arrayBuffer())
  for (const asset of assets) {
    for (const surface of surfaces) {
      const path = 'public' + brandPath(asset, surface)
      const svg = brandSvg(art, { asset, surface, mono: false, transparent: true, ...sizes[asset] })
      const renderer = new Resvg(svg)
      const image = renderer.render()
      writeFileSync(path + '.svg', svg)
      writeFileSync(path + '.png', image.asPng())
      image.free()
      renderer.free()
    }
  }
}
