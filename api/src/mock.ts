/**
 * Local-only stand-in for Aegis so the UI can be developed without Azure
 * credentials. Enabled by AEGIS_MOCK=true, and only when AEGIS_ENDPOINT is
 * unset, so it can't accidentally serve in production.
 *
 * Try these in the chat to exercise each UI state:
 *   "blocktest"  → inbound block      "leaktest" → mid-stream outbound block
 *   "errortest"  → upstream error
 */
import type { WireMessage } from './aegis'
import type { ClientEvent } from './sse'

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

const REPLY = `This is **mock mode**: the Function isn't talking to Aegis yet.

Once \`AEGIS_ENDPOINT\` and the Entra settings are filled in, I'll answer from \`data/about.md\`. Meanwhile, here's a list so you can check formatting:

- Projects, experience, and certs
- Links like https://github.com/ValdezGabe
- Email: gabemakanavaldez@gmail.com`

export async function* mockStream(messages: WireMessage[]): AsyncGenerator<ClientEvent> {
  const last = messages[messages.length - 1].content.toLowerCase()
  await sleep(500)
  if (last.includes('blocktest')) {
    yield { type: 'blocked', stage: 'inbound' }
    return
  }
  if (last.includes('errortest')) {
    yield { type: 'error', message: "I couldn't reach my AI just now (mock error)." }
    return
  }
  const words = REPLY.split(/(?<=\s)/)
  for (let i = 0; i < words.length; i++) {
    if (last.includes('leaktest') && i === 20) {
      yield { type: 'blocked', stage: 'outbound' }
      return
    }
    yield { type: 'delta', text: words[i] }
    await sleep(35)
  }
  yield { type: 'done' }
}
