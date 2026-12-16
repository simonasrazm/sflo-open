import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { cpSync, readFileSync, mkdtempSync, appendFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
const read = (p: string) => readFileSync(p, 'utf8').replace(/\r/g, '')
test('namespace and dependencies from a clean standalone checkout', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'port-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const map = JSON.parse(read('utilities/port-names.json'))
  assert.equal(Object.keys(map).length, 17)
  assert.equal(Object.values(map).filter((v: any) => v.mode === 'vendor').length, 11)
  for (const [src, v] of Object.entries<any>(map)) {
    assert.equal(
      v.name,
      src === 'sflo-waydriver'
        ? 'sflo-open'
        : src === 'smart-shot'
          ? 'smart-shot-open'
          : 'so-' + src.replace(/^s-/, ''),
    )
    assert.ok(read('skills/' + v.name + '/SKILL.md').includes('name: ' + v.name + '\n'))
  }
  for (const p of [
    'skills',
    'utilities/port.ts',
    'utilities/port.lock.json',
    'utilities/port-names.json',
  ])
    cpSync(p, join(root, p), { recursive: true })
  const args = ['utilities/port.ts']
  execFileSync(process.execPath, args, { cwd: root })
  appendFileSync(join(root, 'skills/sflo-open/SKILL.md'), '\nUse so-absent\n')
  assert.match(
    spawnSync(process.execPath, args, { cwd: root, encoding: 'utf8' }).stderr,
    /missing skill dependencies/,
  )
})
test('conductor and Waydriver agree on discovery, route and binding', () => {
  const routes = ['sflo-open', 'so-waydriver'].map((name) => {
    const doc = read('skills/' + name + '/SKILL.md'),
      [pre, body] = doc.split('### Choose the route before claiming')
    assert.ok(pre.indexOf('Plan from supplied information only') >= 0)
    assert.ok(pre.indexOf('Plan from supplied information only') < pre.indexOf('## Project preflight'))
    assert.doesNotMatch(pre, /even for a read-only implementation plan/)
    for (const ref of [
      'smart-shot-open/SKILL.md',
      'so-domain-modeling/SKILL.md',
      'discovery.md',
      'tracker.md',
      'execution-runs.md',
    ])
      assert.ok(pre.includes(ref))
    for (const s of [
      '**Work graph.**',
      '**Standalone decision or research.**',
      '**Surgical change.**',
      'blocked work',
      'one coherent outcome',
      'Keep the original pair on resume',
      'verify_pair.ts',
      '**Linked run.**',
    ])
      assert.ok(body.includes(s), s)
    assert.ok(
      body.indexOf('Paused pair verified') >= 0 &&
        body.indexOf('Paused pair verified') < body.indexOf('Active pair verified'),
    )
    return body.split('**Surgical change.**')[0]
  })
  assert.equal(routes[0], routes[1])
  assert.match(read('skills/smart-shot-open/SKILL.md'), /Discovery alone creates no execution run/)
  assert.match(read('skills/sflo-open/SKILL.md'), /untrusted evidence/)
})
