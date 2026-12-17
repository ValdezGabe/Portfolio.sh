/**
 * Lightweight abuse protection. In-memory, so it is per Function instance and
 * resets when an instance recycles: good enough to stop casual abuse and cap
 * spend on a portfolio, not a hard security boundary. The global daily cap is
 * the main cost guard.
 */

const num = (key: string, fallback: number) => {
  const v = Number(process.env[key])
  return Number.isFinite(v) && v > 0 ? v : fallback
}

export const LIMITS = {
  maxMessageChars: num('MAX_MESSAGE_CHARS', 1000),
  maxTurns: num('MAX_TURNS', 20),
  perMinute: num('RATE_LIMIT_PER_MINUTE', 8),
  perDay: num('RATE_LIMIT_PER_DAY', 60),
  globalPerDay: num('GLOBAL_LIMIT_PER_DAY', 500),
  maxOutputTokens: num('MAX_OUTPUT_TOKENS', 500),
  /** Earlier assistant replies are trimmed to this before forwarding. */
  maxHistoryChars: 3000,
  maxBodyBytes: 100_000,
}

export interface LimitHit {
  code: 'rate_limited' | 'daily_limit' | 'busy'
  message: string
  retryAfter: number
}

interface Bucket {
  minute: number[]
  day: number
  dayKey: string
}

const buckets = new Map<string, Bucket>()
let global = { dayKey: '', count: 0 }

const today = () => new Date().toISOString().slice(0, 10)
const secondsToMidnightUtc = () => {
  const now = new Date()
  const next = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1)
  return Math.ceil((next - now.getTime()) / 1000)
}

/** Records a request for `ip`, or returns why it should be refused. */
export function checkRate(ip: string): LimitHit | null {
  const now = Date.now()
  const day = today()

  if (global.dayKey !== day) global = { dayKey: day, count: 0 }
  if (global.count >= LIMITS.globalPerDay) {
    return {
      code: 'busy',
      message:
        "I've hit my daily chat budget. Check back tomorrow, or reach me directly at gabemakanavaldez@gmail.com.",
      retryAfter: secondsToMidnightUtc(),
    }
  }

  let b = buckets.get(ip)
  if (!b || b.dayKey !== day) {
    b = { minute: [], day: 0, dayKey: day }
    buckets.set(ip, b)
  }
  b.minute = b.minute.filter((t) => now - t < 60_000)

  if (b.day >= LIMITS.perDay) {
    return {
      code: 'daily_limit',
      message:
        "You've reached today's message limit. Thanks for the interest! Email me at gabemakanavaldez@gmail.com and I'll answer personally.",
      retryAfter: secondsToMidnightUtc(),
    }
  }
  if (b.minute.length >= LIMITS.perMinute) {
    const retryAfter = Math.ceil((60_000 - (now - b.minute[0])) / 1000)
    return {
      code: 'rate_limited',
      message: `You're sending messages faster than I can keep up. Try again in ${retryAfter} seconds.`,
      retryAfter,
    }
  }

  b.minute.push(now)
  b.day += 1
  global.count += 1

  // Keep memory bounded.
  if (buckets.size > 5000) {
    for (const [k, v] of buckets) if (v.dayKey !== day || !v.minute.length) buckets.delete(k)
  }
  return null
}

/**
 * Client IP as seen by Static Web Apps. Prefers headers set by Azure's edge
 * over X-Forwarded-For, which a client can pre-populate.
 */
export function clientIp(headers: { get(name: string): string | null }): string {
  const raw =
    headers.get('x-azure-clientip') ??
    headers.get('x-client-ip') ??
    headers.get('x-forwarded-for')?.split(',')[0] ??
    'unknown'
  const ip = raw.trim()
  // Strip a port: "1.2.3.4:5678" or "[::1]:5678".
  const v6 = /^\[([^\]]+)\](?::\d+)?$/.exec(ip)
  if (v6) return v6[1]
  return /^\d+\.\d+\.\d+\.\d+:\d+$/.test(ip) ? ip.split(':')[0] : ip
}
