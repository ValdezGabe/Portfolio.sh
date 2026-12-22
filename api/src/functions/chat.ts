import { app, type HttpRequest, type HttpResponseInit, type InvocationContext } from '@azure/functions'
import { callModel, isPromptFiltered, type WireMessage } from '../foundry'
import { LIMITS, checkRate, clientIp, recordStrike } from '../limits'
import { mockStream } from '../mock'
import { TOPIC_REMINDER, systemPrompt } from '../prompt'
import { encodeEvent, readSse, type ClientEvent, type CompletionChunk } from '../sse'

// Stream responses as they arrive. If the hosting proxy buffers them, the
// browser still receives the same events, just all at once. Set
// DISABLE_HTTP_STREAM=true if streaming ever misbehaves on the host.
const STREAMING = process.env.DISABLE_HTTP_STREAM !== 'true'
app.setup({ enableHttpStream: STREAMING })

const USE_MOCK = process.env.MOCK_MODEL === 'true' && !process.env.AZURE_OPENAI_ENDPOINT
const UPSTREAM_TIMEOUT_MS = 40_000 // SWA managed Functions time out at 45 s

/** What prompts/system.md tells the model to reply with for off-topic messages. */
const OFF_TOPIC = '[OFF_TOPIC]'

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

/** Length of the longest suffix of `text` that could be the start of the marker. */
function markerTail(text: string): number {
  for (let n = Math.min(text.length, OFF_TOPIC.length - 1); n > 0; n--) {
    if (OFF_TOPIC.startsWith(text.slice(-n))) return n
  }
  return 0
}

/** Translate OpenAI-format stream chunks to browser events, dropping internal details. */
async function* relay(res: Response, context: InvocationContext, ip: string): AsyncGenerator<ClientEvent> {
  let sentText = false
  // Text not sent yet because it could be the start of the off-topic marker.
  let held = ''
  try {
    for await (const chunk of readSse<CompletionChunk>(res.body!)) {
      if (chunk.error) {
        context.warn(`model stream error: ${chunk.error.code ?? ''} ${chunk.error.message ?? ''}`)
        yield { type: 'error', message: FRIENDLY_ERROR }
        return
      }
      // The first chunk may carry only prompt_filter_results and no choices.
      const choice = chunk.choices?.[0]
      if (!choice) continue
      const text = choice.delta?.content
      if (text) {
        held += text
        const at = held.indexOf(OFF_TOPIC)
        const ready = at === -1 ? held.slice(0, held.length - markerTail(held)) : held.slice(0, at).trimEnd()
        // Leading whitespace waits too, so a marker after it still counts as the whole reply.
        if (sentText ? ready : ready.trim()) {
          sentText = true
          yield { type: 'delta', text: ready }
          held = held.slice(ready.length)
        }
        if (at !== -1) {
          if (sentText) {
            // A mixed message: the relevant part was answered, so just end there.
            yield { type: 'done' }
          } else {
            context.log('off-topic prompt')
            recordStrike(ip)
            yield { type: 'blocked', stage: 'offtopic' }
          }
          return
        }
      }
      if (choice.finish_reason === 'content_filter') {
        context.log('model reply stopped by content filter')
        yield { type: 'blocked', stage: 'model' }
        return
      }
      if (choice.finish_reason) {
        if (held.trim()) {
          // It only looked like the start of the marker.
          sentText = true
          yield { type: 'delta', text: held }
        }
        if (choice.finish_reason === 'length') context.log('model reply hit max_completion_tokens')
        if (!sentText) {
          // e.g. a reasoning model spent the whole token budget thinking.
          context.warn(`model finished (${choice.finish_reason}) without any text`)
          yield { type: 'error', message: FRIENDLY_ERROR }
          return
        }
        yield { type: 'done' }
        return
      }
    }
  } catch (e) {
    context.warn(`model stream failed: ${(e as Error).message}`)
  }
  yield { type: 'error', message: FRIENDLY_ERROR }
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

  const ip = clientIp(request.headers)
  const hit = checkRate(ip)
  if (hit) {
    return jsonError(429, hit.code, hit.message, { 'Retry-After': String(hit.retryAfter) })
  }

  if (USE_MOCK) return respond(mockStream(checked.messages, () => recordStrike(ip)))

  let messages: WireMessage[]
  try {
    messages = [
      { role: 'system', content: systemPrompt() },
      ...checked.messages,
      { role: 'system', content: TOPIC_REMINDER },
    ]
  } catch (e) {
    context.error(`could not load persona files: ${(e as Error).message}`)
    return jsonError(500, 'server_error', FRIENDLY_ERROR)
  }

  let res: Response
  try {
    res = await callModel(messages, LIMITS.maxOutputTokens, AbortSignal.timeout(UPSTREAM_TIMEOUT_MS))
  } catch (e) {
    context.error(`model request failed: ${(e as Error).message}`)
    return jsonError(502, 'upstream_error', FRIENDLY_ERROR)
  }

  if (!res.ok || !res.body) {
    const detail = await res.text().catch(() => '')
    if (isPromptFiltered(res.status, detail)) {
      context.log('prompt rejected by content filter')
      recordStrike(ip)
      return respond((async function* (): AsyncGenerator<ClientEvent> {
        yield { type: 'blocked', stage: 'inbound' }
      })())
    }
    context.error(`model responded ${res.status}: ${detail.slice(0, 300)}`)
    if (res.status === 429) {
      // The deployment's own tokens-per-minute quota is used up.
      return jsonError(429, 'busy', 'A lot of people are chatting right now. Try again in a minute.', {
        'Retry-After': '60',
      })
    }
    return jsonError(502, 'upstream_error', FRIENDLY_ERROR)
  }

  return respond(relay(res, context, ip))
}

app.http('chat', {
  route: 'chat',
  methods: ['POST'],
  authLevel: 'anonymous',
  handler: chat,
})
