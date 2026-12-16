import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync, readFileSync, existsSync, mkdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  changes,
  graph,
  planningBrief,
  drive,
  resume,
  context,
  paths,
  saveState,
} from '../skills/sflo-open/scripts/factory.ts'
import { OpenCode, locked } from '../skills/sflo-open/scripts/opencode.ts'
import { read, verify } from '../skills/so-waydriver/scripts/verify_pair.ts'
const plan = {
  units: [
    { slug: 'count', result: 'Count items', depends: [] },
    { slug: 'total', result: 'Total selected items', depends: ['count'] },
  ],
}
const request = 'Count then total, maximum 999'
const ok = { verdict: 'pass', evidence: 'observed 3' }
const example = { observation: 'maximum 999', acceptance: 'use 999' }
const edit = '<<<FILE tests/test.js>>>\ncheck(3)\n<<<END>>>\n<<<FILE app.js>>>\nshow(3)\n<<<END>>>'
function setup(t) {
  const old = process.cwd(),
    dir = mkdtempSync(join(tmpdir(), 'factory-'))
  t.after(() => {
    process.chdir(old)
    rmSync(dir, { recursive: true, force: true })
  })
  const checker = join(dir, 'check.cjs')
  mkdirSync(join(dir, 'app'))
  process.chdir(join(dir, 'app'))
  writeFileSync(
    checker,
    "const fs=require('fs'),stage=process.argv[2];console.log(stage,fs.existsSync('app.js')?'app':'empty');if(stage==='destination'&&!fs.existsSync('.scratch/again')){fs.writeFileSync('.scratch/again','');process.exit(1)}process.exit(fs.existsSync('app.js')?0:1)",
  )
  return checker
}
function script(...answers: any[]) {
  const calls: string[] = []
  return {
    calls,
    ask: async (dir, title, prompt) => {
      calls.push(title + ' ' + prompt)
      assert.ok(answers.length, 'No script for ' + title)
      const a = answers.shift()
      if (typeof a === 'function') return a()
      return { id: title, answer: typeof a === 'string' ? a : JSON.stringify(a) }
    },
  }
}
test('reject invalid dependencies, malformed graph or missing result', () => {
  for (const bad of [
    {},
    { units: [] },
    { units: plan.units.slice(1) },
    { units: [plan.units[0], plan.units[0]] },
    { units: [{ ...plan.units[0], depends: ['count'] }, plan.units[1]] },
  ])
    assert.throws(() => graph(JSON.stringify(bad)))
})
test('separate the explicitly marked automation contract from delivery results', () => {
  assert.equal(
    planningBrief('Show a total.\nAutomation contract: write tests/index.html'),
    'Show a total.',
  )
  assert.throws(
    () =>
      graph(
        JSON.stringify({
          units: [
            ...plan.units,
            { slug: 'input-validation', result: 'reject invalid inputs', depends: ['count', 'total'] },
          ],
        }),
      ),
    /acceptance/,
  )
  assert.equal(planningBrief('Write a test runner.'), 'Write a test runner.')
  assert.throws(
    () =>
      graph(
        JSON.stringify({
          units: [
            plan.units[0],
            {
              slug: 'test-counter',
              result: 'verify with automated tests reporting PASS or FAIL',
              depends: ['count'],
            },
          ],
        }),
      ),
    /acceptance/,
  )
})
test('accept only complete, bounded edits inside project', (t) => {
  setup(t)
  for (const name of [
    '../test.js',
    'nul.txt',
    'node_modules/lib.js',
    'package.json',
    'x.sh',
    'C:/x.js',
    '.scratch/test.js',
    'opencode.json',
  ])
    assert.throws(() => changes(edit.replace('app.js', name)))
  assert.throws(() => changes(edit.slice(0, -2)))
  assert.throws(() => changes(edit.replace('check(3)', 'assert(true)')))
  assert.throws(() => changes(edit + '\n' + edit))
  writeFileSync('app.js', 'one\none\n  two\n')
  const patch = '<<<EDIT app.js>>>\n  two\n<<<WITH>>>\nyes\n<<<END>>>'
  assert.equal(changes(patch)['app.js'], 'one\none\nyes\n')
  assert.throws(() => changes(patch.replace('  two', 'two')))
  assert.throws(() => changes(patch.replace('  two', 'one')))
  assert.match(read('app.js'), /two/)
  assert.throws(
    () => changes('<<<APPEND missing.css>>>\nx{}\n<<<END>>>'),
    /Missing project file: missing.css/,
  )
  writeFileSync('x.css', 'a{}')
  assert.equal(changes('<<<APPEND x.css>>>\nb{}\n<<<END>>>')['x.css'], 'a{}\n\nb{}\n')
})
test('diagnosis, red before code, failed QA and integration, restart and drift', async (t) => {
  const checker = setup(t)
  const agent = script(
    plan,
    example,
    edit,
    {},
    { verdict: 'fail', evidence: 'fix count for five' },
    'READY',
    { verdict: 'fail', evidence: 'still wrong' },
    { diagnosis: 'look at rounding' },
    'READY',
    ok,
    example,
    ok,
    'READY',
    ok,
  )
  const s = resume(request, checker)
  await assert.rejects(drive(s, agent, checker, 1), /budget/)
  await drive(resume(request, checker), agent, checker, 6)
  const done = resume(request, checker)
  assert.equal(done.phase, 'done')
  assert.equal(done.status, 'accepted')
  assert.equal(Object.keys(done.reports).length, 2)
  assert.match(read('.scratch/.sflo/01-count/revision-0/red.txt'), /empty/)
  assert.ok(agent.calls.some((s) => s.includes('fix count for five')))
  assert.ok(agent.calls.some((s) => s.includes('look at rounding')))
  assert.ok(agent.calls.some((s) => s.includes('destination app')))
  assert.throws(() => resume('changed', checker))
  writeFileSync('app.js', 'changed')
  assert.throws(() => resume(request, checker), /changed/)
})
test('planner examples never override user constraints', () => {
  const s = {
    request,
    index: 0,
    graph: { units: plan.units.map((u) => ({ ...u, acceptance: '1000' })) },
  }
  assert.doesNotMatch(context(s), /1000/)
  assert.match(context(s), /999/)
  s.index = 1
  assert.doesNotMatch(context(s), /1000|Total selected items/)
})
test('reject product changes during generation', async (t) => {
  const checker = setup(t)
  await assert.rejects(
    drive(
      resume(request, checker),
      script(plan, example, () => {
        writeFileSync('app.js', 'user')
        return { id: 'x', answer: edit }
      }),
      checker,
      4,
    ),
    /changed/,
  )
  assert.equal(read('app.js'), 'user')
})
test('interrupt pauses and requires explicit restart, pending reattaches', async (t) => {
  setup(t)
  const client = new OpenCode('unused', 'local/demo')
  let sends = 0,
    creates = 0
  client.api = (path, body) => {
    if (!path) return { id: 's' + ++creates }
    if (path.endsWith('/prompt')) {
      sends++
      throw Error('offline')
    }
    if (path.includes('type=user')) return sends ? [{ text: 'hi' }] : []
    return [{ type: 'idle', outcome: 'interrupted' }]
  }
  const ask = () => client.ask('turn', 'unit', 'hi', 'so-dev')
  await assert.rejects(ask(), /offline/)
  await assert.rejects(ask(), /interrupted/i)
  await assert.rejects(ask(), /interrupted/i)
  assert.equal(sends, 1)
  assert.equal(creates, 1)
})
test('exclusive project lease and release', async () => {
  await locked('fixture', false, async () => assert.rejects(locked('fixture', false, async () => {})))
  await locked('fixture', false, async () => {})
})

