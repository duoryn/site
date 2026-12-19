import '../../styles/brand.css'
import { For } from 'fyrqo'
import { download, moon, sun, rotateCcw, scan, type IconData } from '@prismora/icons'
import { Icon } from '../../components/Common'
import { BrandControls } from '../../components/BrandControls'
import { assets, brandPath, maxSide, sizes, surfaces } from '../../lib/brand'
import { metadata } from '../../lib/site'

export const head = metadata(
  '/brand',
  'Duoryn brand assets — Download the logo and icon',
  'Download the Duoryn logo and icon as SVG or PNG. Preview light, dark and monochrome versions with a transparent or solid background at your chosen size.',
)

function Choices(p: { title: string; name: string; options: [string, string, IconData?][] }) {
  return (
    <fieldset class="asset-options">
      <legend>{p.title}</legend>
      <div>
        <For each={p.options}>
          {([value, text, icon], index) => (
            <label>
              <input type="radio" name={p.name} value={value} checked={index === 0} />
              <span>
                {icon && <Icon i={icon} />}
                {text}
              </span>
            </label>
          )}
        </For>
      </div>
    </fieldset>
  )
}

function Dimension(p: { name: 'width' | 'height'; text: string }) {
  return (
    <label class="dimension">
      {p.text}
      <span>
        <input
          name={p.name}
          type="number"
          inputmode="numeric"
          step="1"
          min="1"
          max={String(maxSide)}
          required
          value={String(sizes.logo[p.name])}
          aria-invalid="false"
          aria-describedby="size-hint"
        />
        <span aria-hidden="true">px</span>
      </span>
    </label>
  )
}

export default function Brand() {
  return (
    <div class="wrap inner brand-page">
      <div class="intro">
        <h1>Brand assets</h1>
        <p class="lead">Download the Duoryn logo or icon for your app, website or presentation.</p>
      </div>
      <div class="asset-editor box">
        <figure class="asset-preview" data-surface="dark">
          <div class="asset-heading">
            <span>
              <Icon i={scan} />
              Preview
            </span>
            <button class="mini" type="reset" form="asset-form">
              <Icon i={rotateCcw} />
              Reset
            </button>
          </div>
          <div class="asset-stage">
            <div class="asset-frame">
              <img
                alt="Duoryn logo for dark backgrounds"
                src={brandPath('logo', 'dark') + '.svg'}
                id="asset-image"
              />
            </div>
          </div>
          <figcaption>
            <span id="asset-info">Logo · Transparent</span>
            <span id="asset-size">1200 × 320 px · 15:4</span>
          </figcaption>
        </figure>
        <form id="asset-form" action="/brand" autocomplete="off" aria-label="Customize your download">
          <div class="asset-pair">
            <Choices
              name="asset"
              title="Asset"
              options={[
                ['logo', 'Logo'],
                ['icon', 'Icon'],
              ]}
            />
            <Choices
              name="surface"
              title="For use on"
              options={[
                ['dark', 'Dark', moon],
                ['light', 'Light', sun],
              ]}
            />
          </div>
          <div class="asset-switches">
            <label class="pm-check-label">
              <input class="pm-checkbox" type="checkbox" name="mono" />
              <span>Monochrome</span>
            </label>
            <label class="pm-check-label">
              <input class="pm-checkbox" type="checkbox" name="transparent" checked />
              <span>Transparent background</span>
            </label>
          </div>
          <Choices
            name="ratio"
            title="Aspect ratio"
            options={[
              ['original', 'Original'],
              ['1:1', '1:1'],
              ['16:9', '16:9'],
              ['4:5', '4:5'],
              ['custom', 'Custom'],
            ]}
          />
          <div class="asset-pair">
            <Dimension name="width" text="Width" />
            <Dimension name="height" text="Height" />
          </div>
          <div class="width-presets" role="group" aria-label="Width presets in pixels">
            <For each={[256, 512, 1024, 2048, 4096]}>
              {(value) => (
                <button type="button" data-width={String(value)}>
                  {value}
                </button>
              )}
            </For>
          </div>
          <p id="size-hint">
            Choose Custom to set each side from 1 to {maxSide} px. The artwork keeps its proportions.
          </p>
          <p id="asset-error" role="alert"></p>
          <div class="asset-buttons">
            <button class="pm-button btn primary" type="submit" name="format" value="svg" disabled>
              <Icon i={download} />
              Download SVG
            </button>
            <button class="pm-button btn secondary" type="submit" name="format" value="png" disabled>
              <Icon i={download} />
              Download PNG
            </button>
          </div>
          <p id="asset-status" role="status"></p>
        </form>
      </div>
      <BrandControls client:load />
      <section class="asset-library" aria-labelledby="brand-files">
        <h2 id="brand-files">Quick downloads</h2>
        <p>These files have transparent backgrounds. Use SVG for scalable artwork or PNG for a fixed size.</p>
        <div class="asset-gallery">
          <For each={assets}>
            {(asset) => (
              <For each={surfaces}>
                {(surface) => {
                  const path = brandPath(asset, surface)
                  const name = (asset === 'logo' ? 'Logo' : 'Icon') + ' for ' + surface + ' backgrounds'
                  return (
                    <article class="box">
                      <div class="asset-thumbnail" data-surface={surface}>
                        <img
                          src={path + '.svg'}
                          alt=""
                          width={String(sizes[asset].width)}
                          height={String(sizes[asset].height)}
                        />
                      </div>
                      <h3>{name}</h3>
                      <p>
                        {sizes[asset].width} × {sizes[asset].height} px
                      </p>
                      <div class="asset-links">
                        <For each={['svg', 'png']}>
                          {(ext) => (
                            <a
                              class="inline-link"
                              href={path + '.' + ext}
                              download
                              aria-label={'Download ' + name + ' as ' + ext.toUpperCase()}
                            >
                              <Icon i={download} />
                              {ext.toUpperCase()}
                            </a>
                          )}
                        </For>
                      </div>
                    </article>
                  )
                }}
              </For>
            )}
          </For>
        </div>
      </section>
    </div>
  )
}
