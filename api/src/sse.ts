/** Events sent to the browser. Mirrors src/chat/streamClient.ts. */
export type ClientEvent =
  | { type: 'delta'; text: string }
  | { type: 'blocked'; stage: 'inbound' | 'model' | 'outbound' }
  | { type: 'error'; message: string }
  | { type: 'done' }

/** Events received from Aegis /v1/chat. */
export type AegisEvent =
  | { type: 'delta'; text: string }
  | { type: 'blocked'; stage: 'inbound' | 'model' | 'outbound'; reason?: string }
  | { type: 'error'; message?: string }
  | { type: 'done'; outbound?: { pii_redacted?: string[]; possible_leak?: boolean } }

const enc = new TextEncoder()
export const encodeEvent = (e: ClientEvent) => enc.encode(`data: ${JSON.stringify(e)}\n\n`)

/** Parse an SSE byte stream into JSON `data:` payloads. */
export async function* readSse<T>(body: ReadableStream<Uint8Array>): AsyncGenerator<T> {
  const reader = body.pipeThrough(new TextDecoderStream()).getReader()
  let buf = ''
  const parse = (block: string): T | null => {
    const data = block
      .split('\n')
      .filter((l) => l.startsWith('data:'))
      .map((l) => l.slice(5).trimStart())
      .join('\n')
    if (!data) return null
    try {
      return JSON.parse(data) as T
    } catch {
      return null
    }
  }
  while (true) {
    const { value, done } = await reader.read()
    if (done) break
    buf += value.replace(/\r\n/g, '\n')
    let i: number
    while ((i = buf.indexOf('\n\n')) !== -1) {
      const ev = parse(buf.slice(0, i))
      buf = buf.slice(i + 2)
      if (ev) yield ev
    }
  }
  const tail = parse(buf)
  if (tail) yield tail
}
