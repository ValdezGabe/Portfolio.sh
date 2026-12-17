import type { WireMessage } from '../types'

export type StreamEvent =
  | { type: 'delta'; text: string }
  | { type: 'blocked'; stage: 'inbound' | 'model' | 'outbound'; message: string }
  | { type: 'limit'; code: string; message: string }
  | { type: 'error'; message: string }
  | { type: 'done' }

const GENERIC_ERROR = "I couldn't reach my AI just now. Give it a few seconds and try again."

function parseEvent(raw: string): StreamEvent | null {
  const data = raw
    .split('\n')
    .filter((l) => l.startsWith('data:'))
    .map((l) => l.slice(5).trimStart())
    .join('\n')
  if (!data) return null
  try {
    return JSON.parse(data) as StreamEvent
  } catch {
    return null
  }
}

/**
 * POST the conversation to /api/chat and yield events as they arrive.
 * Works whether the response is truly streamed or delivered all at once.
 */
export async function* streamChat(
  messages: WireMessage[],
  signal: AbortSignal,
): AsyncGenerator<StreamEvent> {
  let res: Response
  try {
    res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream' },
      body: JSON.stringify({ messages }),
      signal,
    })
  } catch (e) {
    if ((e as Error).name === 'AbortError') return
    yield { type: 'error', message: GENERIC_ERROR }
    return
  }

  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { code?: string; message?: string } | null
    if (body?.code && body.message && res.status < 500) {
      yield { type: 'limit', code: body.code, message: body.message }
    } else {
      yield { type: 'error', message: body?.message ?? GENERIC_ERROR }
    }
    return
  }

  if (!res.body) {
    for (const chunk of (await res.text()).split('\n\n')) {
      const ev = parseEvent(chunk)
      if (ev) yield ev
    }
    return
  }

  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader()
  let buffer = ''
  try {
    while (true) {
      const { value, done } = await reader.read()
      if (done) break
      buffer += value
      let idx: number
      while ((idx = buffer.indexOf('\n\n')) !== -1) {
        const ev = parseEvent(buffer.slice(0, idx))
        buffer = buffer.slice(idx + 2)
        if (ev) yield ev
      }
    }
    const tail = parseEvent(buffer)
    if (tail) yield tail
  } catch (e) {
    if ((e as Error).name === 'AbortError') return
    yield { type: 'error', message: GENERIC_ERROR }
  }
}
