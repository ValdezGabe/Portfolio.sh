import { app, type HttpRequest, type HttpResponseInit, type InvocationContext } from '@azure/functions'
import { callAegis, type WireMessage } from '../aegis'
import { LIMITS, checkRate, clientIp } from '../limits'
import { mockStream } from '../mock'
import { systemPrompt } from '../prompt'
import { encodeEvent, readSse, type AegisEvent, type ClientEvent } from '../sse'

// Stream responses as they arrive. If the hosting proxy buffers them, the
// browser still receives the same events, just all at once. Set
// DISABLE_HTTP_STREAM=true if streaming ever misbehaves on the host.
const STREAMING = process.env.DISABLE_HTTP_STREAM !== 'true'
app.setup({ enableHttpStream: STREAMING })

const USE_MOCK = process.env.AEGIS_MOCK === 'true' && !process.env.AEGIS_ENDPOINT
const UPSTREAM_TIMEOUT_MS = 40_000 // SWA managed Functions time out at 45 s

const FRIENDLY_ERROR =
  "I couldn't reach my AI just now. Try again in a minute, or email me at gabemakanavaldez@gmail.com."

function jsonError(status: number, code: string, message: string, extra: Record<string, string> = {}): HttpResponseInit {
  return {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...extra },
    jsonBody: { code, message },
  }
}

/** Validate the browser's conversation; returns messages or an error response. */
function validate(body: unknown): { messages: WireMessage[] } | { error: HttpResponseInit } {
  const msgs = (body as { messages?: unknown })?.messages
  if (!Array.isArray(msgs) || msgs.length === 0 || msgs.length > LIMITS.maxTurns * 2) {
    return { error: jsonError(400, 'bad_request', 'That request looked malformed. Try refreshing the page.') }
  }
  const out: WireMessage[] = []
  for (const m of msgs) {
    const role = (m as WireMessage)?.role
    const content = (m as WireMessage)?.content
    // Only user/assistant: the system prompt is added here, never by the client.
    if ((role !== 'user' && role !== 'assistant') || typeof content !== 'string') {
      return { error: jsonError(400, 'bad_request', 'That request looked malformed. Try refreshing the page.') }
    }
    if (role === 'user' && content.length > LIMITS.maxMessageChars) {
      return {
        error: jsonError(
          413,
          'too_long',
          `That message is a bit long. Keep it under ${LIMITS.maxMessageChars} characters and try again.`,
        ),
      }
    }
    out.push({ role, content: role === 'assistant' ? content.slice(0, LIMITS.maxHistoryChars) : content })
  }
  const last = out[out.length - 1]
  if (last.role !== 'user' || !last.content.trim()) {
    return { error: jsonError(400, 'bad_request', 'Type a question first.') }
  }
  const userTurns = out.filter((m) => m.role === 'user').length
  if (userTurns > LIMITS.maxTurns) {
    return {
      error: jsonError(
        429,
        'turn_limit',
        `We've hit the ${LIMITS.maxTurns}-message limit for this chat. Start a new chat, or email me at gabemakanavaldez@gmail.com.`,
      ),
    }
  }
  return { messages: out }
}

/** Translate Aegis events to browser events, dropping internal details. */
async function* relay(res: Response, context: InvocationContext): AsyncGenerator<ClientEvent> {
  let finished = false
  try {
    for await (const ev of readSse<AegisEvent>(res.body!)) {
      if (ev.type === 'delta' && typeof ev.text === 'string') {
        yield { type: 'delta', text: ev.text }
      } else if (ev.type === 'blocked') {
        context.log(`aegis blocked stage=${ev.stage} reason=${ev.reason ?? ''}`)
        finished = true
        yield { type: 'blocked', stage: ev.stage }
        return
      } else if (ev.type === 'error') {
        context.warn(`aegis error: ${ev.message ?? ''}`)
        finished = true
        yield { type: 'error', message: FRIENDLY_ERROR }
        return
      } else if (ev.type === 'done') {
        if (ev.outbound?.pii_redacted?.length) context.log(`aegis redacted ${ev.outbound.pii_redacted.join(',')}`)
        finished = true
        yield { type: 'done' }
        return
      }
    }
  } catch (e) {
    context.warn(`aegis stream failed: ${(e as Error).message}`)
  }
  if (!finished) yield { type: 'error', message: FRIENDLY_ERROR }
}

function toStream(events: AsyncGenerator<ClientEvent>): ReadableStream<Uint8Array> {
  return new ReadableStream({
    async pull(controller) {
      const { value, done } = await events.next()
      if (done) controller.close()
      else controller.enqueue(encodeEvent(value))
    },
    async cancel() {
      await events.return(undefined)
    },
  })
}

async function respond(events: AsyncGenerator<ClientEvent>): Promise<HttpResponseInit> {
  const headers = {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    'X-Accel-Buffering': 'no',
  }
  if (STREAMING) return { status: 200, headers, body: toStream(events) }
  let body = ''
  for await (const ev of events) body += `data: ${JSON.stringify(ev)}\n\n`
  return { status: 200, headers, body }
}

export async function chat(request: HttpRequest, context: InvocationContext): Promise<HttpResponseInit> {
  const length = Number(request.headers.get('content-length') ?? 0)
  if (length > LIMITS.maxBodyBytes) {
    return jsonError(413, 'too_long', 'That conversation is too long. Start a new chat and try again.')
  }

  let body: unknown
  try {
    const text = await request.text()
    if (text.length > LIMITS.maxBodyBytes) {
      return jsonError(413, 'too_long', 'That conversation is too long. Start a new chat and try again.')
    }
    body = JSON.parse(text)
  } catch {
    return jsonError(400, 'bad_request', 'That request looked malformed. Try refreshing the page.')
  }

  const checked = validate(body)
  if ('error' in checked) return checked.error

  const hit = checkRate(clientIp(request.headers))
  if (hit) {
    return jsonError(429, hit.code, hit.message, { 'Retry-After': String(hit.retryAfter) })
  }

  if (USE_MOCK) return respond(mockStream(checked.messages))

  let messages: WireMessage[]
  try {
    messages = [{ role: 'system', content: systemPrompt() }, ...checked.messages]
  } catch (e) {
    context.error(`could not load persona files: ${(e as Error).message}`)
    return jsonError(500, 'server_error', FRIENDLY_ERROR)
  }

  let res: Response
  try {
    res = await callAegis(messages, LIMITS.maxOutputTokens, AbortSignal.timeout(UPSTREAM_TIMEOUT_MS))
  } catch (e) {
    context.error(`aegis request failed: ${(e as Error).message}`)
    return jsonError(502, 'upstream_error', FRIENDLY_ERROR)
  }

  if (!res.ok || !res.body) {
    const detail = await res.text().catch(() => '')
    context.error(`aegis responded ${res.status}: ${detail.slice(0, 300)}`)
    return jsonError(502, 'upstream_error', FRIENDLY_ERROR)
  }

  return respond(relay(res, context))
}

app.http('chat', {
  route: 'chat',
  methods: ['POST'],
  authLevel: 'anonymous',
  handler: chat,
})
