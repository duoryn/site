# Pending work

Cloudflare Pages serves the static site at www.duoryn.com. The public playground runs locally in each browser using WebAssembly. The native execution service stays on loopback.

## Online launch

- [x] Connect the site repository to Cloudflare Pages, add www.duoryn.com as a custom domain and confirm DNS, HTTPS and the apex redirect.
- [x] Deploy the static build and confirm the documentation response includes the generated security headers.
- [x] Link the six platform downloads and checksums on GitHub Releases. Redirect historical site downloads to the original Linux assets.
- [ ] Review distribution terms and signing before a stable release.
- [x] Run editable console programs in a WebAssembly worker with input, output, diagnostics, memory limits and cancellation.
- [x] Publish a nine-lesson learning path with runnable examples and a Markdown edition.
- [ ] Verify live metadata, social cards, canonical links, search engine submission, public downloads and monitoring.
- [ ] Coordinate the future package registry and public language tooling with the language project.

## Language release

The website uses the experimental 0.4.0 playground bundle from [GitHub Releases](https://github.com/duoryn/duoryn/releases/tag/v0.4.0). The portable distribution supports console programs on macOS, Windows and Linux ARM64. Native services and executable generation require Linux x86-64. Keep the release pin, checksums, example outputs and benchmarks synchronized. Recheck the browser and platform packages with every version.
