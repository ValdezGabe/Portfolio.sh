import { useCallback, useRef, useState } from 'react'
import { avatarConfig } from '../config/avatar.config'
import { site } from '../config/site'
import type { AvatarState } from '../avatar/engine'
import type { ChatMessage, WireMessage } from '../types'
import { streamChat } from './streamClient'

const BLOCKED_TEXT: Record<'inbound' | 'model' | 'offtopic', string> = {
  inbound:
    "The content filter flagged that message, so it never reached the model. If that was a real question, try rephrasing. I'm happy to talk about my projects, experience, or how to reach me.",
  model: "That one tripped the content filter on my end. Want to ask me something else?",
  offtopic: "I'm only here to talk about my work and background. Want to hear about my projects, experience, or certs?",
}

let idCounter = 0
const newId = () => `m${Date.now().toString(36)}${(idCounter++).toString(36)}`

export function useChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [streaming, setStreaming] = useState(false)
  const [avatarState, setAvatarState] = useState<AvatarState>('idle')
  const [announcement, setAnnouncement] = useState('')
  const abortRef = useRef<AbortController | null>(null)
  const messagesRef = useRef<ChatMessage[]>([])
  messagesRef.current = messages

  const patch = useCallback((id: string, fn: (m: ChatMessage) => ChatMessage) => {
    setMessages((ms) => ms.map((m) => (m.id === id ? fn(m) : m)))
  }, [])

  const glitch = useCallback(() => {
    setAvatarState('error')
    window.setTimeout(() => setAvatarState('idle'), avatarConfig.motion.glitchMs + 40)
  }, [])

  /** Synchronously appends the user's message, then streams the reply. */
  const send = useCallback(
    async (raw: string) => {
      const text = raw.trim()
      if (!text || abortRef.current) return

      const prior = messagesRef.current
      const userTurns = prior.filter((m) => m.role === 'user' && m.status !== 'excluded').length
      const userMsg: ChatMessage = { id: newId(), role: 'user', content: text, status: 'pending' }
      const botId = newId()

      if (userTurns >= site.limits.maxTurns) {
        setMessages([
          ...prior,
          { ...userMsg, status: 'excluded' },
          {
            id: botId,
            role: 'assistant',
            content: '',
            status: 'limited',
            tag: 'limit',
            notice: `We've hit the ${site.limits.maxTurns}-message limit for this chat. Start a new chat, or email me at ${site.email}.`,
          },
        ])
        return
      }

      const history: WireMessage[] = prior
        .filter((m) => m.status === 'done')
        .map(({ role, content }) => ({ role, content }))
      history.push({ role: 'user', content: text.slice(0, site.limits.maxMessageChars) })

      setMessages([...prior, userMsg, { id: botId, role: 'assistant', content: '', status: 'pending' }])
      setStreaming(true)
      setAnnouncement('')
      const controller = new AbortController()
      abortRef.current = controller

      let content = ''
      let outcome: 'done' | 'failed' | 'aborted' = 'aborted'

      try {
        for await (const ev of streamChat(history, controller.signal)) {
          if (ev.type === 'delta') {
            if (!content) setAvatarState('talking')
            content += ev.text
            const snapshot = content
            patch(botId, (m) => ({ ...m, content: snapshot, status: 'streaming' }))
          } else if (ev.type === 'done') {
            outcome = 'done'
          } else {
            outcome = 'failed'
            const notice =
              ev.type === 'blocked'
                ? BLOCKED_TEXT[ev.stage] ?? BLOCKED_TEXT.inbound
                : ev.message
            const tag =
              ev.type === 'blocked'
                ? ev.stage === 'offtopic' ? 'off topic' : `filter · ${ev.stage}`
                : ev.type === 'limit' ? 'limit' : 'error'
            const status = ev.type === 'blocked' ? 'blocked' : ev.type === 'limit' ? 'limited' : 'error'
            patch(botId, (m) => ({ ...m, content: '', status, notice, tag }))
            setAnnouncement(notice)
            break
          }
        }
      } finally {
        abortRef.current = null
        setStreaming(false)
      }

      if (outcome === 'done' || (outcome === 'aborted' && content)) {
        patch(botId, (m) => ({ ...m, status: 'done' }))
        patch(userMsg.id, (m) => ({ ...m, status: 'done' }))
        setAvatarState('idle')
        if (outcome === 'done') setAnnouncement(content)
        return
      }

      if (outcome === 'aborted' && controller.signal.aborted) {
        // Stopped before any text arrived: drop the empty pair quietly.
        setMessages((ms) => ms.filter((m) => m.id !== botId && m.id !== userMsg.id))
        setAvatarState('idle')
        return
      }

      if (outcome === 'aborted') {
        // Stream ended without a terminal event.
        const notice = "The connection dropped before I could answer. Try again?"
        patch(botId, (m) => ({ ...m, status: 'error', notice, tag: 'error' }))
        setAnnouncement(notice)
      }
      patch(userMsg.id, (m) => ({ ...m, status: 'excluded' }))
      glitch()
    },
    [patch, glitch],
  )

  const stop = useCallback(() => abortRef.current?.abort(), [])

  const reset = useCallback(() => {
    abortRef.current?.abort()
    setMessages([])
    setAvatarState('idle')
    setAnnouncement('')
  }, [])

  return { messages, streaming, avatarState, announcement, send, stop, reset }
}
