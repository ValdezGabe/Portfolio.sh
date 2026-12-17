// Minimal local host for the /api/chat Function, no Azure Functions Core Tools
// needed. Reads api/local.settings.json (if present) into process.env.
// Usage: npm run dev:mock   (mock replies)   or   npm run dev:api:lite
import { createServer } from 'node:http'
import { existsSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { Readable } from 'node:stream'

const require = createRequire(import.meta.url)
const settings = new URL('../api/local.settings.json', import.meta.url)
if (existsSync(settings)) {
  for (const [k, v] of Object.entries(JSON.parse(readFileSync(settings, 'utf8')).Values ?? {})) {
    if (process.env[k] === undefined) process.env[k] = String(v)
  }
}

const { chat } = require('../api/dist/functions/chat.js')
const log = (...a) => console.log('[api]', ...a)
const context = { log, warn: log, error: log }

createServer(async (req, res) => {
  if (req.url !== '/api/chat' || req.method !== 'POST') {
    res.writeHead(404).end()
    return
  }
  const chunks = []
  for await (const c of req) chunks.push(c)
  const raw = Buffer.concat(chunks).toString('utf8')
  const headers = new Headers()
  for (const [k, v] of Object.entries(req.headers)) if (typeof v === 'string') headers.set(k, v)
  if (!headers.has('x-forwarded-for')) headers.set('x-forwarded-for', req.socket.remoteAddress ?? 'local')

  const out = await chat({ headers, text: async () => raw }, context)
  const h = { ...(out.headers ?? {}) }
  if (out.jsonBody !== undefined) {
    res.writeHead(out.status ?? 200, { 'Content-Type': 'application/json', ...h })
    res.end(JSON.stringify(out.jsonBody))
  } else if (out.body instanceof ReadableStream) {
    res.writeHead(out.status ?? 200, h)
    Readable.fromWeb(out.body).pipe(res)
  } else {
    res.writeHead(out.status ?? 200, h)
    res.end(out.body ?? '')
  }
}).listen(7071, () => log('listening on http://localhost:7071/api/chat'))
