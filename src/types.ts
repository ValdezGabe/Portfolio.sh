export type Role = 'user' | 'assistant'

/**
 * pending   – sent, waiting for the first token
 * streaming – tokens arriving
 * done      – complete; included in history sent to the server
 * blocked   – stopped by Aegis or the model's content filter
 * limited   – a rate/length/turn limit was hit
 * error     – network or server failure
 * excluded  – a user message whose reply failed; left out of history
 */
export type MessageStatus = 'pending' | 'streaming' | 'done' | 'blocked' | 'limited' | 'error' | 'excluded'

export interface ChatMessage {
  id: string
  role: Role
  content: string
  status: MessageStatus
  /** Friendly explanation shown for blocked / limited / error. */
  notice?: string
  /** Short tag shown with a notice, e.g. "aegis · inbound". */
  tag?: string
}

export interface WireMessage {
  role: Role
  content: string
}
