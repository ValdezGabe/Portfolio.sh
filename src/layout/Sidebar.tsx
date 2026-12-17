import { useEffect, useRef } from 'react'
import { site } from '../config/site'
import type { Theme } from '../config/themes'
import { CloseIcon, GitHubIcon, LinkedInIcon, MailIcon, PlusIcon } from './icons'

interface Props {
  /** Id of the entry whose question was asked last, highlighted. */
  activeId: string | null
  onPick: (id: string, question: string) => void
  onNewChat?: () => void
  busy?: boolean
  theme: Theme
  onCycleTheme: () => void
  /** Mobile drawer state. On lg+ the sidebar is always shown. */
  open: boolean
  onClose: () => void
}

type Entry = { id: string; label: string; question: string }

const iconLink =
  'grid size-8 place-items-center rounded-md text-muted transition-colors hover:bg-raised hover:text-ink'

export function Sidebar({ activeId, onPick, onNewChat, busy, theme, onCycleTheme, open, onClose }: Props) {
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  const item = (e: Entry, branch?: '├─' | '└─') => {
    const active = e.id === activeId
    return (
      <li key={e.id}>
        <button
          type="button"
          disabled={busy}
          onClick={() => onPick(e.id, e.question)}
          aria-current={active ? 'true' : undefined}
          title={e.question}
          className={`group flex w-full items-center rounded-md px-2 py-2 text-left lg:py-1.5 font-mono text-[13px] transition-colors disabled:opacity-40 ${
            active ? 'bg-raised text-mint' : 'text-muted hover:bg-raised/70 hover:text-mint'
          }`}
        >
          {branch ? (
            <span aria-hidden="true" className="mr-1.5 text-faint">
              {branch}
            </span>
          ) : (
            <span aria-hidden="true" className={active ? 'text-accent' : 'text-accent/70'}>
              ~/
            </span>
          )}
          <span className="truncate">{e.label}</span>
          {active && <span aria-hidden="true" className="ml-auto size-1.5 shrink-0 rounded-full bg-accent shadow-[0_0_8px_var(--color-accent)]" />}
        </button>
      </li>
    )
  }

  return (
    <>
      {/* Mobile backdrop */}
      <button
        type="button"
        aria-label="Close menu"
        tabIndex={-1}
        onClick={onClose}
        className={`fixed inset-0 z-30 bg-black/60 backdrop-blur-sm transition-opacity lg:hidden ${
          open ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
      />

      <aside
        aria-label="Sections"
        className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-line bg-surface transition-transform duration-200 lg:static lg:z-auto lg:w-64 lg:translate-x-0 lg:bg-surface/60 ${
          open ? 'translate-x-0' : '-translate-x-full max-lg:invisible'
        }`}
      >
        <div className="flex h-14 shrink-0 items-center gap-2 px-4">
          <a href="/" className="font-mono text-[13px] font-medium text-ink">
            gabe<span className="text-accent">.</span>valdez
          </a>
          <span className="ai-badge ml-auto" title="Replies are AI-generated from my profile">
            AI
          </span>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="grid size-8 place-items-center rounded-md text-muted hover:bg-raised hover:text-ink lg:hidden"
          >
            <CloseIcon className="size-4" />
          </button>
        </div>

        <div className="px-3 pb-2">
          <button
            type="button"
            onClick={onNewChat}
            disabled={!onNewChat}
            className="flex w-full items-center gap-2 rounded-md border border-line-hi px-2.5 py-2 font-mono text-[13px] text-muted transition-colors hover:border-accent/60 hover:text-mint disabled:pointer-events-none disabled:opacity-40"
          >
            <PlusIcon className="size-3.5" />
            new chat
          </button>
        </div>

        <nav aria-label="Ask about" className="min-h-0 flex-1 overflow-y-auto px-3 py-2 [scrollbar-width:thin]">
          <ul className="space-y-0.5">
            {site.sidebar.map((section) => (
              <li key={section.id}>
                <ul>{item(section)}</ul>
                {'items' in section && (
                  <ul className="mb-2 ml-3">
                    {section.items.map((child, i) => item(child, i === section.items.length - 1 ? '└─' : '├─'))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex shrink-0 items-center gap-0.5 border-t border-line px-3 py-2.5">
          <a className={iconLink} href={site.github} target="_blank" rel="noopener noreferrer" aria-label="GitHub">
            <GitHubIcon className="size-4" />
          </a>
          <a className={iconLink} href={site.linkedin} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn">
            <LinkedInIcon className="size-4" />
          </a>
          <a className={iconLink} href={`mailto:${site.email}`} aria-label="Email">
            <MailIcon className="size-4" />
          </a>
          <button
            type="button"
            onClick={onCycleTheme}
            aria-label={`Theme: ${theme.label}. Switch theme`}
            className="ml-auto inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-line-hi bg-bg/60 px-2.5 py-1 font-mono text-[11px] text-muted transition-colors hover:border-accent/60 hover:text-mint"
          >
            <span className="size-1.5 rounded-full bg-accent shadow-[0_0_8px_var(--color-accent)]" />
            {theme.label}
          </button>
        </div>
      </aside>
    </>
  )
}
