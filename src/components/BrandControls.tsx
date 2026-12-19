import { onMount } from 'fyrqo'
import art from '../generated/brand.json'
import {
  aspect,
  brandFile,
  brandSvg,
  maxPixels,
  maxSide,
  sizes,
  type Asset,
  type BrandOptions,
  type Surface,
} from '../lib/brand'

const imageUrl = (svg: string) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)

async function png(svg: string, width: number, height: number) {
  const image = new Image()
  image.src = imageUrl(svg)
  await image.decode()
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  try {
    const context = canvas.getContext('2d')
    if (!context) throw Error('Canvas unavailable')
    context.drawImage(image, 0, 0, width, height)
    const file = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
    if (!file) throw Error('Image encoding failed')
    return file
  } finally {
    canvas.width = canvas.height = 0
  }
}

export function BrandControls() {
  onMount(() => {
    const form = document.querySelector<HTMLFormElement>('#asset-form')!
    const field = (name: string) => form.querySelector<HTMLInputElement>(`input[name="${name}"]`)!
    const choice = (name: string) =>
      form.querySelector<HTMLInputElement>(`input[name="${name}"]:checked`)!.value
    const width = field('width')
    const height = field('height')
    const image = document.querySelector<HTMLImageElement>('#asset-image')!
    const preview = document.querySelector<HTMLElement>('.asset-preview')!
    const info = document.querySelector<HTMLElement>('#asset-info')!
    const dimensions = document.querySelector<HTMLElement>('#asset-size')!
    const status = document.querySelector<HTMLElement>('#asset-status')!
    const error = document.querySelector<HTMLElement>('#asset-error')!
    const buttons = form.querySelectorAll<HTMLButtonElement>('button[type="submit"]')
    const controller = new AbortController()
    const { signal } = controller

    function options(): BrandOptions {
      return {
        asset: choice('asset') as Asset,
        surface: choice('surface') as Surface,
        mono: field('mono').checked,
        transparent: field('transparent').checked,
        width: width.valueAsNumber,
        height: height.valueAsNumber,
      }
    }
    function validate(show: boolean) {
      let invalid = false
      for (const input of [width, height]) {
        const bad = !input.validity.valid && (show || input.getAttribute('aria-invalid') === 'true')
        input.setAttribute('aria-invalid', String(bad))
        input.setAttribute('aria-describedby', bad ? 'size-hint asset-error' : 'size-hint')
        invalid ||= bad
      }
      error.textContent = invalid
        ? `Enter whole numbers from 1 to ${maxSide} pixels for both dimensions.`
        : ''
    }
    function render() {
      status.textContent = ''
      validate(false)
      if (!width.validity.valid || !height.validity.valid) return
      const size = options()
      const name = size.asset === 'logo' ? 'Logo' : 'Icon'
      preview.dataset.surface = size.surface
      preview.style.setProperty('--ratio', String(size.width / size.height))
      image.src = imageUrl(brandSvg(art, size))
      image.alt = `Duoryn ${size.mono ? 'monochrome ' : ''}${size.asset} for ${size.surface} backgrounds`
      info.textContent = name + ' · ' + (size.transparent ? 'Transparent' : 'Solid')
      dimensions.textContent = `${size.width} × ${size.height} px · ${aspect(size.width, size.height)}`
    }
    function resize(changed: HTMLInputElement) {
      const ratio = choice('ratio')
      const initial = sizes[options().asset]
      if (changed.name === 'asset' && ratio === 'original') {
        width.valueAsNumber = initial.width
        height.valueAsNumber = initial.height
      } else if (ratio !== 'custom' && ['width', 'height', 'ratio'].includes(changed.name)) {
        const [w, h] = ratio === 'original' ? [initial.width, initial.height] : ratio.split(':').map(Number)
        const fromHeight = changed === height
        const input = fromHeight ? height : width
        if (input.validity.valid) {
          const other = fromHeight ? width : height
          other.valueAsNumber = Math.max(
            1,
            Math.round(input.valueAsNumber * (fromHeight ? w! / h! : h! / w!)),
          )
        }
      }
      render()
    }
    form.addEventListener('input', (event) => resize(event.target as HTMLInputElement), { signal })
    form.addEventListener(
      'focusout',
      (event) => {
        if (event.target === width || event.target === height) validate(true)
      },
      { signal },
    )
    form.addEventListener(
      'invalid',
      (event) => {
        event.preventDefault()
        validate(true)
        if (event.target === form.querySelector(':invalid')) (event.target as HTMLInputElement).focus()
      },
      { signal, capture: true },
    )
    // A user-initiated reset restores the form values after the event listeners return.
    form.addEventListener('reset', () => requestAnimationFrame(render), { signal })
    for (const button of form.querySelectorAll<HTMLButtonElement>('[data-width]')) {
      button.addEventListener(
        'click',
        () => {
          width.value = button.dataset.width!
          resize(width)
        },
        { signal },
      )
    }
    form.addEventListener(
      'submit',
      async (event) => {
        event.preventDefault()
        const size = options()
        const format = (event.submitter as HTMLButtonElement | null)?.value === 'png' ? 'png' : 'svg'
        if (format === 'png' && size.width * size.height > maxPixels) {
          error.textContent = 'PNG supports up to 16,777,216 pixels. Reduce the size or download an SVG.'
          return
        }
        error.textContent = ''
        buttons.forEach((b) => {
          b.disabled = true
        })
        status.textContent = 'Preparing ' + format.toUpperCase() + '…'
        try {
          const svg = brandSvg(art, size)
          const file =
            format === 'svg'
              ? new Blob([svg], { type: 'image/svg+xml;charset=utf-8' })
              : await png(svg, size.width, size.height)
          if (signal.aborted) return
          const link = document.createElement('a')
          const base = brandFile(size.asset, size.surface)
          link.download = `${base}${size.mono ? '-mono' : ''}${size.transparent ? '' : '-solid'}-${size.width}x${size.height}.${format}`
          link.href = URL.createObjectURL(file)
          link.click()
          setTimeout(() => URL.revokeObjectURL(link.href), 30000)
          status.textContent = `${format.toUpperCase()} download started · ${size.width} × ${size.height} px`
        } catch {
          status.textContent = ''
          error.textContent = 'Could not create the image. Try a smaller size or use a quick download.'
        } finally {
          buttons.forEach((b) => {
            b.disabled = false
          })
        }
      },
      { signal },
    )
    render()
    buttons.forEach((b) => {
      b.disabled = false
    })
    return () => controller.abort()
  })
  return null
}
