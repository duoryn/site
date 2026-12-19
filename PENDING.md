# Pending work

Cloudflare Pages serves the static site at www.duoryn.com. The public playground runs locally in each browser using WebAssembly. The native execution service stays on loopback.

## Online launch

- [x] Connect the site repository to Cloudflare Pages, add www.duoryn.com as a custom domain and confirm DNS, HTTPS and the apex redirect.
- [x] Deploy the static build and confirm the documentation response includes the generated security headers.
- [ ] Review distribution terms and publish a tagged release. The site currently offers the experimental candidate and its checksum.
- [x] Run editable console programs in a WebAssembly worker with input, output, diagnostics, memory limits and cancellation.
- [x] Publish a nine-lesson learning path with runnable examples and a Markdown edition.
- [ ] Verify live metadata, social cards, canonical links, search engine submission, public downloads and monitoring.
- [ ] Coordinate the future package registry and public language tooling with the language project.

## Language release

The website and playground use the self-hosted 0.4.0 candidate. See [OS support](https://github.com/duoryn/duoryn#os-support) for the current native target. The local full-day service test has completed. Recheck the browser translation against the compiler whenever the candidate changes. Keep the experimental label until the remaining release checks and review are complete. Recheck the pinned compiler and benchmark digests before any future archive change.
