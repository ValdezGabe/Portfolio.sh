import { useEffect, useRef } from 'react'
import type { AvatarPalette, AvatarState } from '../avatar/engine'
import { site } from '../config/site'
import type { ChatMessage } from '../types'
import { Composer } from './Composer'
import { MessageItem } from './MessageItem'
import { SuggestionChips } from './SuggestionChips'

interface Props {
  messages: ChatMessage[]
  streaming: boolean
  avatarState: AvatarState
  onSend: (text: string) => void
  onStop: () => void
  palette: AvatarPalette
}

export function ChatView({ messages, streaming, avatarState, onSend, onStop, palette }: Props) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const pinned = useRef(true)

  const lastAssistant = [...messages].reverse().find((m) => m.role === 'assistant')?.id
  const asked = new Set(messages.filter((m) => m.role === 'user').map((m) => m.content))
  const remaining = site.suggestions.filter((q) => !asked.has(q))

  // Keep scrolled to the bottom while new text arrives, unless the reader scrolled up.
  useEffect(() => {
    const el = scrollRef.current
    if (el && pinned.current) el.scrollTop = el.scrollHeight
  }, [messages])

  const onScroll = () => {
    const el = scrollRef.current
    if (el) pinned.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80
  }

  return (
    <main className="flex min-h-0 flex-1 flex-col">
      <div ref={scrollRef} onScroll={onScroll} className="min-h-0 flex-1 overflow-y-auto">
        <h1 className="sr-only">Chat with an AI version of Gabe Valdez</h1>
        <ol className="mx-auto max-w-2xl space-y-6 px-4 py-6">
          {messages.map((m) => (
            <MessageItem key={m.id} message={m} live={m.id === lastAssistant} avatarState={avatarState} palette={palette} />
          ))}
        </ol>
      </div>

      <div className="border-t border-line/70 bg-bg/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-md">
        <div className="mx-auto max-w-2xl px-4 pb-3 pt-3">
          {!streaming && remaining.length > 0 && (
            <SuggestionChips items={remaining} onPick={onSend} row className="mb-3" />
          )}
          <Composer onSend={onSend} onStop={onStop} streaming={streaming} autoFocus placeholder="Ask a follow-up…" />
          <p className="mt-2 font-mono text-[11px] leading-relaxed text-faint">
            AI answers can be wrong. For anything important,{' '}
            <a href={`mailto:${site.email}`} className="underline decoration-faint/50 underline-offset-2 hover:text-muted">
              email me
            </a>
            .
          </p>
        </div>
      </div>
    </main>
  )
}
