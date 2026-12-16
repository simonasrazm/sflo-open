import type { Plugin } from '@opencode/plugin'
import { begin, Continuation, readOnly } from './continue.ts'

export default {
  id: 'sflo-open',
  async setup(ctx) {
    const sessions = new Map<string, Continuation>()
    const prompt = await ctx.session.hook('prompt', (event) => {
      const text = begin(event.prompt.text)
      sessions.delete(event.sessionID)
      if (!text) return
      const planning = readOnly(event.prompt.text)
      event.prompt.text = text
      const skills = (event.prompt.skills ??= [])
      if (!skills.some((s) => s.id === 'sflo-open'))
        skills.push({ id: 'sflo-open' as (typeof skills)[number]['id'] })
      if (!planning) sessions.set(event.sessionID, new Continuation())
    })
    const idle = await ctx.session.hook('experimental.idle', async ({ sessionID, background }) => {
      const turn = sessions.get(sessionID)
      if (!turn || background.length) return
      const last = (await ctx.session.context({ sessionID })).at(-1)
      if (turn !== sessions.get(sessionID)) return
      sessions.delete(sessionID)
      if (last?.type !== 'assistant' || last.finish !== 'stop' || last.error) return
      const text = turn.next(ctx.location.directory, last.content)
      if (!text) return
      sessions.set(sessionID, turn)
      try {
        await ctx.session.synthetic({ sessionID, text, description: 'Continue verified SFLO unit' })
      } catch (e) {
        sessions.delete(sessionID)
        throw e
      }
    })
    return async () => {
      sessions.clear()
      await idle.dispose()
      await prompt.dispose()
    }
  },
} satisfies Plugin.Plugin
