export const assets = ['logo', 'icon'] as const
export const surfaces = ['dark', 'light'] as const
export type Asset = (typeof assets)[number]
export type Surface = (typeof surfaces)[number]
export type Artwork = { dark: string; light: string; mono: string; lettering: string }
export type BrandOptions = {
  asset: Asset
  surface: Surface
  mono: boolean
  transparent: boolean
  width: number
  height: number
}

export const maxSide = 8192
export const maxPixels = 4096 * 4096
export const sizes = {
  logo: { width: 1200, height: 320 },
  icon: { width: 512, height: 512 },
}
export const brandFile = (asset: Asset, surface: Surface) => `duoryn-${asset}-on-${surface}`
export const brandPath = (asset: Asset, surface: Surface) => '/generated/brand/' + brandFile(asset, surface)

export function aspect(width: number, height: number) {
  let a = width,
    b = height
  while (b) [a, b] = [b, a % b]
  return width / a + ':' + height / a
}

// Keep the artwork proportional even when the user picks a different canvas shape.
export function brandSvg(art: Artwork, options: BrandOptions) {
  const { asset, surface, mono, transparent, width, height } = options
  if (![width, height].every((n) => Number.isInteger(n) && n > 0 && n <= maxSide))
    throw RangeError('Invalid image dimensions')
  const color = surface === 'dark' ? '#f6f9ff' : '#101a2b'
  const paper = surface === 'dark' ? '#080c14' : '#f7fafc'
  const originalWidth = asset === 'logo' ? 240 : 64
  const scale = Math.min(width / originalWidth, height / 64)
  const x = (width - originalWidth * scale) / 2
  const y = (height - 64 * scale) / 2
  const background = transparent ? '' : `<rect width="${width}" height="${height}" fill="${paper}"/>`
  const type = asset === 'logo' ? `<path transform="translate(77 -2)" d="${art.lettering}"/>` : ''
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
<title>Duoryn ${asset}</title>${background}
<g transform="translate(${x} ${y}) scale(${scale})" fill="${color}">${mono ? art.mono : art[surface]}${type}</g>
</svg>`
}
