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
  perMinute: num('RATE_LIMIT_PER_MINUTE', 5),
  perHour: num('RATE_LIMIT_PER_HOUR', 30),
  perDay: num('RATE_LIMIT_PER_DAY', 60),
  /**
   * All visitors combined; keeps bursts under the deployment's tokens-per-minute
   * quota (about 6 requests at 15K TPM). Raise it if you raise the quota.
   */
  globalPerMinute: num('GLOBAL_LIMIT_PER_MINUTE', 6),
  globalPerDay: num('GLOBAL_LIMIT_PER_DAY', 500),
  /** Off-topic or filtered prompts allowed per window before an IP is paused. */
  maxStrikes: num('OFF_TOPIC_STRIKES', 4),
  strikeWindowMs: 10 * 60_000,
  cooldownMs: num('OFF_TOPIC_COOLDOWN_MINUTES', 10) * 60_000,
  maxOutputTokens: num('MAX_OUTPUT_TOKENS', 500),
  /** Earlier assistant replies are trimmed to this before forwarding. */
  maxHistoryChars: 3000,
  maxBodyBytes: 100_000,
}

export interface LimitHit {
  code: 'rate_limited' | 'daily_limit' | 'busy' | 'off_topic'
  message: string
  retryAfter: number
}

const MINUTE = 60_000
const HOUR = 60 * MINUTE

interface Bucket {
  /** Request times within the last hour, oldest first. */
  hits: number[]
  /** Off-topic / filtered prompt times within the strike window. */
  strikes: number[]
  blockedUntil: number
  day: number
  dayKey: string
}

const buckets = new Map<string, Bucket>()
let global = { dayKey: '', count: 0, recent: [] as number[] }

const today = () => new Date().toISOString().slice(0, 10)
const secondsToMidnightUtc = () => {
  const now = new Date()
  const next = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1)
  return Math.ceil((next - now.getTime()) / 1000)
}
const secondsUntil = (t: number, now: number) => Math.max(1, Math.ceil((t - now) / 1000))
const inWords = (seconds: number) => {
  if (seconds < 90) return `${seconds} second${seconds === 1 ? '' : 's'}`
  return `${Math.ceil(seconds / 60)} minutes`
}

function bucketFor(ip: string, day: string): Bucket {
  let b = buckets.get(ip)
  if (!b) {
    b = { hits: [], strikes: [], blockedUntil: 0, day: 0, dayKey: day }
    buckets.set(ip, b)
  }
  if (b.dayKey !== day) {
    b.day = 0
    b.dayKey = day
  }
  return b
}

/** Records a request for `ip`, or returns why it should be refused. */
export function checkRate(ip: string): LimitHit | null {
  const now = Date.now()
  const day = today()

  if (global.dayKey !== day) global = { ...global, dayKey: day, count: 0 }
  global.recent = global.recent.filter((t) => now - t < MINUTE)
  const b = bucketFor(ip, day)
  b.hits = b.hits.filter((t) => now - t < HOUR)

  if (b.blockedUntil > now) {
    const retryAfter = secondsUntil(b.blockedUntil, now)
    return {
      code: 'off_topic',
      message: `This chat only covers my work and background, so I'm pausing it for a bit. Try again in ${inWords(retryAfter)}, or email me at gabemakanavaldez@gmail.com.`,
      retryAfter,
    }
  }
  if (global.count >= LIMITS.globalPerDay) {
    return {
      code: 'busy',
      message:
        "I've hit my daily chat budget. Check back tomorrow, or reach me directly at gabemakanavaldez@gmail.com.",
      retryAfter: secondsToMidnightUtc(),
    }
  }
  if (b.day >= LIMITS.perDay) {
    return {
      code: 'daily_limit',
      message:
        "You've reached today's message limit. Thanks for the interest! Email me at gabemakanavaldez@gmail.com and I'll answer personally.",
      retryAfter: secondsToMidnightUtc(),
    }
  }
  if (b.hits.length >= LIMITS.perHour) {
    const retryAfter = secondsUntil(b.hits[b.hits.length - LIMITS.perHour] + HOUR, now)
    return {
      code: 'rate_limited',
      message: `You've reached the hourly message limit. Try again in ${inWords(retryAfter)}, or email me at gabemakanavaldez@gmail.com.`,
      retryAfter,
    }
  }
  const lastMinute = b.hits.filter((t) => now - t < MINUTE)
  if (lastMinute.length >= LIMITS.perMinute) {
    const retryAfter = secondsUntil(lastMinute[0] + MINUTE, now)
    return {
      code: 'rate_limited',
      message: `You're sending messages faster than I can keep up. Try again in ${inWords(retryAfter)}.`,
      retryAfter,
    }
  }
  if (global.recent.length >= LIMITS.globalPerMinute) {
    const retryAfter = secondsUntil(global.recent[0] + MINUTE, now)
    return {
      code: 'busy',
      message: `A lot of people are chatting right now. Try again in ${inWords(retryAfter)}.`,
      retryAfter,
    }
  }

  b.hits.push(now)
  b.day += 1
  global.count += 1
  global.recent.push(now)

  // Keep memory bounded: drop visitors idle for over an hour.
  if (buckets.size > 5000) {
    for (const [k, v] of buckets) {
      if (v.blockedUntil <= now && now - (v.hits[v.hits.length - 1] ?? 0) >= HOUR) buckets.delete(k)
    }
  }
  return null
}

/** Counts an off-topic or filtered prompt; too many in a short time pauses `ip`. */
export function recordStrike(ip: string): void {
  const now = Date.now()
  const b = bucketFor(ip, today())
  b.strikes = b.strikes.filter((t) => now - t < LIMITS.strikeWindowMs)
  b.strikes.push(now)
  if (b.strikes.length >= LIMITS.maxStrikes) {
    b.blockedUntil = now + LIMITS.cooldownMs
    b.strikes = []
  }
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
