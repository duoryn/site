# [Duoryn website](https://www.duoryn.com/)

The website and playground for the [Duoryn programming language](https://github.com/duoryn/duoryn). [Fyrqo 0.18.0](https://github.com/fyrqo/fyrqo/releases/tag/fyrqo%400.18.0) prerenders every page with its static adapter. [Prismora 0.12.9](https://github.com/axxra/prismora/releases/tag/v0.12.9) supplies the theme, the `pm-select` example picker with a mobile sheet, controls, icons and locally hosted fonts. The playground loads CodeMirror only on its own page.

## Start locally

Use Bun 1.4 or later. From a clean checkout, build and preview exactly the files that will be published.

```sh
git clone https://github.com/duoryn/site.git
cd site
bun install --frozen-lockfile --ignore-scripts
bun run build
bun run preview:static
```

Open the URL printed by Fyrqo. The static editor saves drafts in the browser and downloads `main.duo`. The site build uses locked packages and local release files. It needs no system fonts, native execution service or sibling checkout.

### Local console and OS support

Run `bun run preview` to build the separate local playground under `.runtime/site/static` and start [the local console](http://127.0.0.1:4080/playground). Set `PORT` to change the port. Use `bun run dev` for live changes. Both commands leave `dist/static` untouched.

The [current native build](https://github.com/duoryn/duoryn#os-support) supports Linux x86-64 with 4 KiB pages. The local execution service also needs Bubblewrap at `/usr/bin/bwrap`, util-linux `prlimit` at `/usr/bin/prlimit`, and support for unprivileged user namespaces and seccomp.

## Cloudflare Pages

Connect [duoryn/site](https://github.com/duoryn/site) to Pages using Git integration. Set these values for production and preview builds.

| Setting | Value |
| --- | --- |
| Production branch | `main` |
| Framework preset | None |
| Root directory | Leave blank to use the repository root |
| Build command | `bun install --frozen-lockfile --ignore-scripts && bun run build` |
| Build output directory | `dist/static` |
| `BUN_VERSION` | `1.4.5` |
| `SKIP_DEPENDENCY_INSTALL` | `1` |
| Production custom domain | `www.duoryn.com` |

The command installs locked dependencies explicitly. Publish only `dist/static`. The same `bun run build` works on a local machine and on Pages. It generates static HTML, assets, downloads, headers and a custom 404 page. The public bundle excludes the local execution endpoint. No Cloudflare adapter, Worker or Pages Function is required.

See the Cloudflare guides for [build settings](https://developers.cloudflare.com/pages/configuration/build-configuration/), [build variables](https://developers.cloudflare.com/pages/configuration/build-image/) and [custom domains](https://developers.cloudflare.com/pages/configuration/custom-domains/).

## Search and link previews

Each route has a unique title, description, canonical URL, JSON-LD, Open Graph and X card metadata. Fyrqo uses [the card template](src/og.tsx), [Duoryn illustrations](scripts/art.ts) and a local Space Grotesk font to generate eight 1200 × 630 PNGs under `dist/static/og/`. The homepage card is `/og/index.png`. The build checks the image bytes and dimensions, sitemap, robots directives and links. The 404 page is excluded from the sitemap and marked `noindex`.

## Explore locally

| Route | Contents |
| --- | --- |
| `/` | Interactive memory walkthrough, five-language comparison, feature diagrams and example code |
| `/get-started` | OS support, download, digest, setup commands and first project |
| `/docs` | Illustrated overview, language, memory and compiler guides |
| `/examples` | Seven verified programs with source, downloads and output |
| `/playground` | Editor, saved drafts and source downloads. The local console adds input, diagnostics and memory explanations |
| `/benchmarks` | Interactive charts, the five programs’ buffer operations, raw measurements and methodology |
| `/ai` | Assistant prompt, versioned context, metadata and compiler output |
| `/brand` | Logo and icon downloads with custom themes, dimensions and aspect ratios |

Open `/playground?example=future` to start with the memory example. **Reset** restores the selected example. Each example has a separate draft in browser storage. **Ctrl+Enter** or **⌘+Enter** downloads the program on the static site. In the local console the shortcut runs the program with the supplied standard input. Select **Check** to validate a program or **Explain** to inspect its memory decisions. Only Run, Check and Explain send source to the loopback service.

## Brand assets

Open [Brand assets](https://www.duoryn.com/brand) from the footer. Choose the logo or icon, select the surface it will appear on and choose full color or monochrome. The preview shows transparent areas with a checkerboard. Turn off **Transparent background** to include the selected surface in the file.

Preset ratios link width and height to the nearest pixel. **Custom** lets you set each dimension independently from 1 to 8,192 pixels. The artwork stays centered and keeps its proportions. PNG exports are limited to 16,777,216 pixels to bound browser memory use. SVG exports keep the vector artwork at any zoom.

The build generates transparent SVG and PNG files for both surfaces from [the icon](public/favicon.svg) and the outlined Space Grotesk wordmark. The eight direct links under **Quick downloads** work without JavaScript. Custom exports run entirely in the browser.

## Reading the illustrations

[How Duoryn works](https://www.duoryn.com/docs#overview) starts with four possible reads of the same packet. It shows process memory across three releases, page isolation, five ways to release a buffer and the path from source to executable. The diagrams work without client JavaScript. The build combines [the guide text](docs/overview.md) with the pinned compiler example and measurement records. It publishes a [Markdown edition](https://www.duoryn.com/docs/overview.md) with equivalent tables and includes it in the AI reference. The release archive stays unchanged.

The homepage checksum example keeps just the two bytes that the program reads later. The [next read controls](https://www.duoryn.com/#reads) compare this with a length check, a single fixed read and a variable index. The four programs and their measured outputs live in [examples.json](release/examples.json).

The separate [buffer comparison](https://www.duoryn.com/benchmarks#comparison) follows the same task in Duoryn, C, C++, Rust and Zig. All five programs explicitly save a 16-byte prefix before looping over a 64 MiB buffer. Choose Fill, Copy, Read or Release to inspect each operation. Animation timing and block sizes are illustrative. The charts use the measurements in [results.json](release/results.json). Switch between runtime, peak resident memory, build time and executable size.

The diagrams for snapshots, return contracts, lists and results, and AI inference link to the corresponding editable programs. Reduced motion keeps the step controls and disables autoplay.

## How local execution works

The site starts a local, same-origin `POST /api/run` endpoint. The body contains `source` and `input` strings and a `mode` of `run`, `check` or `explain`. Its response contains `stdout`, `stderr`, `exitCode`, `reason` and elapsed milliseconds (`elapsed`). HTTP errors return an `error` string. The compiler reads a temporary main.duo. Run compiles to an ELF in a private output directory. A second sandbox receives just that program. Check and Explain run only the isolated compiler. The server removes the per-request directory when finished.

Each phase has its own namespaces, seccomp allowlist, file descriptor limit, 256 MiB address space, three CPU seconds and four seconds of wall time. Requests accept up to 32 KiB of source and 8 KiB of standard input. The runner captures up to 64 KiB of output and allows two simultaneous requests. File and network applications and process-based parallelism require a separate installation. The runner fails closed if the local sandbox cannot start.

The preview server binds to loopback. Keep this service local. Public execution would require a browser target for the compiler and runtime or a separately reviewed execution service.

## Verify

```sh
bun run check:format
bun run verify
```

Verification covers type checking, both builds, prerendered content with JavaScript disabled, metadata, links, checksums, the native examples, isolation limits, three compiler rebuilds, 100,000 randomized cases, installation and rollback from the served tarball, browser interactions, mobile layouts and axe accessibility checks. Browser checks use installed Google Chrome (`CHROME_PATH` overrides the default), Firefox and WebKit from Playwright. Browser screenshots go to the ignored `reports/` directory.

For the optional local mobile Lighthouse audit, install the isolated audit tools first. These tools use their own Node executable.

```sh
bun install --cwd scripts/audit --frozen-lockfile --ignore-scripts
bun run audit:home
```

Scores below 95 fail the audit. View `reports/lighthouse.html` for details. Local lab scores vary with the machine and load.

## Refresh content

The [benchmark repository](https://github.com/duoryn/benchmarks) contains the comparison programs, runner and individual samples. Keep `benchmarkSource` in [the site configuration](src/lib/site.ts) pinned to the same revision as the published results.

Normal builds use the checked-in snapshot under `release/`. No sibling checkout is required. To refresh it from the local language and measurement workspaces, run `bun run sync:release`. Optional arguments give the Duoryn root and the benchmark directory containing the three benchmark JSON files and `buffer/main.duo`. The command checks pinned digests, executes the trusted release examples and checks the Duoryn buffer trace in a temporary directory. Comparison implementations stay in their own workspace.

For a new release, review the compiler and archive hashes in `scripts/release.ts`, the expected memory decisions, platform, example selection and benchmark methodology together. Regenerate the snapshot and run verification before changing the release status. Generated content includes `/llms.txt`, `/llms-full.txt`, `/duoryn.json`, Markdown, source files, benchmark JSON, structured metadata, social artwork and the sitemap. Canonical URLs point at the reserved domain. See [PENDING.md](PENDING.md) for online work.
