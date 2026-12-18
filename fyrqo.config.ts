import { staticAdapter } from 'fyrqo/adapters/static'
import { defineConfig } from 'fyrqo/config'
import { securityHeaders } from 'fyrqo/plugins'
import { site } from './src/lib/site'

export default defineConfig({
  portable: false,
  budgets: { clientJs: 120, css: 30 },
  adapter: staticAdapter({ origin: site }),
  app: {
    lang: 'en',
    head: [
      '<link rel="icon" href="/favicon.svg" type="image/svg+xml">',
      '<meta name="theme-color" content="#080c14">',
      '<meta property="og:site_name" content="Duoryn">',
      '<script type="application/ld+json">' +
        JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'WebSite',
          name: 'Duoryn',
          url: site,
          inLanguage: 'en',
          about: { '@type': 'ComputerLanguage', name: 'Duoryn', url: site + '/docs' },
        }) +
        '</script>',
      '<link rel="alternate" type="text/plain" title="Duoryn for AI" href="/llms.txt">',
      `<script>try{document.documentElement.dataset.mode=localStorage.getItem("duoryn:theme")==="light"?"light":"dark"}catch{document.documentElement.dataset.mode="dark"}</script>`,
    ].join(''),
  },
  plugins: [securityHeaders({ csp: true, frameOptions: true, crossOriginOpenerPolicy: true })],
})
