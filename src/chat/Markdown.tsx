import { Fragment, type ReactNode } from 'react'

/**
 * Tiny, safe Markdown subset for model replies: paragraphs, bullet/numbered
 * lists, **bold**, `code`, [links](https://…), bare URLs and emails.
 * Builds React elements only — no HTML injection.
 */

const INLINE =
  /(`[^`\n]+`)|(\*\*[^*\n]+\*\*)|(\[([^\]\n]+)\]\(([^)\s]+)\))|(https?:\/\/[^\s<>()]+[^\s<>().,;:!?'"])|([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})/g

function safeHref(url: string): string | null {
  if (/^mailto:/i.test(url)) return url
  try {
    const u = new URL(url)
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : null
  } catch {
    return null
  }
}

function A({ href, children }: { href: string; children: ReactNode }) {
  const external = !href.startsWith('mailto:')
  return (
    <a
      href={href}
      className="text-mint underline decoration-mint/40 underline-offset-2 hover:decoration-mint"
      {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
    >
      {children}
    </a>
  )
}

function inline(text: string): ReactNode[] {
  const out: ReactNode[] = []
  let last = 0
  let k = 0
  for (const m of text.matchAll(INLINE)) {
    const i = m.index ?? 0
    if (i > last) out.push(text.slice(last, i))
    const [all, code, bold, link, label, url, bare, email] = m
    if (code) {
      out.push(
        <code key={k++} className="rounded bg-raised px-1 py-0.5 font-mono text-[0.88em] text-mint">
          {code.slice(1, -1)}
        </code>,
      )
    } else if (bold) {
      out.push(<strong key={k++} className="font-semibold text-ink">{bold.slice(2, -2)}</strong>)
    } else if (link) {
      const href = safeHref(url)
      out.push(href ? <A key={k++} href={href}>{label}</A> : label)
    } else if (bare) {
      const href = safeHref(bare)
      out.push(href ? <A key={k++} href={href}>{bare.replace(/^https?:\/\/(www\.)?/, '')}</A> : bare)
    } else if (email) {
      out.push(<A key={k++} href={`mailto:${email}`}>{email}</A>)
    } else {
      out.push(all)
    }
    last = i + all.length
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}

export function Markdown({ text }: { text: string }) {
  const blocks: ReactNode[] = []
  const lines = text.replace(/\r/g, '').split('\n')
  let para: string[] = []
  let list: { ordered: boolean; items: string[] } | null = null
  let k = 0

  const flushPara = () => {
    if (para.length) {
      blocks.push(
        <p key={k++}>
          {para.map((l, i) => (
            <Fragment key={i}>
              {i > 0 && <br />}
              {inline(l)}
            </Fragment>
          ))}
        </p>,
      )
      para = []
    }
  }
  const flushList = () => {
    if (list) {
      const items = list.items.map((it, i) => <li key={i}>{inline(it)}</li>)
      blocks.push(
        list.ordered ? (
          <ol key={k++} className="list-decimal space-y-1 pl-5 marker:text-faint">{items}</ol>
        ) : (
          <ul key={k++} className="list-disc space-y-1 pl-5 marker:text-accent">{items}</ul>
        ),
      )
      list = null
    }
  }

  for (const line of lines) {
    const bullet = /^\s*[-*•]\s+(.*)$/.exec(line)
    const num = /^\s*\d+[.)]\s+(.*)$/.exec(line)
    if (bullet || num) {
      flushPara()
      const ordered = !!num
      if (!list || list.ordered !== ordered) {
        flushList()
        list = { ordered, items: [] }
      }
      list.items.push((bullet ?? num)![1])
    } else if (!line.trim()) {
      flushPara()
      flushList()
    } else {
      flushList()
      // Treat markdown headings as bold lines; chat replies shouldn't shout.
      const h = /^#{1,6}\s+(.*)$/.exec(line)
      para.push(h ? `**${h[1]}**` : line)
    }
  }
  flushPara()
  flushList()

  return <div className="space-y-3 [overflow-wrap:anywhere]">{blocks}</div>
}
