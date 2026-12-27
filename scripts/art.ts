// Orthographic illustration in three planes. Geometry is deterministic across builds.
import { readFileSync, writeFileSync } from 'node:fs'
import { guideKeys, guidePath, type Route } from '../src/lib/site'
const point = (x: number, y: number) => `${x.toFixed(1)},${y.toFixed(1)}`
const path = (d: string, opts: string) => `<path d="${d}" ${opts}/>`
const line = (d: string, stroke: string, w = 1, a = 1) =>
  path(d, `fill="none" stroke="${stroke}" stroke-width="${w}" opacity="${a}"`)
const poly = (d: string, fill: string, stroke = 'none', w = 0.8, a = 1) =>
  path(
    d + 'Z',
    `fill="${fill}" stroke="${stroke}" stroke-width="${w}" opacity="${a}" stroke-linejoin="round"`,
  )
function gradient(id: string, colors: string[], x1 = 0, y1 = 0, x2 = 1, y2 = 1) {
  return `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${colors.map((c, i) => `<stop offset="${i / (colors.length - 1)}" stop-color="${c}"/>`).join('')}</linearGradient>`
}
const halo = (id: string, color: string) =>
  `<radialGradient id="${id}"><stop stop-color="${color}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`
const glow = (x: number, y: number, rx: number, ry: number, id: string, opacity: number) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="url(#${id})" opacity="${opacity}"/>`
const plate = (x: number, y: number, w: number, h: number) =>
  `M${point(x - w, y)}L${point(x, y - h)} ${point(x + w, y)} ${point(x, y + h)}`
const dw = 222,
  dh = 110,
  X = 382,
  top = 200,
  base = 404
const defs = [
  gradient('silicon', ['#0b2449', '#153564', '#091c3a', '#163660', '#061126']),
  gradient(
    'edge',
    ['#0582d8', '#091c64', '#1758cb', '#69bfff', '#174bb9', '#102a68', '#091b49', '#438dec'],
    0,
    0,
    1,
    0,
  ),
  gradient('slab', ['#43649e', '#0e2045', '#102441', '#061326', '#162b4e', '#0b1b36', '#314b80'], 0, 0, 1, 0),
  gradient('surface', ['#216ff1', '#5fcbff', '#338aff', '#154bcb', '#4fc7ff']),
  gradient('left', ['#0658da', '#163bb5', '#12246e'], 0, 0, 0.2, 1),
  gradient('right', ['#36afff', '#1356dc', '#153fb9'], 0, 0, 1, 0.4),
  gradient('border', ['#266ce1', '#83d2ff', '#2055b7', '#63bfff', '#2353b7']),
  gradient('jadeL', ['#48ffe1', '#04d4b0', '#008a83', '#0bc4be'], 0, 0, 0.25, 1),
  gradient('jadeR', ['#60ffde', '#00d5b3', '#077569', '#2af1cf'], 0, 0, 0.8, 1),
  gradient('jade', ['#43ffd7', '#a9fff2', '#60ffde', '#0acda4'], 0.1, 0.4, 0.9, 0.6),
  halo('blue', '#0051ff'),
  halo('ice', '#5adfff'),
  halo('mint', '#06ffcf'),
  halo('white', '#ffffff'),
].join('')
let seed = 379123
function rng() {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647
}
function grid(y: number, n: number, width: number, height: number, color: string, alpha: number) {
  let d = ''
  for (let i = 0; i <= n; i++) {
    const x = (width * i) / n,
      t = (height * i) / n
    d += `M${point(X - x, y - height + t)}l${width},${height}M${point(X + x, y - height + t)}l-${width},${height}`
  }
  return line(d, color, 0.8, alpha)
}
function block(r: number, h: number, mint = false) {
  const t = r * 0.5
  const border = mint ? '#84ffec' : '#55a8ff'
  const L = `M-${r},0L0,${t}v${h}L-${r},${h}`,
    R = `M${r},0L0,${t}v${h}L${r},${h}`
  let s =
    poly(L, mint ? 'url(#jadeL)' : 'url(#left)', border, 0.65) +
    poly(R, mint ? 'url(#jadeR)' : 'url(#right)', border, 0.65)
  s += poly(plate(0, 0, r, t), mint ? 'url(#jade)' : 'url(#surface)', mint ? '#d5fff9' : '#99e6ff', 0.85)
  if (mint) {
    s += line(plate(0, 0, r - 4, t - 2) + 'Z', '#f2ffff', 1, 0.75)
    s += line(`M0,${t + 1}v${h - 2}M-${r},0l${r},${t} ${r},-${t}`, 'white', 1.6, 0.95)
    s += poly(`M-${r - 4},5L-4,${t + 2}v${h - 8}L-${r - 4},${h - 4}`, '#0dddbd', '#9dfff2', 0.8, 0.48)
    for (let i = 0; i < 40; i++) {
      const x = (rng() - 0.5) * (r - 2) * 2
      s += `<circle cx="${x}" cy="${t - Math.abs(x) * 0.5 + 2 + rng() * (h - 4)}" r="${rng() * 0.94}" fill="white" opacity=".58"/>`
    }
    s += glow(-r * 0.6, 0, r * 0.7, t * 0.85, 'white', 0.78) + glow(0, t, r * 0.3, h * 0.33, 'white', 0.95)
  }
  return s
}
const iso = (i: number, j: number, y: number, size: number) =>
  [X + (i - j) * size, y + (i + j) * size * 0.5] as const
export function planes() {
  seed = 379123
  let floor = glow(X, base, dw + 106, dh + 67, 'blue', 0.47)
  const wide = dw + 9,
    deep = dh + 5
  const side = (y: number, h: number) =>
    `M${X - wide} ${y}l${wide} ${deep} ${wide} -${deep}v${h}l-${wide} ${deep} -${wide} -${deep}Z`
  floor += poly(side(base + 6, 20), 'url(#slab)', '#4669ab')
  floor += poly(side(base + 5, 6), 'url(#edge)', '#2078f7')
  floor += poly(side(base, 5), 'url(#slab)', '#5784cc')
  for (let i = 1; i < 61; i++) {
    const x = (wide * i) / 61,
      dy = (deep * i) / 61
    for (const k of [1, -1])
      floor += line(
        `M${point(X + k * x, base + deep - dy + 14)}v8`,
        i % 4 === 0 ? '#3d8aff' : '#030c1e',
        2,
        0.8,
      )
  }
  floor += poly(plate(X, base, wide, deep), 'url(#silicon)', 'url(#border)', 1.4)
  floor += poly(plate(X, base, dw - 3, dh - 1), '#081728', '#6a9ada', 0.8)
  floor += grid(base, 16, dw - 4, dh - 2, '#4787c7', 0.38)
  for (let i = -7; i <= 7; i++)
    for (let j = -7; j <= 7; j++) {
      const [x, y] = iso(i, j, base, 13.5)
      floor += poly(plate(x, y, 1.6, 0.8), rng() < 0.1 ? '#6edfff' : '#346390')
      if (rng() < 0.17) floor += poly(plate(x + 13.5, y, 12.5, 6.1), '#1142af', '#4089d3', 0.5, 0.4)
    }
  for (let i = -9; i <= 9; i++) {
    const k = i * 9
    for (const sign of [-1, 1]) {
      const p = `M${point(X + sign * (38 + k), base + 50 - k / 2)}l${sign * 37},18.5 ${sign * 14},-7 ${sign * 20},10`
      floor += line(p, '#3b97ef', 0.9, 0.53)
    }
  }
  floor += glow(X, base, 159, 75, 'mint', 0.53)
  let stream = ''
  for (let i = 0; i < 136; i++) {
    const [x, y] = iso((rng() - 0.5) * 12, (rng() - 0.5) * 12, base, 17.7)
    const l = (y - base) * 0.55 + 34 + rng() * 125
    const c = rng() < 0.36 ? '#25e4ff' : '#438cff'
    stream += line(`M${point(x, y)}v-${l.toFixed(1)}`, c, 0.62, 0.12 + rng() * 0.5)
    stream += line(`M${point(x, y - rng() * l)}v-${(2 + rng() * 22).toFixed(1)}`, c, 0.97, 0.58)
    if (rng() < 0.46) stream += glow(x, y, 4, 2, 'ice', 0.95)
  }
  let retained = ''
  for (const [x, y] of [
    [X - 50, base - 71],
    [X + 47, base - 47],
  ] as const) {
    retained += glow(x, y + 20, 111, 96, 'mint', 0.6) + glow(x, y + 59, 60, 26, 'mint', 0.9)
    retained += `<g transform="translate(${x} ${y})">${block(36, 41, true)}</g>`
  }
  const voxels = `<defs><g id="bit">${block(17.1, 21)}</g></defs>`
  let slab = voxels + glow(X, top + 10, dw + 100, dh + 103, 'blue', 0.8)
  slab += poly(plate(X, top + 24, dw, dh), '#071b61', '#3495ff', 1, 0.49)
  slab += grid(top + 24, 12, dw, dh, '#337bfe', 0.64)
  for (let depth = 0; depth <= 22; depth++)
    for (let i = 0; i < 12; i++) {
      const j = depth - i
      if (j < 0 || j > 11) continue
      const [x, y] = iso(i - 5.5, j - 5.5, top, 18.5)
      const edge = Math.max(Math.abs(x - X) / dw, (top - y) / dh)
      const v = rng()
      if (edge > 0.52 && v < 0.29) continue
      const rise = (edge > 0.42 && v > 0.5 ? rng() ** 2 * 75 : 0) + (v < 0.25 ? 5 : 0)
      slab += `<g transform="translate(${point(x, y - rise)})"><use href="#bit"/>`
      if (v < 0.8)
        slab += poly(plate(0, 0, 16.7, 8.35), v < 0.34 ? '#8cf4ff' : '#061fb8', 'none', 0, 0.2 + rng() * 0.54)
      if (v < 0.16) slab += glow(0, 0, 30, 21, 'ice', 0.9) + line(plate(0, 0, 17, 8.5) + 'Z', '#d6ffff', 1)
      slab += '</g>'
    }
  let bits = voxels
  for (let i = 0; i < 390; i++) {
    const side = rng() < 0.5 ? -1 : 1
    const offset = Math.pow(rng(), 0.66)
    const x = X + side * (64 + offset * 232 * rng() ** 0.32)
    const y = top - 25 + (rng() - 0.5) * (196 + 88 * offset)
    const size = (0.045 + rng() ** 3 * 0.72) * (1 - offset * 0.55)
    bits += `<use href="#bit" transform="translate(${point(x, y)}) scale(${size.toFixed(2)})" opacity="${(0.34 + rng() * 0.66).toFixed(2)}"/>`
    if (rng() < 0.17) bits += glow(x, y, 6, 6, 'ice', 0.45)
  }
  return { floor, stream, retained, slab, bits }
}
const svg = (content: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="760" height="580" viewBox="0 0 760 580"><defs>${defs}</defs>${content.replaceAll('<use href', '<use xlink:href')}</svg>`