test('a positive count cannot hide an unloaded browser regression', async () => {
  const { assertSuiteLoaded } = await import('./factory/web.cjs')
  const files = ['tests/index.html', 'tests/core.test.js', 'tests/sub/clock-validation.test.js']
  assert.throws(() => assertSuiteLoaded(files, ['/tests/core.test.js']), /clock-validation/)
  assertSuiteLoaded(files, ['/tests/core.test.js', '/tests/sub/clock-validation.test.js'])
})
test('budget interruption acts only on a matching failed prompt', async (t) => {
  setup(t)
  for (const own of [false, true]) {
    const c = new OpenCode('unused', 'local/demo')
    let sent = false,
      admitted = false,
      interrupted = 0
    c.api = (path, body) => {
      if (!path) return { id: 's' }
      if (path.includes('type=user')) return admitted ? [{ text: 'our brief' }] : []
      if (path.endsWith('/prompt')) {
        sent = true
        admitted = true
        return
      }
      if (path.endsWith('/interrupt')) {
        interrupted++
        return true
      }
      const fail = { type: 'assistant', error: { message: 'Thinking/output budget exhausted' } }
      if (sent) {
        sent = false
        return [fail, { type: 'user', text: own ? 'our brief' : 'different' }]
      }
      return [{ type: 'idle', outcome: 'interrupted' }, fail]
    }
    const reply = c.ask('turn' + own, 'a', 'our brief', '')
    if (own) {
      const result = await reply
      assert.equal(result.exhausted, true)
      assert.equal(result.answer, '')
    } else await assert.rejects(reply, /Interrupted/)
    assert.equal(interrupted, Number(own))
  }
})
test('interrupted claim recovers only matching records', async (t) => {
  const checker = setup(t)
  const agent = script(plan, example)
  const s = resume(request, checker)
  await assert.rejects(drive(s, agent, checker, 2), /No script/)
  const [ticket, run] = paths('01-count')
  s.phase = 'claim'
  s.reservation = '01-count'
  saveState(s)
  rmSync(run)
  const original = read(ticket)
  writeFileSync(ticket, original.replace('Blocked by: none', 'Blocked by: hold'))
  await assert.rejects(drive(resume(request, checker), script(), checker, 1), /Conflicting/)
  assert.match(read(ticket), /hold/)
  writeFileSync(ticket, original)
  await assert.rejects(drive(resume(request, checker), script(), checker, 1), /No script/)
  verify(ticket)
})
test('operator hold during review prevents acceptance', async (t) => {
  const checker = setup(t),
    s = resume(request, checker)
  const [ticket] = paths('01-count')
  await assert.rejects(
    drive(
      s,
      script(plan, example, edit, () => {
        writeFileSync(ticket, read(ticket).replace('Blocked by: none', 'Blocked by: hold'))
        return { id: 'review', answer: JSON.stringify(ok) }
      }),
      checker,
      3,
    ),
    /blockers/,
  )
  assert.match(read(ticket), /hold/)
  assert.equal(resume(request, checker).phase, 'review')
})

