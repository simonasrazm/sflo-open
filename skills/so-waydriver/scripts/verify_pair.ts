import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync, lstatSync, realpathSync, statSync } from 'node:fs'
import { basename, dirname, join, relative, resolve, sep, isAbsolute } from 'node:path'
import { parseArgs } from 'node:util'

export function ensure(ok: unknown, reason: string): asserts ok {
  if (!ok) throw Error(reason)
}
export const read = (p: string) =>
  readFileSync(p, 'utf8')
    .replace(/^\uFEFF/, '')
    .replace(/\r\n/g, '\n')
export const hash = (s: string | Buffer) => createHash('sha256').update(s).digest('hex')
export const digest = (p: string) => hash(readFileSync(p))
export function local(path: string, root = process.cwd()) {
  const r = resolve(root),
    rel = relative(r, resolve(r, path))
  ensure(
    rel !== '..' && !rel.startsWith('..' + sep) && !isAbsolute(rel),
    'Expected project path: ' + path,
  )
  let p = r
  for (const part of rel.split(sep)) {
    p = join(p, part)
    ensure(
      !lstatSync(p, { throwIfNoEntry: false })?.isSymbolicLink(),
      'Linked path requires review: ' + p,
    )
  }
  return p
}
export function field(text: string, key: string) {
  const rows = [...text.matchAll(new RegExp('^' + key + ':[ \\t]*(.*)$', 'gim'))]
  ensure(rows.length === 1, 'Expected one ' + key + ' field')
  return rows[0][1].trim().replace(/^\x60|\x60$/g, '')
}
export function discovery(text: string, key: string, accepted = false) {
  const rows = text
    .split('\n')
    .filter((l) => l.split('|', 1)[0].trim().toLowerCase() === key.toLowerCase() && l.includes('|'))
    .map((l) =>
      l
        .slice(l.indexOf('|') + 1)
        .trim()
        .toLowerCase(),
    )
  const example =
    key + ' | Decision: ... | Evidence: ... | Effect: ... or Open, Probe and Before: claim or acceptance'
  ensure(rows.length, 'Missing decision. Use ' + example)
  ensure(new Set(rows).size === rows.length, 'Duplicate decisions for ' + key)
  for (const row of rows) {
    const parts = row.split('|').map((p) => p.trim().match(/^([^:]+):\s*(.+)$/))
    ensure(
      parts.length === 3 && parts.every((m) => m && m[2].trim() && m[2].trim() !== '...'),
      'Invalid fields. Use ' + example,
    )
    const labels = parts.map((m) => m![1]).join(',')
    if (labels === 'decision,evidence,effect') continue
    ensure(!accepted, 'Resolve open probes in map.md before acceptance')
    ensure(
      labels === 'open,probe,before' && ['claim', 'acceptance'].includes(parts[2]![2]),
      'Use ' + example,
    )
    ensure(parts[2]![2] !== 'claim', 'Resolve before claiming: ' + parts[0]![2])
  }
  return rows.length
}
export function verify(
  unit: string,
  state = 'active',
  files: string[] = [],
  root = process.cwd(),
  expected?: string[],
) {
  ensure(['active', 'paused', 'waiting', 'accepted'].includes(state), 'Unknown state')
  function file(value: string, from = root) {
    const path = value.match(/^\[[^\]]*\]\(([^)]+)\)$/)?.[1] ?? value
    for (const base of [root, from]) {
      const p = resolve(base, path)
      if (existsSync(p) && statSync(p).isFile()) return realpathSync(local(p, root))
    }
    throw Error('Missing file: ' + path)
  }
  const ticket = file(unit),
    u = read(ticket),
    run = file(field(u, 'Run'), dirname(ticket)),
    r = read(run)
  ensure(ticket !== run && file(field(r, 'Unit'), dirname(run)) === ticket, 'Broken reciprocal links')
  for (const record of [u, r])
    ensure(field(record, 'Status').toLowerCase() === state, 'Both records must be ' + state)
  ensure(['none', '-', ''].includes(field(u, 'Blocked by').toLowerCase()), 'Resolve blockers first')
  const owner = field(r, 'Owner')
  ensure(field(u, 'Owner') === owner, 'Different owners')
  const released = ['none', 'unassigned'].includes(owner.toLowerCase())
  ensure(
    state === 'active'
      ? !!owner && !released
      : state === 'paused'
        ? released
        : owner.toLowerCase() === 'none',
    'Check ownership for ' + state,
  )
  const contract = field(r, 'Contract').match(/^([a-f0-9]{64})\s+(.+)$/i)
  ensure(contract, 'Expected contract hash and path')
  const snapshot = file(contract[2], dirname(run)),
    sha = digest(snapshot)
  ensure(
    new Set([snapshot, run, ticket]).size === 3 && sha === contract[1].toLowerCase(),
    'Wrong contract path or digest',
  )
  if (expected)
    ensure(
      expected.length === 2 && file(expected[0]) === run && file(expected[1]) === snapshot,
      'Unexpected run or contract',
    )
  const tracked = /^Discovery:/im.test(r),
    folder = dirname(dirname(ticket))
  const receipt = state[0].toUpperCase() + state.slice(1) + ' pair verified. Contract SHA-256 ' + sha
  if (!files.length && ['active', 'paused'].includes(state)) return receipt
  const tests = local(join(folder, 'tests'), root)
  if (tracked || state !== 'accepted')
    ensure(
      !existsSync(tests) || !readdirSync(tests).length,
      'Found effort-local tests. Move regression tests to the project and temporary probes to probes/.',
    )
  const paths = files.map((p) => file(p))
  ensure(paths.length && new Set(paths).size === paths.length, 'Expected unique candidate files')
  for (const m of u.matchAll(/^Test:[ \t]*(.*)$/gim))
    ensure(
      paths.includes(file(m[1].trim().replace(/^\x60|\x60$/g, ''))),
      'Include declared test in --files: ' + m[1],
    )
  const candidate = paths
    .map((p) => {
      const name = relative(realpathSync(root), p).split(sep).join('/')
      ensure(!/^\.scratch\//i.test(name) && !/[\r\n|]/.test(name), 'Use project files only')
      return name + ' ' + digest(p)
    })
    .join(' | ')
  if (state === 'active') return 'Candidate: ' + candidate + '\n' + receipt
  ensure(field(r, 'Candidate') === candidate, 'Candidate mismatch')
  if (state === 'accepted') {
    const index = local(join(folder, 'map.md'), root),
      text = existsSync(index) ? read(index) : '',
      key = basename(unit, '.md')
    if (tracked || text.split('\n').some((l) => l.startsWith(key + ' |'))) {
      const n = Number(field(r, 'Discovery'))
      ensure(
        Number.isInteger(n) && n > 0 && discovery(text, key, true) >= n,
        'Missing decision evidence',
      )
    }
    const report = read(file(field(u, 'Evidence'), dirname(ticket)))
    ensure(
      !['', 'none', 'pending', 'unassigned'].includes(field(report, 'Reviewer').toLowerCase()) &&
        field(report, 'Verdict').toLowerCase() === 'pass' &&
        field(report, 'Candidate') === candidate,
      'Expected a passing review for this candidate',
    )
  }
  return receipt
}
if (import.meta.main) {
  try {
    const { values, positionals } = parseArgs({
      allowPositionals: true,
      options: { state: { type: 'string' }, files: { type: 'string', multiple: true } },
    })
    const [unit, ...rest] = positionals
    ensure(unit, 'Usage: node verify_pair.ts UNIT [--state STATE] [--files FILE ...]')
    console.log(verify(unit, values.state, [...(values.files ?? []), ...rest]))
  } catch (e) {
    console.error((e as Error).message)
    process.exitCode = 1
  }
}
