/**
 * Local-only stand-in for the model so the UI can be developed without Azure
 * credentials. Enabled by MOCK_MODEL=true, and only when AZURE_OPENAI_ENDPOINT
 * is unset, so it can't accidentally serve in production.
 *
 * Try these in the chat to exercise each UI state:
 *   "blocktest"  → prompt filtered    "filtertest" → reply filtered mid-stream
 *   "errortest"  → upstream error     "offtopictest" → off-topic redirect (counts a strike)
 */
import type { WireMessage } from './foundry'
import type { ClientEvent } from './sse'

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

const REPLY = `This is **mock mode**: the Function isn't talking to Azure OpenAI yet.

Once \`AZURE_OPENAI_ENDPOINT\`, \`AZURE_OPENAI_KEY\`, and \`AZURE_OPENAI_DEPLOYMENT\` are filled in, I'll answer from \`data/about.md\`. Meanwhile, here's a list so you can check formatting:

- Projects, experience, and certs
- Links like https://github.com/ValdezGabe
- Email: gabemakanavaldez@gmail.com`

export async function* mockStream(messages: WireMessage[], onOffTopic: () => void): AsyncGenerator<ClientEvent> {
  const last = messages[messages.length - 1].content.toLowerCase()
  await sleep(500)
  if (last.includes('blocktest')) {
    yield { type: 'blocked', stage: 'inbound' }
    return
  }
  if (last.includes('offtopictest')) {
    onOffTopic()
    yield { type: 'blocked', stage: 'offtopic' }
    return
  }
  if (last.includes('errortest')) {
    yield { type: 'error', message: "I couldn't reach my AI just now (mock error)." }
    return
  }
  const words = REPLY.split(/(?<=\s)/)
  for (let i = 0; i < words.length; i++) {
    if (last.includes('filtertest') && i === 20) {
      yield { type: 'blocked', stage: 'model' }
      return
    }
    yield { type: 'delta', text: words[i] }
    await sleep(35)
  }
  yield { type: 'done' }
}
