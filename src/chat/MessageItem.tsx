import { memo } from 'react'
import { AsciiAvatar } from '../avatar/AsciiAvatar'
import type { AvatarPalette, AvatarState } from '../avatar/engine'
import type { ChatMessage } from '../types'
import { Markdown } from './Markdown'

interface Props {
  message: ChatMessage
  /** The newest assistant message gets the live avatar. */
  live: boolean
  avatarState: AvatarState
  palette: AvatarPalette
}

function Thinking() {
  return (
    <span className="thinking font-mono text-sm text-faint" aria-label="Thinking">
      <span>.</span>
      <span>.</span>
      <span>.</span>
    </span>
  )
}

export const MessageItem = memo(function MessageItem({ message, live, avatarState, palette }: Props) {
  if (message.role === 'user') {
    return (
      <li className="flex justify-end">
        <h2 className="sr-only">You said:</h2>
        <div
          className={`max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-br-md border border-accent/25 bg-accent/12 px-3.5 py-2.5 text-[15px] leading-relaxed text-ink ${
            message.status === 'excluded' ? 'opacity-60' : ''
          }`}
        >
          {message.content}
        </div>
      </li>
    )
  }

  const isNotice = message.status === 'blocked' || message.status === 'limited' || message.status === 'error'

  return (
    <li className="flex gap-3">
      <div className="w-12 shrink-0 pt-0.5">
        <AsciiAvatar
          size="small"
          palette={palette}
          state={live ? avatarState : 'idle'}
          live={live}
          intro={live}
          decorative
          className={`w-12 ${live ? 'vt-avatar' : ''}`}
        />
      </div>
      <div className="min-w-0 flex-1">
        <h2 className="mb-1 font-mono text-[11px] text-faint">
          gabe <span className="text-accent/80">(ai)</span>
        </h2>
        {isNotice ? (
          <div className="rounded-2xl rounded-tl-md border border-dashed border-line-hi bg-surface/60 px-3.5 py-2.5">
            {message.tag && (
              <p className="mb-1 font-mono text-[11px] uppercase text-mint/80">{message.tag}</p>
            )}
            <p className="text-[15px] leading-relaxed text-muted">{message.notice}</p>
          </div>
        ) : (
          <div className="rounded-2xl rounded-tl-md border border-line bg-surface px-3.5 py-2.5 text-[15px] leading-relaxed text-ink/90">
            {message.content ? <Markdown text={message.content} /> : <Thinking />}
          </div>
        )}
      </div>
    </li>
  )
})
