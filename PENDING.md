# Pending work

Development and verification use local services. Public hosting and execution for www.duoryn.com are separate launch steps.

## Online launch

- [ ] Connect the site repository to Cloudflare Pages, add www.duoryn.com as a custom domain and confirm DNS, HTTPS and the apex redirect.
- [ ] Deploy the static build with its generated security headers, correct file types, compression and cache controls.
- [ ] Publish the approved release and checksums. Confirm distribution terms before public downloads.
- [ ] For in-browser execution, evaluate a Duoryn WebAssembly target with console input, output, memory limits and cancellation in a browser worker. The static site already supports editing and downloading programs. Keep the local loopback runner private.
- [ ] Verify live metadata, social cards, canonical links, search engine submission, public downloads and monitoring.
- [ ] Coordinate the future package registry and public language tooling with the language project.

## Language release

The website and playground use the self-hosted 0.4.0 candidate. See [OS support](https://github.com/duoryn/duoryn#os-support) for the current native target. The full-day service test is pending review in the language project. Keep the experimental label until the remaining release checks and review are complete. Recheck the pinned compiler and benchmark digests before any future archive change.
