// Screenshots each page in src/site/content/pages.js into public/og/<page>.png (1200×630) for link previews.
// Run with the dev server up: `npm run dev`, then `npm run og`.
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import { PAGES, slug } from '../src/site/content/pages.js'

const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const BASE = process.env.BASE || 'http://localhost:5173'
fs.mkdirSync('public/og', { recursive: true })
for (const route of Object.keys(PAGES)) {
  if (route === '/work') continue // shares the home preview
  const out = `public/og/${slug(route)}.png`
  execFileSync(
    CHROME,
    [
      '--headless=new',
      '--hide-scrollbars',
      '--force-device-scale-factor=1',
      '--window-size=1200,630',
      '--virtual-time-budget=6000',
      `--screenshot=${out}`,
      BASE + route,
    ],
    { stdio: 'ignore', timeout: 60000 },
  )
  console.log(out)
}
