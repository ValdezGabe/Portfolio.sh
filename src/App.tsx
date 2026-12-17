import { useCallback, useState } from 'react'
import { flushSync } from 'react-dom'
import { getAsciiGrid } from './avatar/sampleImage'
import { avatarConfig } from './config/avatar.config'
import { ChatView } from './chat/ChatView'
import { Landing } from './chat/Landing'
import { useChat } from './chat/useChat'
import { Header } from './layout/Header'
import { Sidebar } from './layout/Sidebar'
import { usePrefersReducedMotion } from './lib/usePrefersReducedMotion'
import { useTheme } from './lib/useTheme'

// Warm the small portrait during idle time so the landing → chat handoff is instant.
const warmSmall = () => void getAsciiGrid(avatarConfig.cols.small).catch(() => {})
if ('requestIdleCallback' in window) requestIdleCallback(warmSmall, { timeout: 3000 })
else setTimeout(warmSmall, 1500)

export default function App() {
  const chat = useChat()
  const { theme, cycle } = useTheme()
  const reduced = usePrefersReducedMotion()
  const started = chat.messages.length > 0
  const [activeId, setActiveId] = useState<string | null>(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const closeMenu = useCallback(() => setMenuOpen(false), [])

  /** Landing → chat: morph the big portrait into the first small avatar. */
  const startChat = (text: string) => {
    if (reduced || !document.startViewTransition) {
      void chat.send(text)
      return
    }
    const t = document.startViewTransition(async () => {
      flushSync(() => {
        void chat.send(text)
      })
      // Let the new small avatar draw its first frame (it draws synchronously
      // once its preloaded grid resolves) before the "after" snapshot.
      // rAF can't be used here: rendering is paused during this callback.
      await new Promise((r) => setTimeout(r, 80))
    })
    // An aborted transition (e.g. viewport resize) is harmless; the DOM update still applies.
    t.ready.catch(() => {})
    t.finished.catch(() => {})
  }

  /** Typed messages clear the sidebar highlight; sidebar picks set it. */
  const ask = (text: string) => (started ? chat.send(text) : startChat(text))
  const typed = (text: string) => {
    setActiveId(null)
    void ask(text)
  }
  const pick = (id: string, question: string) => {
    setActiveId(id)
    setMenuOpen(false)
    void ask(question)
  }
  const reset = () => {
    setActiveId(null)
    setMenuOpen(false)
    chat.reset()
  }

  return (
    <div className="crt flex h-dvh">
      <Sidebar
        activeId={activeId}
        onPick={pick}
        onNewChat={started ? reset : undefined}
        busy={chat.streaming}
        theme={theme}
        onCycleTheme={cycle}
        open={menuOpen}
        onClose={closeMenu}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header onOpenMenu={() => setMenuOpen(true)} onReset={started ? reset : undefined} />
        {started ? (
          <ChatView
            messages={chat.messages}
            streaming={chat.streaming}
            avatarState={chat.avatarState}
            onSend={typed}
            onStop={chat.stop}
            palette={theme.avatar}
          />
        ) : (
          <Landing onSend={typed} avatarState={chat.avatarState} theme={theme} />
        )}
      </div>
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {chat.announcement}
      </div>
    </div>
  )
}
