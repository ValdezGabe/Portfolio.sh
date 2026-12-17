import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { site } from '../config/site'
import { ArrowUpIcon, StopIcon } from '../layout/icons'

interface Props {
  onSend: (text: string) => void
  onStop?: () => void
  streaming?: boolean
  autoFocus?: boolean
  placeholder?: string
  /** Borderless with a `$` prompt, for use inside the landing dock. */
  variant?: 'default' | 'dock'
}

export function Composer({ onSend, onStop, streaming = false, autoFocus, placeholder, variant = 'default' }: Props) {
  const [text, setText] = useState('')
  const ref = useRef<HTMLTextAreaElement>(null)
  const id = useId()
  const max = site.limits.maxMessageChars

  // Auto-grow up to ~6 lines.
  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`
  }, [text])

  useEffect(() => {
    // Don't pop the keyboard on touch devices.
    if (autoFocus && !window.matchMedia('(pointer: coarse)').matches) ref.current?.focus()
  }, [autoFocus])

  const submit = (e?: FormEvent) => {
    e?.preventDefault()
    if (streaming || !text.trim()) return
    onSend(text)
    setText('')
  }

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) submit(e)
  }

  const near = text.length > max * 0.8

  return (
    <form onSubmit={submit} className="w-full">
      <label htmlFor={id} className="sr-only">
        Message
      </label>
      <div
        className={
          variant === 'dock'
            ? 'flex items-end gap-2 rounded-lg border border-transparent bg-bg/40 py-1.5 pl-3 pr-1.5 transition-colors focus-within:border-accent/40'
            : 'flex items-end gap-2 rounded-xl border border-line bg-surface py-2 pl-3.5 pr-2 transition-colors focus-within:border-accent/60'
        }
      >
        {variant === 'dock' && (
          <span aria-hidden="true" className="select-none py-1.5 font-mono text-[15px] leading-6 text-accent">
            $
          </span>
        )}
        <textarea
          id={id}
          ref={ref}
          rows={1}
          value={text}
          maxLength={max}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder={placeholder ?? 'Ask about my projects, experience, certs…'}
          enterKeyHint="send"
          className={`max-h-40 min-h-6 flex-1 resize-none bg-transparent py-1.5 text-[15px] leading-6 text-ink placeholder:text-faint focus:outline-none ${variant === 'dock' ? 'font-mono text-[14px]' : ''}`}
        />
        {streaming ? (
          <button
            type="button"
            onClick={onStop}
            aria-label="Stop generating"
            className="grid size-9 shrink-0 place-items-center rounded-lg border border-line text-muted transition-colors hover:border-accent/60 hover:text-ink"
          >
            <StopIcon className="size-4" />
          </button>
        ) : (
          <button
            type="submit"
            disabled={!text.trim()}
            aria-label="Send message"
            className="grid size-9 shrink-0 place-items-center rounded-lg bg-accent text-bg transition-[opacity,background-color] hover:bg-accent-hi disabled:opacity-30"
          >
            <ArrowUpIcon className="size-4" />
          </button>
        )}
      </div>
      {near && (
        <p className="mt-1 text-right font-mono text-[11px] text-faint" aria-live="polite">
          {text.length}/{max}
        </p>
      )}
    </form>
  )
}
