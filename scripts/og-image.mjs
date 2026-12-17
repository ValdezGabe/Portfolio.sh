// Regenerates public/og-image.png (1200×630 link-preview image) from the
// landing page. Run after changing the photo:  npm run og
// Needs a local server on :5173 (`npm run dev`) and Google Chrome.
// Override the browser path with CHROME_PATH.
import { execFileSync } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const chrome =
  process.env.CHROME_PATH ??
  (process.platform === 'darwin'
    ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
    : 'google-chrome')
const url = process.env.OG_URL ?? 'http://localhost:5173/'
const out = join(process.cwd(), 'public', 'og-image.png')

execFileSync(chrome, [
  '--headless=new',
  '--hide-scrollbars',
  '--force-prefers-reduced-motion', // static portrait, no intro
  `--user-data-dir=${mkdtempSync(join(tmpdir(), 'og-'))}`,
  '--window-size=1200,630',
  '--virtual-time-budget=4000',
  `--screenshot=${out}`,
  url,
], { stdio: 'inherit' })
console.log(`wrote ${out}`)
