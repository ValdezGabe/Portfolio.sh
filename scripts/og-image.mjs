// Regenerates public/og-image.png (1200×630 link-preview image) from the
// landing page. Run after changing the photo or landing page:  npm run og
// Needs Node 22+, a local server on :5173 (`npm run dev`), and Google Chrome.
// Override with CHROME_PATH, OG_URL, OG_OUT, or OG_SCALE. A larger scale zooms
// in; above 1.17 the page is narrow enough that the sidebar is hidden.
import { spawn } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const chrome =
  process.env.CHROME_PATH ??
  (process.platform === 'darwin'
    ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
    : 'google-chrome')
const url = process.env.OG_URL ?? 'http://localhost:5173/'
const out = process.env.OG_OUT ?? join(process.cwd(), 'public', 'og-image.png')
const scale = Number(process.env.OG_SCALE ?? 1)
const profile = mkdtempSync(join(tmpdir(), 'og-'))

const proc = spawn(
  chrome,
  [
    '--headless=new',
    '--hide-scrollbars',
    '--force-prefers-reduced-motion', // static portrait, no intro
    `--user-data-dir=${profile}`,
    '--remote-debugging-port=0',
    'about:blank',
  ],
  { stdio: ['ignore', 'ignore', 'pipe'] },
)

try {
  // Chrome prints its DevTools address on stderr once it is ready.
  const port = await new Promise((resolve, reject) => {
    let log = ''
    const timer = setTimeout(() => reject(new Error('Chrome did not start in 20 s')), 20_000)
    proc.on('error', reject)
    proc.on('exit', () => reject(new Error(`Chrome exited early:\n${log}`)))
    proc.stderr.on('data', (d) => {
      log += d
      const m = /DevTools listening on ws:\/\/[^:]+:(\d+)/.exec(log)
      if (m) {
        clearTimeout(timer)
        resolve(m[1])
      }
    })
  })

  const targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json()
  const ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl)
  await new Promise((resolve, reject) => {
    ws.onopen = resolve
    ws.onerror = reject
  })
  let id = 0
  const pending = new Map()
  ws.onmessage = (e) => {
    const msg = JSON.parse(e.data)
    pending.get(msg.id)?.(msg)
    pending.delete(msg.id)
  }
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      pending.set(++id, (m) => (m.error ? reject(new Error(m.error.message)) : resolve(m.result)))
      ws.send(JSON.stringify({ id, method, params }))
    })

  // Set the viewport directly: --window-size includes browser UI height.
  await send('Emulation.setDeviceMetricsOverride', {
    width: Math.round(1200 / scale),
    height: Math.round(630 / scale),
    deviceScaleFactor: scale,
    mobile: false,
  })
  const nav = await send('Page.navigate', { url })
  if (nav.errorText) throw new Error(`could not load ${url}: ${nav.errorText}`)
  await new Promise((r) => setTimeout(r, 4000)) // fonts + portrait
  const { data } = await send('Page.captureScreenshot', { format: 'png' })
  writeFileSync(out, Buffer.from(data, 'base64'))
  console.log(`wrote ${out}`)
  ws.close()
} finally {
  proc.removeAllListeners('exit')
  const gone = new Promise((r) => proc.once('exit', r))
  proc.kill()
  await gone
  rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
}
