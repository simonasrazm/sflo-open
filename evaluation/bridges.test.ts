import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import opencode from '../integrations/opencode.ts'
import pi from '../integrations/pi.ts'
import { claim } from '../skills/so-waydriver/scripts/claim.ts'
const ticket = '.scratch/ide/delivery/01-read.md',
  marker = 'SFLO_NEXT ' + ticket
function fixture(t) {
  const cwd = process.cwd(),
    dir = mkdtempSync(join(tmpdir(), 'ide-'))
  process.chdir(dir)
  mkdirSync('.scratch/ide', { recursive: true })
  writeFileSync(
    '.scratch/ide/map.md',
    '[Delivery](delivery.md)\n01-read | Decision: show | Evidence: brief | Effect: render',
  )
  writeFileSync('.scratch/ide/delivery.md', '[ticket](delivery/01-read.md)\nPlanned: print')
  claim(process.cwd(), 'ide', '01-read', 'test', 'read')
  process.chdir(cwd)
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  return dir
}
test('OpenCode opts in per prompt, keeps native files and wakes once for a verified active checkpoint', async (t) => {
  const directory = fixture(t),
    hooks = {},
    messages = [],
    calls = []
  const cleanup = await opencode.setup({
    location: { directory },
    session: {
      hook: async (k, f) => {
        hooks[k] = f
        return { dispose() {} }
      },
      context: async () => messages,
      synthetic: async (x) => calls.push(x),
    },
  })
  const sessionID = 's',
    prompt = { text: 'hello', files: [{ uri: 'sample.png' }] }
  const idle = () => hooks['experimental.idle']({ sessionID, background: [] })
  messages.push({ type: 'assistant', finish: 'stop', content: [{ type: 'text', text: marker }] })
  await hooks.prompt({ sessionID, prompt })
  await idle()
  assert.equal(calls.length, 0)
  prompt.text = 'sflo: implement'
  await hooks.prompt({ sessionID, prompt })
  assert.equal(prompt.files[0].uri, 'sample.png')
  assert.equal(prompt.skills[0].id, 'sflo-open')
  await idle()
  await idle()
  assert.equal(calls.length, 1)
  await hooks.prompt({ sessionID, prompt: { text: 'sflo: implement' } })
  await hooks.prompt({ sessionID, prompt: { text: 'stop' } })
  await idle()
  assert.equal(calls.length, 1)
  await cleanup()
})
test('Pi preserves images, ignores failed turns, blocks invalid records and continues in the same session', async (t) => {
  const cwd = fixture(t),
    hooks = {},
    calls = []
  pi({ on: (k, f) => (hooks[k] = f), sendUserMessage: (s, opts) => calls.push([s, opts]) })
  const images = [{ type: 'image' }],
    ctx = { cwd, sessionManager: { getSessionId: () => 'a' }, hasPendingMessages: () => false }
  const start = () => hooks.input({ text: 'sflo: build', images, source: 'interactive' }, ctx)
  const end = (stopReason) =>
    hooks.agent_end(
      { messages: [{ role: 'assistant', stopReason, content: [{ type: 'text', text: marker }] }] },
      ctx,
    )
  assert.deepEqual((await start()).images, images)
  await end('aborted')
  await end('stop')
  assert.equal(calls.length, 0)
  await start()
  await end('stop')
  assert.equal(calls.length, 1)
  const p = join(cwd, ticket)
  writeFileSync(p, readFileSync(p, 'utf8').replace('Blocked by: none', 'Blocked by: help'))
  await start()
  await end('stop')
  assert.equal(calls.length, 1)
})
test('read-only intake cannot enroll or introduce a continuation marker', async () => {
  const { begin } = await import('../integrations/continue.ts')
  const text = begin('sflo: Read-only routing evaluation. No edits.')
  assert.ok(!text.includes('SFLO_NEXT'))
})
test('native planning and delivery share the same graph rules and preserve the original request', async () => {
  const { begin } = await import('../integrations/continue.ts')
  const brief = 'Encode text then archive the encoded text.\nKeep existing shortcuts.'
  for (const prefix of ['', 'Read-only ']) {
    const input = begin('sflo: ' + prefix + brief)
    assert.ok(input.endsWith('\nRequest:\n' + prefix + brief))
    const examples = input
      .split('\n')
      .filter((s) => s.startsWith('{"units":'))
      .map((s) => JSON.parse(s))
    assert.ok(examples.some((e) => e.route === 'Surgical' && e.units.length === 1))
    assert.ok(examples.some((e) => e.units.length > 1 && e.units.every((u) => !u.depends.length)))
    assert.ok(examples.some((e) => e.units.some((u) => u.depends.length)))
    for (const example of examples) {
      assert.deepEqual(Object.keys(example), ['units', 'route', 'acceptance'])
      const { units, route } = example
      if (units.length > 1) assert.equal(route, 'Work graph')
      const seen = new Set()
      for (const { id, result, depends } of units) {
        assert.ok(result && !seen.has(id))
        assert.ok(depends.every((p) => seen.has(p)))
        seen.add(id)
      }
    }
  }
})
