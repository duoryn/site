import { staticAdapter } from 'fyrqo/adapters/static'
import { defineConfig } from 'fyrqo/config'
import { securityHeaders } from 'fyrqo/plugins'
import { site } from './src/lib/site'
import { localRunner, outputDir } from './scripts/target'

export default defineConfig({
  portable: false,
  outDir: outputDir(localRunner),
  env: { public: { FYRQO_PUBLIC_LOCAL_RUNNER: {} } },
  budgets: { clientJs: 140, css: 32 },
  navigation: { mode: 'client', prefetch: 'hover', viewTransition: true },
  css: { split: 'layout' },
  adapter: staticAdapter({ origin: site }),
  icon: { src: 'public/favicon.svg', background: '#070c16', appleTouchPadding: 0.08 },
  og: {
    name: 'Duoryn',
    site,
    dir: 'og',
    width: 1200,
    height: 630,
    fonts: [
      {
        name: 'Space Grotesk',
        weight: 500,
        path: '@fontsource/space-grotesk/files/space-grotesk-latin-500-normal.woff',
      },
      {
        name: 'Space Grotesk',
        weight: 700,
        path: '@fontsource/space-grotesk/files/space-grotesk-latin-700-normal.woff',
      },
    ],
  },
  app: {
    lang: 'en',
    head: [
      '<meta name="theme-color" content="#080c14">',
      '<meta property="og:site_name" content="Duoryn">',
      '<meta property="og:locale" content="en_US">',
      '<script type="application/ld+json">' +
        JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'WebSite',
          '@id': site + '/#website',
          name: 'Duoryn',
          url: site + '/',
          inLanguage: 'en',
          about: {
            '@type': 'ComputerLanguage',
            '@id': site + '/#language',
            name: 'Duoryn',
            url: site + '/docs',
          },
          publisher: {
            '@type': 'Organization',
            '@id': site + '/#organization',
            name: 'Duoryn',
            url: site + '/',
            logo: site + '/icons/icon-512.png',
            sameAs: ['https://github.com/duoryn'],
          },
        }) +
        '</script>',
      '<link rel="alternate" type="text/plain" title="Duoryn for AI" href="/llms.txt">',
      `<script>try{document.documentElement.dataset.mode=localStorage.getItem("duoryn:theme")==="light"?"light":"dark"}catch{document.documentElement.dataset.mode="dark"}</script>`,
    ].join(''),
  },
  plugins: [
    securityHeaders({
      csp: localRunner ? true : { 'script-src': ["'self'", "'wasm-unsafe-eval'"], 'worker-src': ["'self'"] },
      frameOptions: true,
      permissionsPolicy: true,
      hsts: localRunner ? false : { maxAge: 31536000, includeSubDomains: false, preload: false },
      crossOriginOpenerPolicy: true,
    }),
  ],
})
