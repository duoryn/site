# [Duoryn website](https://www.duoryn.com/)

The website and playground for the [Duoryn programming language](https://github.com/duoryn/duoryn). [Fyrqo 0.25.2](https://github.com/fyrqo/fyrqo/releases/tag/fyrqo%400.25.2) prerenders every page with its static adapter. [Prismora 0.19.0](https://github.com/axxra/prismora/releases/tag/v0.19.0) supplies the theme, the `pm-select` example picker with a mobile sheet, controls, icons and locally hosted fonts. The playground loads CodeMirror only on its own page.

Fyrqo handles internal links with client navigation, hover prefetching and view transitions. Each route keeps its static HTML and loads its own styles. Learn and Docs share Prismora side navigation with a drawer on narrow screens. Reset uses a Prismora dialog whenever code or standard input has changed.

## Start locally

Use Bun 1.4.5 or later. From a clean checkout, build and preview exactly the files that will be published.

```sh
git clone https://github.com/duoryn/site.git
cd site
bun install --frozen-lockfile --ignore-scripts
bun run build
bun run preview:static
```

Open the URL printed by Fyrqo. The public [playground](https://www.duoryn.com/playground) runs Duoryn in your browser. Try the [fifteen lessons](https://www.duoryn.com/docs/learn) without installing the compiler. The site uses locked dependencies and the [GitHub release](https://github.com/duoryn/duoryn/releases/tag/v0.4.1). The first static build downloads the pinned playground bundle. Its compiler, examples and guides come from the same compiler tag. Static builds never download native installers. The console and native tests fetch the Linux archive separately. No sibling checkout is needed for the public build.

The build caches verified inputs in the ignored `.runtime/releases/` directory. For an offline build with dependencies installed, set `DUORYN_RELEASE_DIR` to a directory of downloaded release assets with their original filenames. Both paths check every package against [the pinned SHA-256 manifest](release/SHA256SUMS) before use. The explicit release download test always checks GitHub directly.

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

Each route has a unique title, description, canonical URL, JSON-LD, Open Graph and X card metadata. Fyrqo uses [the card template](src/og.tsx), [Duoryn illustrations](scripts/art.ts) and a local Space Grotesk font to generate nineteen 1200 × 630 PNGs under `dist/static/og/`. The homepage card is `/og/index.png`. The build checks the image bytes and dimensions, sitemap, robots directives and links. The 404 page is excluded from the sitemap and marked `noindex`.

## Explore locally

| Route | Contents |
| --- | --- |
| `/` | Key figures, a service with two requests, what becomes of mistakes, memory, features, speed and architecture |
| `/get-started` | OS support, downloads, digests, installation, first project, editor and portable edition |
| `/docs/learn` | Fifteen hands-on lessons with editable programs, expected results, exercises and hints |
| `/docs/service` | A small web service in seven steps, from an empty folder to systemd |
| `/docs` | Index of the lessons, the service and the nine guides, each on a page of its own under `/docs/` |
| `/docs/functions` | Every function, word and sign of the language, sorted by topic, each with its types, a complete example and the output |
| `/examples` | Ten verified programs with source, downloads and output |
| `/playground` | Editor, console input and output, diagnostics, memory explanations, drafts and source downloads |
| `/compare` | When to choose Duoryn, C, C++, Rust or Zig. Mistakes, architecture, memory, toolchain and what is missing |
| `/benchmarks` | Charts and tables for the web service, eight programs, 28 kinds of everyday work, typical work and builds, with the method |
| `/ai` | Assistant prompt, versioned context, metadata and real answers of the compiler |
| `/brand` | Logo and icon downloads with custom themes, dimensions and aspect ratios |

Open the [console input lesson](https://www.duoryn.com/docs/learn#input) and select **Open in playground**. Change the name in **Standard input**, then press **Run**, **Ctrl+Enter** or **⌘+Enter**. Select **Check** to validate a program or **Explain** to inspect memory decisions. **Stop** ends the current operation. Download `main.duo` from the editor toolbar. Each example has a separate draft in browser storage. **Reset** restores the selected example and its input.

The playground has two collections. **Examples** contains complete programs and **New program**. **Lessons** contains the fifteen numbered exercises. Switching collections restores the last selection and its input in this tab. Use **View lesson** to return to the guide at that exercise.

The [lesson source](src/lib/lessons.ts) supplies the guide, the playground, [Markdown](https://www.duoryn.com/docs/learn.md) and the AI reference. The guide stays readable with JavaScript disabled. Interactive editing and execution require JavaScript.

The line under the editor shows the line and column of the cursor. After an error the place is underlined, and **Go to line** puts the cursor there.

## Function reference and search

The topics are Markdown files in [docs/functions](docs/functions). The head of a file gives its title, group and summary. Every `###` is one entry: its purpose, `Words:` with other names that people search for, and programs with their output. The types come from the released compiler, so they are not written down twice.

An entry ends with its edge cases, one line of Duoryn each:

````text
```edges
let list = [3, 1]
> list[1]
> list[7]
# The first item has the index 0.
```
````

Lines in front of the first case belong to all of them. A second line of a case is indented by two spaces, and the last one is its value. `bun scripts/check-functions.ts --write TOPIC` runs each case with the released compiler and writes the result behind it: `=` for a value, `!` for the message of a program that stops, and `x` for one that the compiler does not accept. Never write a result by hand. Without `--write` the script compares them, also with what the playground does.

`bun run sync:functions` runs all programs with the released compiler and compares the outputs, notes which of them run in a browser, and fails when a public function has no entry. It writes [release/functions.json](release/functions.json). Run it after each release and after each change of a topic.

The search in the header opens with a click, `/` or **Ctrl+K**. It finds functions, words of other languages, headings of the guides and error codes. Its list is loaded with the first search, and nothing that somebody types leaves the browser.

## How browser execution works

1. The [compiler release workflow](https://github.com/duoryn/duoryn/blob/main/.github/workflows/release.yml) builds the WebAssembly compiler and includes the [portable translator and host](https://github.com/duoryn/duoryn/tree/main/portable) in a dedicated playground bundle. The site verifies that bundle, then packages the worker with the exact release inputs.
2. On Run, Check or Explain the browser loads a same-origin worker and the compiler. The compiler reads `main.duo` and the bundled standard library from memory. The public site sends neither source nor input to an execution service.
3. For Run, the worker translates the resulting program and executes it in a separate WebAssembly instance with console I/O. Check and Explain return compiler diagnostics directly. Closing the worker ends the operation, including an infinite loop.

The browser accepts 256 KiB of source, 8 KiB of input and 64 KiB of combined output. Linear memory is capped at 256 MiB per instance. Startup has a 20-second timeout, then compilation and execution share 10 seconds. The displayed time excludes worker startup and compiler download. Use the native installation for filesystem access, networking, parallel work or performance measurements. Browser memory counters describe Duoryn payloads. Releasing pages allows reuse within an instance and does not shrink its WebAssembly memory.

## Brand assets

Open [Brand assets](https://www.duoryn.com/brand) from the footer. Choose the logo or icon, select the surface it will appear on and choose full color or monochrome. The preview shows transparent areas with a checkerboard. Turn off **Transparent background** to include the selected surface in the file.

Preset ratios link width and height to the nearest pixel. **Custom** lets you set each dimension independently from 1 to 8,192 pixels. The artwork stays centered and keeps its proportions. PNG exports are limited to 16,777,216 pixels to bound browser memory use. SVG exports keep the vector artwork at any zoom.

The build generates transparent SVG and PNG files for both surfaces from [the icon](public/favicon.svg) and the outlined Space Grotesk wordmark. The eight direct links under **Quick downloads** work without JavaScript. Custom exports run entirely in the browser.

## Reading the illustrations

[How Duoryn works](https://www.duoryn.com/docs/overview) starts with four possible reads of the same packet. It shows process memory across three releases, page isolation, five ways to release a buffer and the path from source to executable. The diagrams work without client JavaScript. The build combines [the guide text](docs/overview.md) with the pinned compiler example and measurement records. It publishes a [Markdown edition](https://www.duoryn.com/docs/overview.md) with equivalent tables and includes it in the AI reference. The release archive stays unchanged.

The homepage checksum example keeps just the two bytes that the program reads later. The [next read controls](https://www.duoryn.com/#reads) compare this with a length check, a single fixed read and a variable index. The four programs and their measured outputs live in [examples.json](release/examples.json).

The [buffer comparison](https://www.duoryn.com/compare#memory) follows the same task in Duoryn, C, C++, Rust and Zig. All five programs explicitly save a 16-byte prefix before looping over a 64 MiB buffer. Choose Fill, Copy, Read or Release to inspect each operation. Animation timing and block sizes are illustrative.

The figures of the mistakes, the architecture and all charts are drawn from the measurements in [languages.json](release/languages.json). The words of the comparison come from `docs/comparison.md` of the release, so the site and the documentation of the compiler cannot differ.

The diagrams for snapshots, return contracts, lists and results, and AI inference link to the corresponding editable programs. Reduced motion keeps the step controls and disables autoplay.

## How local execution works

Only the native preview starts a local, same-origin `POST /api/run` endpoint. The body contains `source` and `input` strings and a `mode` of `run`, `check` or `explain`. Its response contains `stdout`, `stderr`, `exitCode`, `reason` and elapsed milliseconds (`elapsed`). HTTP errors return an `error` string. The compiler reads a temporary main.duo. Run compiles to an ELF in a private output directory. A second sandbox receives just that program. Check and Explain run only the isolated compiler. The server removes the per-request directory when finished.

Each phase has its own namespaces, seccomp allowlist, file descriptor limit, 256 MiB address space, three CPU seconds and four seconds of wall time. Requests accept up to 256 KiB of source and 8 KiB of standard input. The runner captures up to 64 KiB of output and allows two simultaneous requests. File and network applications and process-based parallelism require a separate installation. The runner fails closed if the local sandbox cannot start.

The preview server binds to loopback. Keep this service local. Only the browser-based playground is published to Pages.

## Verify

```sh
bun run check:format
bun run verify
```

Verification covers type checking, both builds, prerendered content with JavaScript disabled, metadata, links, checksums, all fifteen lessons in both consoles, byte-for-byte comparisons of the example builds, isolation limits, three compiler rebuilds, 100,000 randomized cases, installation and rollback from the GitHub release, browser interactions, mobile layouts and axe accessibility checks. Navigation checks cover all routes, repeat visits, browser history and draft restoration. Table checks catch split words, clipped scroll hints and incorrect stacking on narrow screens. Browser checks use installed Google Chrome (`CHROME_PATH` overrides the default), Firefox and WebKit from Playwright. Browser screenshots go to the ignored `reports/` directory.

For local compiler work, run `bun run content` and then `bun scripts/candidate.ts` with a sibling compiler checkout, or set `DUORYN` to a candidate executable. It compares native and translated compilation byte for byte, then compares program output.

For the optional local mobile Lighthouse audit, install the isolated audit tools first. These tools use their own Node executable.

```sh
bun install --cwd scripts/audit --frozen-lockfile --ignore-scripts
bun run audit:home
```

Scores below 95 fail the audit. View `reports/lighthouse.html` for details. Local lab scores vary with the machine and load.

## Refresh content

The [benchmark repository](https://github.com/duoryn/benchmarks) contains the comparison programs, runner and individual samples. `python3 -B scripts/mistakes.py BENCHMARKS` records the programs with one mistake each and what every compiler says about them in `release/mistakes.json`. The result of the day under load stands in [docs/load-test.md](docs/load-test.md) and appears on the page about production readiness. Keep `benchmarkSource` in [the site configuration](src/lib/site.ts) pinned to the same revision as the published results.

Release packages are built and distributed only by [duoryn/duoryn on GitHub](https://github.com/duoryn/duoryn/releases). Never commit an installer or copy it into the public site. The lessons once stood at `/learn`. [The Pages redirects](public/_redirects) lead old links to `/docs/learn`.

For a version change, review the release, then update `version` and `compilerHash` in `scripts/release.ts` and pin the reviewed `SHA256SUMS` in `release/`. Check the platform names, example selection and benchmark methodology. Refresh the examples and measurements with `bun run sync:release` on Linux x86-64. The optional first argument names the measurements, which otherwise come from `results.json` of a sibling checkout of the benchmark repository. The command checks the package, copies the measurements and runs trusted examples in a temporary directory. Run `bun run verify` before deploying.

Generated content includes the Markdown guides, machine-readable release metadata, benchmark data, previews and sitemap. See [PENDING.md](PENDING.md) for online work.
