/**
 * Client for an Azure OpenAI (Microsoft Foundry) model deployment, using the
 * OpenAI v1 API: POST {endpoint}/openai/v1/chat/completions with the
 * deployment name as `model`. The key comes only from app settings and never
 * reaches the browser.
 */

export interface WireMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

function env(name: string): string {
  const v = process.env[name]
  if (!v) throw new Error(`missing app setting ${name}`)
  return v
}

/** POST a streaming chat completion to the deployment. */
export async function callModel(
  messages: WireMessage[],
  maxTokens: number,
  signal: AbortSignal,
): Promise<Response> {
  const url = new URL('/openai/v1/chat/completions', env('AZURE_OPENAI_ENDPOINT'))
  const body: Record<string, unknown> = {
    model: env('AZURE_OPENAI_DEPLOYMENT'),
    messages,
    stream: true,
    // Counts reasoning tokens too on reasoning models, so keep effort low there.
    max_completion_tokens: maxTokens,
  }
  const effort = process.env.AZURE_OPENAI_REASONING_EFFORT
  if (effort) body.reasoning_effort = effort

  return fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'text/event-stream',
      'api-key': env('AZURE_OPENAI_KEY'),
    },
    body: JSON.stringify(body),
    signal,
  })
}

/** True when a non-OK response is Azure's content filter rejecting the prompt. */
export function isPromptFiltered(status: number, detail: string): boolean {
  if (status !== 400) return false
  try {
    const err = (JSON.parse(detail) as { error?: { code?: string } }).error
    return err?.code === 'content_filter'
  } catch {
    return false
  }
}
