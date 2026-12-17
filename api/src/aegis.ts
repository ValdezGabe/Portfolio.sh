/**
 * Client for the Aegis gateway's /v1/chat endpoint.
 *
 * Aegis sits behind Entra ID (Container Apps built-in auth), so this Function
 * signs in as its own app registration using the OAuth2 client-credentials
 * flow and sends the access token as a bearer token. Secrets come only from
 * app settings and never reach the browser.
 */

export interface WireMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

let token: { value: string; expires: number } | null = null

function env(name: string): string {
  const v = process.env[name]
  if (!v) throw new Error(`missing app setting ${name}`)
  return v
}

async function getToken(): Promise<string> {
  if (token && Date.now() < token.expires - 60_000) return token.value
  const tenant = env('AEGIS_TENANT_ID')
  const res = await fetch(`https://login.microsoftonline.com/${encodeURIComponent(tenant)}/oauth2/v2.0/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'client_credentials',
      client_id: env('AEGIS_CLIENT_ID'),
      client_secret: env('AEGIS_CLIENT_SECRET'),
      scope: env('AEGIS_SCOPE'),
    }),
    signal: AbortSignal.timeout(10_000),
  })
  if (!res.ok) {
    const detail = await res.text().catch(() => '')
    throw new Error(`token request failed (${res.status}): ${detail.slice(0, 300)}`)
  }
  const json = (await res.json()) as { access_token: string; expires_in: number }
  token = { value: json.access_token, expires: Date.now() + json.expires_in * 1000 }
  return token.value
}

/** POST to Aegis /v1/chat with streaming on. Retries once on 401 with a fresh token. */
export async function callAegis(
  messages: WireMessage[],
  maxTokens: number,
  signal: AbortSignal,
): Promise<Response> {
  const url = new URL('/v1/chat', env('AEGIS_ENDPOINT'))
  const send = async () =>
    fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'text/event-stream',
        Authorization: `Bearer ${await getToken()}`,
      },
      body: JSON.stringify({ messages, stream: true, max_tokens: maxTokens }),
      signal,
    })

  let res = await send()
  if (res.status === 401) {
    token = null
    res = await send()
  }
  return res
}
