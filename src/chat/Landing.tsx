import { AsciiAvatar } from '../avatar/AsciiAvatar'
import type { AvatarState } from '../avatar/engine'
import { site } from '../config/site'
import type { Theme } from '../config/themes'
import { Composer } from './Composer'
import { SuggestionChips } from './SuggestionChips'

interface Props {
  onSend: (text: string) => void
  avatarState: AvatarState
  theme: Theme
}

export function Landing({ onSend, avatarState, theme }: Props) {
  return (
    <main className="relative flex min-h-0 flex-1 flex-col items-center overflow-hidden">
      <div aria-hidden="true" className="horizon" />
      <div aria-hidden="true" className="grid-floor" />

      <div className="relative z-10 w-full overflow-hidden px-4 pt-1 text-center sm:pt-3">
        <h1 className="crt-title whitespace-nowrap text-[clamp(44px,17vw,132px)]">
          GABE VALDEZ
        </h1>
        <p className="mt-2 font-mono text-[12px] text-accent sm:text-sm">
          cybersecurity @ oregon state <span className="text-faint">·</span> soc analyst{' '}
          <span className="text-faint">·</span> building aegis
        </p>
      </div>

      <div className="portrait relative z-10 flex min-h-0 w-full flex-1 justify-center px-4 pt-2">
        <AsciiAvatar
          size="large"
          state={avatarState}
          trackPointer
          palette={theme.avatar}
          align="end"
          className="vt-avatar h-full max-h-[1100px] max-w-full"
        />
      </div>

      <div className="relative z-20 -mt-14 w-full max-w-3xl px-4 pb-4 sm:-mt-24 sm:pb-6">
        <div className="rounded-xl border border-line-hi bg-surface/85 p-2.5 shadow-[0_0_48px_-16px_var(--color-accent)] backdrop-blur-md sm:p-3">
          <SuggestionChips items={site.suggestions} onPick={onSend} variant="dock" className="mb-2.5" />
          <Composer onSend={onSend} autoFocus variant="dock" placeholder="ask about gabe…" />
        </div>
        <p className="mt-2.5 text-center font-mono text-[11px] text-faint">
          an AI version of me, answering from my profile <span className="text-accent/60">·</span> secured by{' '}
          <a
            href={site.aegisRepo}
            target="_blank"
            rel="noopener noreferrer"
            className="text-muted underline decoration-accent/40 underline-offset-2 hover:text-mint"
          >
            aegis
          </a>
        </p>
      </div>
    </main>
  )
}
