import { createHash } from 'node:crypto'
import { defineConfig } from 'vite'

const productionHost = process.env.VERCEL_PROJECT_PRODUCTION_URL
const siteUrl = process.env.SITE_URL || (productionHost && `https://${productionHost}`)
const origin = siteUrl ? new URL(siteUrl).origin : ''

/* The page and the shell worker. The compression worker needs no entry of its
   own: pool.ts asks for it with `new Worker(new URL(...))`, which Vite follows
   and bundles into the assets folder. Only the shell worker keeps a name the
   page can find after a deploy. */
export default defineConfig({
  root: 'src',
  publicDir: '../public',
  worker: { format: 'es' },
  optimizeDeps: {
    // Keep codec URLs relative to their modules in the dev server.
    exclude: [
      '@imgcat/wasm',
      '@jsquash/avif',
      '@jsquash/jpeg',
      '@jsquash/png',
      '@jsquash/resize',
      '@jsquash/webp',
    ],
  },
  plugins: [
    {
      name: 'imgcat-site',
      transformIndexHtml() {
        const url = origin + '/'
        const image = origin + '/og.png'
        return [
          { tag: 'link', attrs: { rel: 'canonical', href: url } },
          { tag: 'meta', attrs: { property: 'og:url', content: url } },
          { tag: 'meta', attrs: { property: 'og:image', content: image } },
          { tag: 'meta', attrs: { name: 'twitter:image', content: image } },
        ]
      },
      generateBundle: {
        order: 'post',
        handler(_, bundle) {
          const commit = process.env.VERCEL_GIT_COMMIT_SHA
          if (commit) this.emitFile({ type: 'asset', fileName: 'commit.txt', source: commit })
          const sw = bundle['sw.js']
          if (!sw || sw.type !== 'chunk') this.error('Missing web service worker')
          // The first page load happens before the service worker controls the
          // tab. Include hashed worker chunks, fonts and locale files at install.
          const assets = Object.keys(bundle)
            .filter((file) => file.startsWith('assets/'))
            .sort()
          const html = bundle['index.html']
          if (!html || html.type !== 'asset') this.error('Missing web app HTML')
          const files = JSON.stringify(assets)
          const version = createHash('sha256')
            .update(files)
            .update(html.source)
            .digest('hex')
            .slice(0, 16)
          sw.code = `const CACHE = "imgcat-${version}", APP_ASSETS = ${files};\n${sw.code}`
        },
      },
    },
  ],
  build: {
    outDir: '../dist',
    emptyOutDir: true,
    target: 'es2022',
    modulePreload: false,
    rolldownOptions: {
      input: { index: 'index.html', sw: 'sw.ts' },
      output: {
        entryFileNames: (chunk) => (chunk.name === 'sw' ? 'sw.js' : 'assets/[name]-[hash].js'),
        chunkFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash][extname]',
      },
    },
  },
})
