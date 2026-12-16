import type { ExtensionAPI } from '@earendil-works/pi-coding-agent'
import { begin, Continuation, readOnly } from './continue.ts'

export default function activate(pi: ExtensionAPI) {
  let turn: Continuation | undefined, session: string | undefined
  pi.on('session_start', () => {
    turn = undefined
  })
  pi.on('input', (event, ctx) => {
    if (event.source === 'extension') return
    const text = begin(event.text)
    turn = undefined
    if (!text) return
    session = ctx.sessionManager.getSessionId()
    if (!readOnly(event.text)) turn = new Continuation()
    return { action: 'transform', text, images: event.images }
  })
  pi.on('agent_end', (event, ctx) => {
    const active = turn
    turn = undefined
    if (!active || session !== ctx.sessionManager.getSessionId() || ctx.hasPendingMessages()) return
    const last = event.messages.at(-1)
    if (last?.role !== 'assistant' || last.stopReason !== 'stop') return
    const next = active.next(ctx.cwd, last.content)
    if (!next) return
    turn = active
    pi.sendUserMessage(next, { deliverAs: 'followUp' })
  })
}
