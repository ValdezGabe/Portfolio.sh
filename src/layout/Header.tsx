import { site } from '../config/site'
import type { Theme } from '../config/themes'
import { GitHubIcon, LinkedInIcon } from './icons'

interface Props {
  onReset?: () => void
  onAsk: (question: string) => void
  theme: Theme
  onCycleTheme: () => void
  busy?: boolean
}

const icon =
  'grid size-9 place-items-center rounded-md text-muted transition-colors hover:bg-raised hover:text-ink max-sm:hidden'

export function Header({ onReset, onAsk, theme, onCycleTheme, busy }: Props) {
  return (
    <header className="relative z-20">
      <div className="mx-auto grid h-14 max-w-6xl grid-cols-[1fr_auto] items-center gap-3 px-4 md:grid-cols-[1fr_auto_1fr]">
        <div className="flex min-w-0 items-center gap-3">
          {onReset && (
            <a href="/" className="shrink-0 font-mono text-[13px] font-medium text-ink max-sm:hidden">
              gabe<span className="text-accent">.</span>valdez
            </a>
          )}
          <span className="ai-badge" title="Replies are AI-generated from my profile">
            AI version of Gabe
          </span>
        </div>

        <nav aria-label="Ask about" className="hidden items-center gap-1 md:flex">
          {site.nav.map((item) => (
            <button
              key={item.label}
              type="button"
              disabled={busy}
              onClick={() => onAsk(item.question)}
              className="rounded-md px-2.5 py-1.5 font-mono text-[13px] text-muted transition-colors hover:bg-raised hover:text-mint disabled:opacity-40"
            >
              <span className="text-accent/70">~/</span>
              {item.label}
            </button>
          ))}
        </nav>

        <div className="flex items-center justify-end gap-0.5">
          {onReset && (
            <button
              type="button"
              onClick={onReset}
              className="mr-1 whitespace-nowrap rounded-md px-2.5 py-1.5 font-mono text-xs text-muted transition-colors hover:bg-raised hover:text-ink"
            >
              new chat
            </button>
          )}
          <a className={icon} href={site.github} target="_blank" rel="noopener noreferrer" aria-label="GitHub">
            <GitHubIcon className="size-4" />
          </a>
          <a className={icon} href={site.linkedin} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn">
            <LinkedInIcon className="size-4" />
          </a>
          <button
            type="button"
            onClick={onCycleTheme}
            aria-label={`Theme: ${theme.label}. Switch theme`}
            className="ml-1 inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-line-hi bg-surface/60 px-2.5 py-1 font-mono text-[11px] text-muted transition-colors hover:border-accent/60 hover:text-mint"
          >
            <span className="size-1.5 rounded-full bg-accent shadow-[0_0_8px_var(--color-accent)]" />
            {theme.label}
          </button>
        </div>
      </div>
    </header>
  )
}
