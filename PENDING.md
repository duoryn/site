# Pending work

Cloudflare Pages serves the static site at www.duoryn.com. Native program execution stays in the local playground.

## Online launch

- [x] Connect the site repository to Cloudflare Pages, add www.duoryn.com as a custom domain and confirm DNS, HTTPS and the apex redirect.
- [x] Deploy the static build and confirm the documentation response includes the generated security headers.
- [ ] Review distribution terms and publish a tagged release. The site currently offers the experimental candidate and its checksum.
- [ ] For in-browser execution, evaluate a Duoryn WebAssembly target with console input, output, memory limits and cancellation in a browser worker. The static site already supports editing and downloading programs. Keep the local loopback runner private.
- [ ] Verify live metadata, social cards, canonical links, search engine submission, public downloads and monitoring.
- [ ] Coordinate the future package registry and public language tooling with the language project.

## Language release

The website and playground use the self-hosted 0.4.0 candidate. See [OS support](https://github.com/duoryn/duoryn#os-support) for the current native target. The full-day service test is pending review in the language project. Keep the experimental label until the remaining release checks and review are complete. Recheck the pinned compiler and benchmark digests before any future archive change.