test('after a rejected edit a small file can be replaced without copying large assets', (t) => {
  setup(t)
  writeFileSync('app.js', 'old')
  const patch = '<<<FILE app.js>>>\nreplacement\n<<<END>>>'
  assert.throws(() => changes(patch, true))
  assert.equal(changes(patch, true, true)['app.js'], 'replacement\n')
  writeFileSync('app.js', 'x'.repeat(5000))
  assert.throws(() => changes(patch, true, true))
})
test('successful restart uses a fresh ID without overwriting an operator stop', async (t) => {
  setup(t)
  const client = new OpenCode('unused', 'local/demo')
  let id = 0,
    submitted = false
  client.api = (path) => {
    if (!path) return { id: 's' + ++id }
    if (path.includes('type=user')) return id === 2 && submitted ? [{ text: 'do', id: 'message-2' }] : []
    if (path.endsWith('/prompt')) {
      submitted = id === 2
      return { id: 'message-' + id }
    }
    return id === 1
      ? [{ type: 'idle', outcome: 'interrupted' }]
      : [
          { type: 'idle', outcome: 'succeeded' },
          { type: 'assistant', content: [{ type: 'text', text: 'done' }] },
        ]
  }
  const ask = () => client.ask('folder', 'work', 'do', '')
  await assert.rejects(ask(), /Interrupted/)
  client.restart = true
  const result = await ask()
  assert.equal(result.id, 's2')
  assert.equal(result.answer, 'done')
  assert.equal(JSON.parse(read('folder/s1.json')).outcome, 'interrupted')
})
test('prepare transition journal recovery with a partial record and a changed contract', async (t) => {
  const checker = setup(t),
    s = resume(request, checker)
  await assert.rejects(drive(s, script(plan, example), checker, 1), /No script/)
  const k = '01-count',
    [ticket, run, snapshot] = paths(k)
  const { digest } = await import('../skills/so-waydriver/scripts/verify_pair.ts')
  const original = read(snapshot)
  s.transition = { key: k, status: 'active', report: 'pending', old: paths(k).map(digest) }
  saveState(s)
  writeFileSync(snapshot, 'tampered')
  await assert.rejects(drive(resume(request, checker), script(), checker, 1), /Contract changed/)
  writeFileSync(snapshot, original)
  writeFileSync(ticket, read(ticket).replace('Candidate: pending', 'Candidate: see run'))
  await assert.rejects(drive(resume(request, checker), script(), checker, 1), /No script/)
  assert.equal(resume(request, checker).transition, undefined)
  assert.match(read(run), /Next: build/)
})
test('reattachment consumes only the one user prompt recorded on the original turn', async (t) => {
  setup(t)
  const { hash } = await import('../skills/so-waydriver/scripts/verify_pair.ts')
  const original = { id: 'u1', type: 'user', text: 'our task' }
  const other = { id: 'u2', type: 'user', text: 'another request' }
  for (const [index, users] of [
    [original],
    [other],
    [{ ...original, id: 'u2' }],
    [original, other],
    [],
  ].entries()) {
    const folder = 'pending' + index
    mkdirSync(folder)
    writeFileSync(
      folder + '/turn.json',
      JSON.stringify({
        id: 's',
        sent: true,
        sent_hash: hash(original.text),
        messageID: original.id,
        prompt: original.text,
        skill: 'so-dev',
      }),
    )
    const client = new OpenCode('unused', 'local/demo')
    client.api = (path) => {
      if (path.includes('type=user')) return users
      assert.equal(path, '/s/message?limit=3')
      return [
        { type: 'idle', outcome: 'succeeded' },
        { type: 'assistant', content: [{ type: 'text', text: 'READY' }] },
        ...users.slice(0, 1),
      ]
    }
    const reply = client.ask(folder, 'work', original.text, 'so-dev')
    if (!index) assert.equal((await reply).answer, 'READY')
    else {
      await assert.rejects(reply, /Unexpected prompt/)
      assert.equal(JSON.parse(read(folder + '/turn.json')).answer, undefined)
    }
  }
})
