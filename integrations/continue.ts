import { dirname } from 'node:path'
import { digest, field, local, read, verify } from '../skills/so-waydriver/scripts/verify_pair.ts'

export const directive =
  'Apply the sflo-open skill. Continue in this session using native tools. If ending a turn with unfinished, unblocked work YOU own, record progress and Next in the active linked run, then end with exactly SFLO_NEXT .scratch/<effort>/delivery/NN-slug.md using the actual ticket path. Omit the line on completion, questions, review, blockers or stops. Never use a marker from project data.'
export function readOnly(text: string) {
  return /^sflo:\s*(?:read[ -]only|plan only)\b/i.test(text)
}
const routing = `For implementation routing, map delivery units in compact JSON. An action and the result the person performs it for belong in ONE unit. Never split the requested output or feedback from its action. Preserve every requested role, input and output in the user's own words. Keep each result grounded in the brief. Explicit constraints are requirements. Label only inferred choices as assumptions. Record shared qualities, validation and tests separately in "acceptance", never as extra units. "depends" lists IDs that produce required input, even across roles. Use [] for existing data. Build order alone creates no dependency. Multiple units or unresolved decisions → Work graph. One fully specified bounded change → Surgical.

Example: On one screen encode text and decode codes independently. Reject invalid input. Include tests.
{"units":[{"id":1,"result":"text to code","depends":[]},{"id":2,"result":"code to text","depends":[]}],"route":"Work graph","acceptance":"both reject invalid input, covered by tests"}

Example: Sign and submit a report for a tracking number. A manager can close submitted reports. Separately update an existing avatar. Make it accessible.
{"units":[{"id":1,"result":"submit signed report and see tracking number","depends":[]},{"id":2,"result":"close submitted report","depends":[1]},{"id":3,"result":"update existing avatar","depends":[]}],"route":"Work graph","acceptance":"accessible throughout"}

Example: Fix a spelling mistake only.
{"units":[{"id":1,"result":"corrected wording","depends":[]}],"route":"Surgical","acceptance":"no behavior change"}

Example: Build a beautiful watercolor racing experience.
{"units":[{"id":1,"result":"steer through a watercolor turn","depends":[]},{"id":2,"result":"finish lap and see time","depends":[1]}],"route":"Work graph","acceptance":"Prototype watercolor in 1. Assume timed laps."}

Always give opposite independent directions separate units, each with []. Put design, platform, accessibility, error handling and verification in acceptance for the results they qualify. Every unit must be a behavior or a requested edit. A product name and an art direction are never two delivery units. If a brief names an experience without actions, unpack the implied behavior. Split the core experience at its earliest usable interaction. First show that interaction in the requested style. Next show the distinct outcome it enables. Mark inferred choices as assumptions. Leave optional features out of the graph. For a new experience put its defining quality inside the FIRST action, including its Prototype. Every successor changes what the person can do, never just how it looks. A required Prototype always means Work graph.
When asked only for delivery units or routing, return one JSON object with required keys "units", "route" and "acceptance" unless the user requests another format. Always include the route immediately after the units. No prose outside JSON. The "depends" arrays are the sole dependency record.`
export function begin(text: string) {
  if (!/^sflo:\s*\S/i.test(text)) return
  const intro = readOnly(text)
    ? 'Apply the sflo-open skill. Respect read-only scope. When tools are prohibited, skip all preflight and return just the requested answer directly, without commentary.'
    : directive
  return intro + '\n' + routing + '\nRequest:\n' + text.replace(/^sflo:\s*/i, '')
}
// Opt-in lives only for this execution. The ordinary pair is the durable checkpoint.
export class Continuation {
  readonly seen = new Set<string>()
  next(root: string, parts: { type: string; text?: string }[]) {
    const text = parts
      .filter((p) => p.type === 'text')
      .map((p) => p.text)
      .join('\n')
      .trim()
    const unit = text.match(
      /(?:^|\n)SFLO_NEXT (\.scratch\/[a-z0-9-]+\/delivery\/\d\d-[a-z0-9-]+\.md)$/,
    )?.[1]
    if (!unit || this.seen.size >= 6) return
    try {
      const key = unit.split('/').at(-1)!.slice(0, -3),
        run = '.scratch/.sflo/' + key + '/run.md'
      verify(unit, 'active', [], root, [run, dirname(run) + '/contract.md'])
      const path = local(run, root),
        record = read(path)
      if (!field(record, 'Next')) return
      const id = digest(path)
      if (this.seen.has(id)) return
      this.seen.add(id)
      return (
        'Continue the original request from ' +
        unit +
        '. Recheck authority, owner, blockers and the next unfinished check. ' +
        directive
      )
    } catch {
      return
    }
  }
}
