import { MenuIcon } from './icons'

interface Props {
  onOpenMenu: () => void
  onReset?: () => void
}

/** Mobile-only top bar. On lg+ everything here lives in the sidebar. */
export function Header({ onOpenMenu, onReset }: Props) {
  return (
    <header className="relative z-20 lg:hidden">
      <div className="flex h-14 items-center gap-2 px-3">
        <button
          type="button"
          onClick={onOpenMenu}
          aria-label="Open menu"
          className="grid size-9 place-items-center rounded-md text-muted transition-colors hover:bg-raised hover:text-ink"
        >
          <MenuIcon className="size-5" />
        </button>
        <span className="ai-badge" title="Replies are AI-generated from my profile">
          AI version of Gabe
        </span>
        {onReset && (
          <button
            type="button"
            onClick={onReset}
            className="ml-auto whitespace-nowrap rounded-md px-3 py-2.5 font-mono text-xs text-muted transition-colors hover:bg-raised hover:text-ink"
          >
            new chat
          </button>
        )}
      </div>
    </header>
  )
}