export function iconBody() {
  const source = readFileSync('public/favicon.svg', 'utf8')
  const body = source.match(/<svg[^>]*viewBox="0 0 64 64"[^>]*>([\s\S]*)<\/svg>/)?.[1]
  if (!body) throw Error('Expected the Duoryn icon on a 64 by 64 canvas')
  return body.trim()
}

export function draw() {
  const art = planes()
  for (const [name, content] of Object.entries(art))
    writeFileSync(`public/generated/${name}.svg`, svg(content))
}

// The link previews reuse the homepage's isometric board and colour palette.
export function previewArt(route: Route) {
  const art = planes()
  if (route === '/') {
    const voxel = '<defs><g id="bit">' + block(17.1, 21) + '</g></defs>'
    return svg(voxel + Object.values(art).join('').replaceAll(voxel, ''))
  }
  const layer = (x: number, y: number, body: string) => `<g transform="translate(${x} ${y})">${body}</g>`
  const cube = (x: number, y: number, size: number, h: number, mint = false) =>
    glow(x, y + h / 2, size * 2.1, Math.min(size + h, y + h / 2), mint ? 'mint' : 'blue', 0.72) +
    layer(x, y, block(size, h, mint))
  let scene = glow(X, 243, 312, 265, 'blue', 0.48) + art.floor + art.stream
  switch (route) {
    case '/brand': {
      const icon = iconBody()
      scene += glow(X, 188, 260, 212, 'mint', 0.62)
      scene += `<g transform="translate(238 56) scale(4.5)">${icon}</g>`
      break
    }
    case '/benchmarks':
    case '/get-started': {
      const stairs = route === '/get-started'
      const sizes = stairs ? [44, 92, 140, 188] : [94, 180, 120, 218, 170]
      sizes.forEach((h, i) => {
        const x = X + (i - (sizes.length - 1) / 2) * 78
        const y = 369 - h - (stairs ? i * 12 : 0)
        scene += cube(x, y, 37, h, stairs ? false : i === 3)
        if (stairs && i === sizes.length - 1) scene += cube(x, y - 67, 29, 32, true)
      })
      break
    }
    case '/docs/learn': {
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 3; j++) {
          const h = 36 + 22 * (2 - i)
          scene += cube(X + (i - j) * 94, 202 + (i + j) * 48 - h, 44, h, i === 1 && j === 1)
        }
      break
    }
    case '/examples': {
      for (let i = 0; i < 6; i++) {
        const angle = (Math.PI * i) / 3
        const x = X + 154 * Math.cos(angle)
        const y = 240 + 159 * Math.sin(angle)
        scene += cube(x, y, 45, 49)
      }
      scene += cube(X, 215, 64, 70, true)
      break
    }
    case '/docs/service': {
      // One process for each request. They share nothing.
      for (let i = 0; i < 4; i++) {
        const along = i - 1.5
        scene += cube(X + along * 96, 222 + along * 48, 47, 66, i === 2)
      }
      break
    }
    case '/compare':
    case '/compare/mistakes': {
      const heights = [54, 138, 176, 222]
      heights.forEach((h, i) => {
        scene += cube(X + (i - 1.5) * 92, 372 - h, 42, h, i === 0)
      })
      break
    }
    case '/docs':
    case '/docs/overview':
    case '/docs/one-page':
    case '/docs/language':
    case '/docs/errors':
    case '/docs/memory':
    case '/docs/architecture':
    case '/docs/services':
    case '/docs/production':
    case '/docs/versions':
    default: {
      // The glowing page moves down the stack from guide to guide.
      const pages = 3
      const place = guideKeys.findIndex((key) => route === guidePath(key))
      const lit = place < 0 ? pages - 1 : (pages * 9 - 1 - place) % pages
      for (let i = 0; i < pages; i++) {
        const y = 295 - i * 81
        scene += cube(X, y, 166, 19, i === lit)
      }
      for (let i = 0; i < 5; i++) {
        const x = X - 11 - i * 20
        scene += line(`M${x},${87 + i * 10}l${i === 4 ? '58,29' : '101,50.5'}`, '#073b59', 6)
      }
      break
    }
    case '/playground':
      scene += `<g transform="translate(209 96) skewY(-6)">
        <rect x="-7" y="6" width="350" height="243" rx="22" fill="url(#edge)" stroke="#438fff" stroke-width="3"/>
        <rect width="350" height="243" rx="22" fill="url(#silicon)" stroke="url(#border)" stroke-width="4"/>
        <path d="M1 51h348" stroke="#559bff" stroke-width="2"/>
        <circle cx="32" cy="26" r="7" fill="#4cfbd7"/><circle cx="56" cy="26" r="7" fill="#5cafff"/><circle cx="80" cy="26" r="7" fill="#3981ff"/>
        <path d="M72 100l61 45-61 45M167 190h111" stroke="#5effda" fill="none" stroke-linejoin="round" stroke-width="18"/>
      </g>`
      break
    case '/ai': {
      const nodes = [
        [X, 212],
        [X, 76],
        [X - 139, 134],
        [X + 139, 134],
        [X - 139, 280],
        [X + 139, 280],
        [X, 350],
      ] as const
      for (const [a, b] of [
        [1, 2],
        [1, 3],
        [2, 4],
        [3, 5],
        [4, 6],
        [5, 6],
        [0, 1],
        [0, 2],
        [0, 3],
        [0, 4],
        [0, 5],
        [0, 6],
      ] as const)
        scene += line(
          `M${point(nodes[a][0], nodes[a][1])}L${point(nodes[b][0], nodes[b][1])}`,
          '#5af9ef',
          4,
          0.88,
        )
      nodes.forEach(([x, y], i) => {
        const radius = i === 0 ? 49 : 29
        scene += cube(x, y - radius / 2, radius, radius, i === 0)
      })
      break
    }
  }
  return svg(scene)
}
