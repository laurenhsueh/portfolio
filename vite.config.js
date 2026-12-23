import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import crypto from 'node:crypto'
import fs from 'node:fs'
import { PAGES, SITE, pageMeta } from './src/site/content/pages.js'

const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

/**
 * What the finished site may load, sent with every page: its own files, the two font services, and nothing
 * else, so an injected script has nowhere to run or send anything. Using a new outside service? Add its
 * address here, or the browser blocks it.
 */
function securityPolicy(html) {
  const inline = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(
    ([, code]) => `'sha256-${crypto.createHash('sha256').update(code).digest('base64')}'`,
  )
  return [
    "default-src 'self'",
    `script-src 'self' 'wasm-unsafe-eval' ${inline.join(' ')}`, // wasm: the 3D model loader
    "style-src 'self' 'unsafe-inline' https://use.typekit.net https://p.typekit.net https://fonts.googleapis.com",
    "font-src 'self' data: https://use.typekit.net https://fonts.gstatic.com",
    "img-src 'self' data: blob: https://p.typekit.net",
    "media-src 'self' data: blob:",
    "connect-src 'self' data: blob:",
    "worker-src 'self' blob:",
    "frame-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ')
}

/**
 * Link previews: crawlers don't run JavaScript, so every page in pages.js gets its own copy of
 * index.html (dist/work/huddle/index.html, …) with its title, description and preview image.
 * GitHub Pages serves 404.html for any other path: the app loads there too and says the page wasn't found.
 */
function pagePreviews() {
  return {
    name: 'page-previews',
    apply: 'build',
    closeBundle() {
      const html = fs.readFileSync('dist/index.html', 'utf8')
      const base = html.replace(
        '<meta charset="UTF-8" />',
        `$&\n    <meta http-equiv="Content-Security-Policy" content="${securityPolicy(html)}" />`,
      )
      const page = (route) => {
        const m = pageMeta(route)
        const [t, d, img, url] = [
          esc(m.title),
          esc(m.description),
          SITE + m.image,
          SITE + (route === '/' ? '/' : route),
        ]
        const tags = [
          `<meta name="description" content="${d}" />`,
          `<link rel="canonical" href="${url}" />`,
          `<meta property="og:type" content="website" />`,
          `<meta property="og:site_name" content="Lauren Hsueh" />`,
          `<meta property="og:title" content="${t}" />`,
          `<meta property="og:description" content="${d}" />`,
          `<meta property="og:url" content="${url}" />`,
          `<meta property="og:image" content="${img}" />`,
          `<meta property="og:image:width" content="1200" />`,
          `<meta property="og:image:height" content="630" />`,
          `<meta name="twitter:card" content="summary_large_image" />`,
          `<meta name="twitter:title" content="${t}" />`,
          `<meta name="twitter:description" content="${d}" />`,
          `<meta name="twitter:image" content="${img}" />`,
        ].join('\n    ')
        return base
          .replace(/<meta\s+name="description"[\s\S]*?\/>/, '')
          .replace(/<title>[\s\S]*?<\/title>/, `<title>${t}</title>\n    ${tags}`)
      }
      for (const route of Object.keys(PAGES)) {
        const dir = route === '/' ? 'dist' : `dist${route}`
        fs.mkdirSync(dir, { recursive: true })
        fs.writeFileSync(`${dir}/index.html`, page(route))
      }
      const lost = page('/404')
        .replace(/<link rel="canonical"[^>]*>/, '<meta name="robots" content="noindex" />')
        .replace(/<meta property="og:url"[^>]*>\s*/, '')
      fs.writeFileSync('dist/404.html', lost)
      const urls = Object.keys(PAGES).map((route) => `  <url><loc>${SITE}${route}</loc></url>`)
      fs.writeFileSync(
        'dist/sitemap.xml',
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`,
      )
    },
  }
}

export default defineConfig({
  plugins: [react(), pagePreviews()],
  server: { port: 5173, open: true },
  build: {
    // three.js (+ react-three-fiber/drei) is ~900 kB minified and can't usefully be split. It's
    // loaded lazily, by the home page's butterflies and the Garden lab, never with the first
    // paint, so the size warning is expected for that chunk.
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      output: {
        // stable vendor chunks: React and three change rarely, so returning visitors keep them
        // cached when only the site's own code changes
        manualChunks(id) {
          if (!id.includes('node_modules')) return
          if (/[\\/]node_modules[\\/](react|react-dom|scheduler)[\\/]/.test(id)) return 'react'
          if (
            /[\\/]node_modules[\\/](three|@react-three[\\/]fiber|react-reconciler|its-fine|suspend-react)[\\/]/.test(id)
          )
            return 'three'
        },
      },
    },
  },
})
