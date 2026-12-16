import test from 'node:test'
import assert from 'node:assert/strict'
import {
  mkdtempSync,
  mkdirSync,
  rmSync,
  readFileSync,
  writeFileSync,
  symlinkSync,
  existsSync,
} from 'node:fs'
import { spawnSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { claim } from '../skills/so-waydriver/scripts/claim.ts'
import { verify, read } from '../skills/so-waydriver/scripts/verify_pair.ts'
const effort = '.scratch/story',
  map = effort + '/map.md',
  plan = effort + '/delivery.md',
  unit = effort + '/delivery/01-show.md',
  run = '.scratch/.sflo/01-show/run.md'
const record = '01-show | Open: contrast | Probe: phone | Before: acceptance'
const decision = '01-show | Decision: dark ink | Evidence: phone | Effect: legible'
const create = () => claim(process.cwd(), 'story', '01-show', 'me', 'show total')
function setup(t) {
  const cwd = process.cwd(),
    dir = mkdtempSync(join(tmpdir(), 'claim-'))
  t.after(() => {
    process.chdir(cwd)
    rmSync(dir, { recursive: true, force: true })
  })
  process.chdir(dir)
  mkdirSync(effort, { recursive: true })
  writeFileSync(map, '[Delivery](delivery.md)\n' + record)
  writeFileSync(plan, '[show](delivery/01-show.md)\nPlanned: print total after show')
}
function change(path, a, b) {
  assert.ok(read(path).includes(a))
  writeFileSync(path, read(path).replace(a, b))
}
test('graph repairs together and before writes', (t) => {
  setup(t)
  writeFileSync(map, '')
  writeFileSync(plan, '')
  assert.throws(create, (e) =>
    ['delivery.md', '01-show.md', 'Decision'].every((s) => e.message.includes(s)),
  )
  assert.ok(!existsSync(unit) && !existsSync(run))
})
test('unexplained single unit, duplicate decisions and open scope block claim', (t) => {
  setup(t)
  const original = read(plan)
  writeFileSync(plan, original.split('\n')[0])
  assert.throws(create, /One unit/)
  writeFileSync(plan, original)
  change(map, record, record + '\n' + record)
  assert.throws(create, /uplicate/)
  change(map, record + '\n' + record, record.replace('acceptance', 'claim'))
  assert.throws(create, /before claim/)
  change(map, 'Before: claim', 'Before: later')
  assert.throws(create)
})
test('disconnected issue and wrong type', (t) => {
  setup(t)
  mkdirSync(effort + '/issues')
  const issue = effort + '/issues/idea.md'
  writeFileSync(issue, 'Type: Other')
  assert.throws(create, /idea.md/)
  writeFileSync(map, read(map) + '\n[idea](issues/idea.md)')
  assert.throws(create, /Type/)
  writeFileSync(issue, 'Type: Research')
  create()
  assert.throws(create)
  assert.throws(() => claim(process.cwd(), 'story', '01-next', 'x', 'show'))
})
test('paired recovery, reviewer and current evidence', (t) => {
  setup(t)
  create()
  assert.match(verify(unit), /Active pair verified/)
  const set = (a, b) => {
    for (const p of [unit, run]) change(p, a, b)
  }
  set('active', 'paused')
  assert.throws(() => verify(unit, 'paused'))
  set('Owner: me', 'Owner: none')
  verify(unit, 'paused')
  set('paused', 'active')
  set('Owner: none', 'Owner: me')
  writeFileSync('app.js', 'v1')
  mkdirSync('tests')
  writeFileSync('tests/a.js', 'test')
  writeFileSync(unit, read(unit) + 'Test: tests/a.js\n')
  const files = ['app.js', 'tests/a.js']
  assert.throws(() => verify(unit, 'active', ['app.js']))
  assert.throws(() => verify(unit, 'active', [...files, unit]))
  assert.throws(() => verify(unit, 'active', [...files, 'app.js']))
  const candidate = verify(unit, 'active', files).split('\n')[0]
  change(run, 'Candidate: not yet produced', candidate)
  set('active', 'waiting')
  set('Owner: me', 'Owner: none')
  verify(unit, 'waiting', files)
  set('waiting', 'accepted')
  change(unit, 'Evidence: pending', 'Evidence: report.md')
  writeFileSync('report.md', 'Reviewer: qa\nVerdict: pass\n' + candidate)
  assert.throws(() => verify(unit, 'accepted', files), /probe/)
  change(map, record, decision)
  verify(unit, 'accepted', files)
  change('report.md', 'pass', 'fail')
  assert.throws(() => verify(unit, 'accepted', files))
  change('report.md', 'fail', 'pass')
  change('report.md', candidate, 'Candidate: old')
  assert.throws(() => verify(unit, 'accepted', files))
  change('report.md', 'Candidate: old', candidate)
  writeFileSync('app.js', 'v2')
  assert.throws(() => verify(unit, 'accepted', files), /Candidate/)
  writeFileSync('app.js', 'v1')
  mkdirSync(effort + '/tests')
  writeFileSync(effort + '/tests/a', '')
  assert.throws(() => verify(unit, 'accepted', files), /effort-local/)
})
test('links, blockers, duplicate fields and contracts fail closed', (t) => {
  setup(t)
  create()
  for (const [p, a, b] of [
    [run, 'Unit:', 'Other:'],
    [run, 'Owner: me', 'Owner: me\nOwner: me'],
    [unit, 'Blocked by: none', 'Blocked by: stop'],
    [run, 'Contract: ', 'Contract: wrong'],
  ]) {
    const saved = readFileSync(p)
    change(p, a, b)
    assert.throws(() => verify(unit))
    writeFileSync(p, saved)
  }
})
test('reject linked folders', (t) => {
  setup(t)
  mkdirSync('target')
  symlinkSync(join(process.cwd(), 'target'), effort + '/delivery', 'junction')
  assert.throws(create, /ink/)
})

test('commands launched from a linked skill installation actually run', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'linked-install-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const link = join(dir, 'skills')
  symlinkSync(join(import.meta.dirname, '..', 'skills'), link, 'junction')
  for (const script of [
    'so-waydriver/scripts/claim.ts',
    'so-waydriver/scripts/verify_pair.ts',
    'sflo-open/scripts/factory.ts',
  ]) {
    const result = spawnSync(process.execPath, [join(link, script)], { encoding: 'utf8' })
    assert.equal(result.status, 1, script)
    assert.match(result.stdout + result.stderr, /Usage: node /)
  }
})
