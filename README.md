# [Duoryn website](https://www.duoryn.com/)

The website and local playground for the [Duoryn programming language](https://github.com/duoryn/duoryn). [Fyrqo 0.17.5](https://github.com/fyrqo/fyrqo) prerenders the site. [Prismora 0.12.8](https://github.com/axxra/prismora) supplies the theme, the `pm-select` example picker with a mobile sheet, controls, icons and locally hosted fonts. The playground loads CodeMirror only on its own page. The pinned archive supplies Duoryn's native compiler and runtime.

## Start locally

Use Linux x86-64 and Bun 1.4 or later. The local execution service depends on Bubblewrap at `/usr/bin/bwrap`, util-linux `prlimit` at `/usr/bin/prlimit`, and support for unprivileged user namespaces and seccomp. The static build uses the checked-in social card. To regenerate that image, install Ubuntu's `fonts-dejavu-core` package and run `bun scripts/art.ts`.

```sh
git clone https://github.com/duoryn/site.git
cd site
bun install --frozen-lockfile --ignore-scripts
bun run build
bun run preview
```

Open [the local homepage](http://127.0.0.1:4080/) or [the playground](http://127.0.0.1:4080/playground). Set `PORT` to change the local port. Restart preview after rebuilding. Use `bun run dev` for the Fyrqo development server with live changes and the same local runner. Add `--offline` to the install command to require a populated Bun cache. The site build reads local files only.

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

The build command installs the locked dependencies explicitly. Cloudflare sets `CF_PAGES=1`. Reproduce the Pages export locally with `CF_PAGES=1 bun run build` after installation. The export includes the site, downloads, metadata, headers and a custom 404 page. The browser editor saves drafts and downloads `main.duo`. Compile and run the file on Linux or use the local playground for an integrated console. The Pages build keeps the execution service and its working files out of the static directory.

See the Cloudflare guides for [build settings](https://developers.cloudflare.com/pages/configuration/build-configuration/), [build variables](https://developers.cloudflare.com/pages/configuration/build-image/) and [custom domains](https://developers.cloudflare.com/pages/configuration/custom-domains/).

## Explore locally

| Route | Contents |
| --- | --- |
| `/` | Illustrated memory walkthrough with a replay control, interactive code and measured performance |
| `/get-started` | Pinned Linux download, digest, setup commands and first project |
| `/docs` | Language, memory and compiler guides |
| `/examples` | Seven verified programs with source, downloads and output |
| `/playground` | Editor with saved drafts, console, standard input, compiler diagnostics and memory explanations |
| `/benchmarks` | Medians, ranges, build times, RSS and methodology |
| `/ai` | Assistant prompt, versioned context, metadata and compiler output |

Open `/playground?example=future` to start with the memory example. Edit the program, enter any lines of standard input before running and press **Ctrl+Enter** or **⌘+Enter**. Select **Check** to validate a program or **Explain** to inspect its memory decisions. **Reset** restores the selected example. Each example has a separate draft in browser storage. Console output arrives on completion. Only Run, Check and Explain send source to the loopback service. There is no shell.

## How execution works

The site starts a local, same-origin `POST /api/run` endpoint. The body contains `source` and `input` strings and a `mode` of `run`, `check` or `explain`. Its response contains `stdout`, `stderr`, `exitCode`, `reason` and elapsed milliseconds (`elapsed`). HTTP errors return an `error` string. The compiler reads a temporary main.duo. Run compiles to an ELF in a private output directory. A second sandbox receives just that program. Check and Explain run only the isolated compiler. The server removes the per-request directory when finished.

Each phase has its own namespaces, seccomp allowlist, file descriptor limit, 256 MiB address space, three CPU seconds and four seconds of wall time. Requests accept up to 32 KiB of source and 8 KiB of standard input. The runner captures up to 64 KiB of output and allows two simultaneous requests. File and network applications and process-based parallelism require a separate installation. The runner fails closed if the local sandbox cannot start.

The preview server binds to loopback. Keep this service local. Public execution requires a separate deployment and security review. Static hosting alone delivers the prerendered pages and downloadable files. A static-only playground reports when the local execution service is unavailable.

## Verify

```sh
bun run check:format
bun run verify
```

Verification covers type checking, production build, links, checksums, the native examples, isolation limits, three compiler rebuilds, 100,000 randomized cases, installation and rollback from the served tarball, browser interactions, mobile layouts and axe accessibility checks. Browser checks use installed Google Chrome (`CHROME_PATH` overrides the default), Firefox and WebKit from Playwright. Browser screenshots go to the ignored `reports/` directory.

For the optional local mobile Lighthouse audit, install the isolated audit tools first. These tools use their own Node executable.

```sh
bun install --cwd scripts/audit --frozen-lockfile --ignore-scripts
bun run audit:home
```

Scores below 95 fail the audit. View `reports/lighthouse.html` for details. Local lab scores vary with the machine and load.

## Refresh content

Normal builds use the checked-in snapshot under `release/`. No sibling checkout is required. To refresh it from the local language and measurement workspaces, run `bun run sync:release`. Optional arguments give the Duoryn root and the directory containing the three benchmark JSON files. The command checks pinned digests and executes the trusted release examples in a temporary directory. Comparison implementations stay in their own workspace.

For a new release, review the compiler and archive hashes in `scripts/release.ts`, the expected memory decisions, platform, example selection and benchmark methodology together. Regenerate the snapshot and run verification before changing the release status. Generated content includes `/llms.txt`, `/llms-full.txt`, `/duoryn.json`, Markdown, source files, benchmark JSON, structured metadata, social artwork and the sitemap. Canonical URLs point at the reserved domain. See [PENDING.md](PENDING.md) for online work.
