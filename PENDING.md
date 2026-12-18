# Pending work

Development and verification use local services. Public hosting and execution for www.duoryn.com are separate launch steps.

## Online launch

- [ ] Connect the site repository to Cloudflare Pages, add www.duoryn.com as a custom domain and confirm DNS, HTTPS and the apex redirect.
- [ ] Deploy the static build with its generated security headers, correct file types, compression and cache controls.
- [ ] Publish the approved release and checksums. Confirm distribution terms before public downloads.
- [ ] Provision a separate isolated execution service for public playground visitors. Review abuse protection, per-user quotas, isolation, privacy, cancellation and monitoring before accepting remote code. The local loopback runner is for local use only.
- [ ] Verify live metadata, social cards, canonical links, search engine submission, public downloads and monitoring.
- [ ] Coordinate the future package registry and public language tooling with the language project.

## Language release

The local website and playground use the self-hosted 0.4.0 Linux x86-64 candidate. The full-day service test is pending review in the language project. Keep the experimental label until the remaining release checks and review are complete. Recheck the pinned compiler and benchmark digests before any future archive change.
