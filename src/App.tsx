import { flushSync } from 'react-dom'
import { getAsciiGrid } from './avatar/sampleImage'
import { avatarConfig } from './config/avatar.config'
import { ChatView } from './chat/ChatView'
import { Landing } from './chat/Landing'
import { useChat } from './chat/useChat'
import { Header } from './layout/Header'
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

  return (
    <div className="crt flex h-dvh flex-col">
      <Header
        onReset={started ? chat.reset : undefined}
        onAsk={started ? chat.send : startChat}
        busy={chat.streaming}
        theme={theme}
        onCycleTheme={cycle}
      />
      {started ? (
        <ChatView
          messages={chat.messages}
          streaming={chat.streaming}
          avatarState={chat.avatarState}
          onSend={chat.send}
          onStop={chat.stop}
          palette={theme.avatar}
        />
      ) : (
        <Landing onSend={startChat} avatarState={chat.avatarState} theme={theme} />
      )}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {chat.announcement}
      </div>
    </div>
  )
}
