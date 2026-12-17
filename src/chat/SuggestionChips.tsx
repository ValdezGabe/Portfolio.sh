interface Props {
  items: readonly string[]
  onPick: (q: string) => void
  disabled?: boolean
  /** One horizontally scrolling row instead of wrapping. */
  row?: boolean
  /** Square mono chips for the landing dock. */
  variant?: 'pill' | 'dock'
  className?: string
}

export function SuggestionChips({ items, onPick, disabled, row, variant = 'pill', className = '' }: Props) {
  if (!items.length) return null
  return (
    <ul aria-label="Suggested questions" className={`flex gap-2 ${
        row
          ? '-mx-4 overflow-x-auto px-4 [scrollbar-width:none]'
          : variant === 'dock'
            ? 'overflow-x-auto [scrollbar-width:none] sm:flex-wrap sm:justify-center'
            : 'flex-wrap'
      } ${className}`}>
      {items.map((q) => (
        <li key={q} className="shrink-0">
          <button
            type="button"
            disabled={disabled}
            onClick={() => onPick(q)}
            className={
              variant === 'dock'
                ? 'whitespace-nowrap rounded-md border border-line bg-raised/70 px-3 py-1.5 font-mono text-[12.5px] text-muted transition-colors hover:border-accent/50 hover:text-mint disabled:opacity-40'
                : 'whitespace-nowrap rounded-full border border-line px-3 py-1.5 text-[13px] text-muted transition-colors hover:border-accent/50 hover:text-ink disabled:opacity-40'
            }
          >
            {variant === 'dock' && <span className="mr-1.5 text-accent/70">&gt;</span>}
            {q}
          </button>
        </li>
      ))}
    </ul>
  )
}
