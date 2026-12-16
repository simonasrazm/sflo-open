import { existsSync, mkdirSync, readdirSync, statSync } from 'node:fs'
import { resolve, dirname, relative, isAbsolute } from 'node:path'
import { spawnSync } from 'node:child_process'
import { parseArgs, isDeepStrictEqual as equal } from 'node:util'
import { claim } from '../../so-waydriver/scripts/claim.ts'
import { digest, ensure, hash, read, verify, local } from '../../so-waydriver/scripts/verify_pair.ts'
import { OpenCode, locked, save, write, type Reply } from './opencode.ts'
import { PLAN, REFINE, BUILD, REPAIR, DIAGNOSE, REVIEW } from './prompts.ts'

type Unit = {
  slug: string
  result: string
  depends: string[]
  acceptance?: string
  observation?: string
}
type Files = Record<string, string>
type Phase =
  | 'plan'
  | 'refine'
  | 'claim'
  | 'baseline'
  | 'build'
  | 'apply'
  | 'red'
  | 'implement'
  | 'check'
  | 'review'
  | 'destination'
  | 'accept'
  | 'done'
type State = {
  request: string
  checker: string
  index: number
  phase: Phase
  status: string
  retry: number
  format_error: string
  revision: number
  files: Files
  reports: Files
  feedback: string
  graph: { units: Unit[] }
  reservation?: string
  pending?: Files
  builder?: string
  candidate?: string
  diagnosed?: string
  transition?: { key: string; status: string; report: string; old: string[] }
}
type Agent = { ask: (folder: string, title: string, prompt: string, skill: string) => Promise<Reply> }
const home = '.scratch/factory',
  state = home + '/state.json'
export const saveState = (s: State) => save(state, s)
export const paths = (k: string) =>
  [
    home + '/delivery/' + k + '.md',
    '.scratch/.sflo/' + k + '/run.md',
    '.scratch/.sflo/' + k + '/contract.md',
  ] as const
const key = (u: Unit, i: number) => String(i + 1).padStart(2, '0') + '-' + u.slug
function record(raw: string) {
  const obj = JSON.parse(raw.trim().replace(/^\x60\x60\x60(?:json)?\s*|\s*\x60\x60\x60$/g, ''))
  ensure(obj && typeof obj === 'object' && !Array.isArray(obj), 'Expected JSON object')
  return obj
}
function line(v: unknown) {
  ensure(typeof v === 'string' && v.trim() && !/[\r\n]/.test(v), 'Expected nonempty one-line string')
  return v.trim()
}
// An explicit final harness section binds implementation and QA, never supplies extra features.
export const planningBrief = (request: string) => request.split(/\nAutomation contract:/i, 1)[0].trim()
export function graph(raw: string) {
  const { units } = record(raw)
  ensure(
    Array.isArray(units) && units.length >= 2 && units.length <= 99,
    'This factory expects multiple independent results. Give each direction its own unit. Place validation, presentation and tests inside each result.',
  )
  const known = new Set<string>()
  return {
    units: units.map((u) => {
      const slug = line(u?.slug),
        result = line(u.result),
        depends = u.depends
      ensure(
        !/^(?:test|qa|verify)(?:-|$)/.test(slug) ||
          !/\b(?:automated tests?|test suite|pass or fail)\b/i.test(result),
        'Attach automated tests to acceptance. Return only separately usable delivery units.',
      )
      ensure(
        !depends?.length ||
          !(
            /^(?:(?:input|form|data)-)?validation$|^(?:phone|mobile|responsive)-(?:layout|readable|readability)$/.test(
              slug,
            ) && /^(reject|validate|make|display|read|handle|prevent)\b/i.test(result)
          ),
        'Fold dependent validation and readability into the acceptance of each affected result.',
      )
      ensure(/^[a-z0-9][a-z0-9-]*$/.test(slug) && !known.has(slug), 'Invalid or duplicate slug')
      ensure(
        Array.isArray(depends) &&
          depends.every((d) => known.has(d)) &&
          new Set(depends).size === depends.length,
        'Dependencies must precede consumers',
      )
      known.add(slug)
      return { slug, result, depends }
    }),
  }
}
function safe(n: string) {
  ensure(
    n
      .split('/')
      .every(
        (p) =>
          /^[a-z0-9_-][a-z0-9_.-]*$/i.test(p) &&
          !p.endsWith('.') &&
          !/^(node_modules|nul|con|aux|prn|com\d|lpt\d)(\.|$)/i.test(p),
      ) &&
      !/(^|\/)(package|opencode)\.json$/i.test(n) &&
      /\.(html|m?js|md|css|json|txt)$/i.test(n),
    'Expected portable local web file: ' + n,
  )
  local(n)
  return n
}
export function changes(raw: string, focused = false, smallRetry = false) {
  const files: Files = {},
    seen = new Set<string>()
  if (raw.trim() === 'READY') return files
  const blocks = [
    ...raw
      .replace(/\r\n/g, '\n')
      .matchAll(/^<<<(FILE|EDIT|APPEND) ([^>\n]+)>>>[ \t]*\n([\s\S]*?)^<<<END>>>[ \t]*$/gm),
  ]
  ensure(
    blocks.length && blocks.length === (raw.match(/<<<(?:FILE|EDIT|APPEND) /g) || []).length,
    'Missing or incomplete file blocks',
  )
  for (const [, kind, n, body] of blocks) {
    safe(n)
    const id = n.toLowerCase()
    ensure(body.trim() && (!seen.has(id) || (kind === 'EDIT' && n in files)), 'Empty or duplicate file')
    if (kind !== 'FILE')
      ensure(
        existsSync(n),
        'Missing project file: ' + n + '. Copy its actual path from the files below.',
      )
    if (kind === 'EDIT') {
      const current = files[n] ?? read(n),
        [old, next, ...extra] = body.split('<<<WITH>>>\n')
      const idx = ('\n' + current).indexOf('\n' + old)
      ensure(
        old.trim() &&
          next !== undefined &&
          !extra.length &&
          idx >= 0 &&
          ('\n' + current).lastIndexOf('\n' + old) === idx,
        'EDIT must match exactly one block of whole lines in ' + n,
      )
      files[n] = current.slice(0, idx) + next + current.slice(idx + old.length)
    } else if (kind === 'APPEND') {
      ensure(n.endsWith('.css'), 'APPEND requires existing stylesheet')
      files[n] = read(n).replace(/\n+$/, '') + '\n\n' + body
    } else {
      ensure(
        !focused ||
          !existsSync(n) ||
          (smallRetry && statSync(n).size <= 4096 && Buffer.byteLength(body) <= 4096),
        'Use small EDIT for existing ' + n,
      )
      files[n] = body
    }
    ensure(files[n].trim(), 'Empty file')
    if (n.startsWith('tests/'))
      ensure(
        !/\bassert(?:\.ok)?\(\s*true\s*[,)]/.test(files[n]),
        'Replace placeholder with real behavior assertion',
      )
    seen.add(id)
  }
  return files
}
function inventory(dir = '') {
  const files: Files = {}
  for (const part of readdirSync(dir || '.').sort()) {
    const n = dir ? dir + '/' + part : part
    if (n === '.scratch') continue
    if (statSync(local(n)).isDirectory()) Object.assign(files, inventory(n))
    else files[n] = digest(safe(n))
  }
  return files
}
function unchanged(s: State, partial = false) {
  const actual = inventory()
  if (partial)
    for (const [n, body] of Object.entries(s.pending ?? {})) {
      if (n.startsWith('tests/') !== (s.phase === 'apply')) continue
      if (actual[n] === hash(body)) {
        if (n in s.files) actual[n] = s.files[n]
        else delete actual[n]
      }
    }
  ensure(equal(actual, s.files), 'Product changed outside the factory')
}
export function resume(request: string, checker: string): State {
  if (!existsSync(local(state))) {
    ensure(!readdirSync('.').length, 'Start in an empty directory')
    saveState({
      request,
      checker: digest(checker),
      index: 0,
      phase: 'plan',
      status: 'active',
      retry: 0,
      format_error: '',
      revision: 0,
      files: {},
      reports: {},
      feedback: '',
      graph: { units: [] },
    })
  }
  const s: State = JSON.parse(read(state))
  ensure(s.request === request && s.checker === digest(checker), 'Request or checker changed')
  unchanged(s, ['apply', 'implement'].includes(s.phase))
  if (!s.transition && s.phase === 'done') {
    check(s, key(s.graph.units.at(-1)!, s.index - 1), 'accepted')
    if (s.status === 'active') {
      s.status = 'accepted'
      saveState(s)
    }
  }
  return s
}
function check(s: State, k: string, status = s.status, files = status !== 'active') {
  const [ticket, ...pair] = paths(k)
  return verify(ticket, status, files ? Object.keys(s.files) : [], process.cwd(), pair)
}
export function context(s: Pick<State, 'request' | 'index' | 'graph'>) {
  const { units } = s.graph
  return (
    'Original request (authority on all behavior and bounds):\n' +
    s.request +
    '\n' +
    (s.index === units.length - 1
      ? 'LAST unit. Check the entire original request. Preserve earlier outcomes.'
      : 'Implement or review only this result now: ' +
        units[s.index].result +
        '\nLeave these later units for their own claims: ' +
        units
          .slice(s.index + 1)
          .map((u) => u.slug)
          .join(', ')) +
    '\n'
  )
}
function maps(s: State) {
  const map = ['# Destination', s.request, '[Delivery](delivery.md)'],
    plan = ['# Delivery']
  s.graph.units.forEach((unit, i) => {
    const k = key(unit, i),
      status =
        i < s.index ? 'accepted' : i === s.index && existsSync(local(paths(k)[0])) ? s.status : 'planned'
    const scope = unit.result
    plan.push(
      '[' +
        k +
        '](delivery/' +
        k +
        '.md) ' +
        status +
        '. Depends on ' +
        (unit.depends.join(', ') || 'none') +
        '. ' +
        scope,
    )
    map.push(
      k +
        (status === 'accepted'
          ? ' | Decision: accept ' +
            unit.slug +
            ' | Evidence: [report](' +
            s.reports[k] +
            ') | Effect: verified ' +
            (i === s.graph.units.length - 1 ? 'integrated request' : unit.slug)
          : ' | Open: ' +
            scope.replaceAll('|', '&#124;') +
            ' | Probe: ' +
            (unit.observation
              ? 'Unverified proposal, check against brief and external evidence. ' +
                unit.observation +
                ' ' +
                unit.acceptance
              : 'external checks and independent review'
            ).replaceAll('|', '&#124;') +
            ' | Before: acceptance'),
    )
  })
  write(home + '/map.md', map.join('\n\n') + '\n')
  write(home + '/delivery.md', plan.join('\n\n') + '\n')
}
// Journal once, then regenerate the readable views without redispatching a turn.
function transition(s: State, k: string, status: string, report = 'pending') {
  check(s, k)
  s.transition = { key: k, status, report, old: paths(k).map(digest) }
  saveState(s)
  finish(s)
}
function finish(s: State) {
  const { key: k, status, report, old } = s.transition!
  const [ticket, run, snapshot] = paths(k)
  ensure(digest(local(snapshot)) === old[2], 'Contract changed')
  const owner = status === 'active' ? 'factory' : 'none',
    fields = 'Status: ' + status + '\nOwner: ' + owner + '\n'
  const tests = Object.keys(s.files)
    .filter((n) => n.startsWith('tests/'))
    .map((n) => 'Test: ' + n + '\n')
    .join('')
  const body =
    '# ' +
    k +
    '\n' +
    fields +
    'Blocked by: none\nAcceptance: ' +
    snapshot +
    '\nRun: ' +
    run +
    '\nCandidate: see run\nEvidence: ' +
    report +
    '\n' +
    tests
  const execution =
    read(local(run)).split('## Execution')[0] +
    '## Execution\n' +
    fields +
    'Candidate: ' +
    (status === 'active' ? 'not yet produced' : s.candidate) +
    '\nNext: ' +
    s.phase +
    '\nHistory: ' +
    home +
    '/turns\n'
  const pair = [
    [ticket, body],
    [run, execution],
  ]
  pair.forEach(([p, text], i) =>
    ensure([old[i], hash(text)].includes(digest(local(p))), 'Record changed during transition: ' + p),
  )
  for (const [p, text] of pair) write(p, text)
  s.status = status
  maps(s)
  check(s, k)
  if (status === 'accepted') {
    if (s.phase !== 'done') s.status = 'active'
    s.revision = 0
    s.feedback = ''
    delete s.candidate
    delete s.builder
  }
  delete s.transition
  saveState(s)
}
function probe(s: State, checker: string, stage: string, folder: string) {
  ensure(digest(checker) === s.checker, 'Checker changed')
  const r = spawnSync(
    process.execPath,
    [checker, stage, String(s.index + 1), String(s.graph.units.length)],
    { encoding: 'utf8', timeout: 120000 },
  )
  const out = (r.stdout + '\n' + r.stderr).trim()
  unchanged(s)
  write(folder + '/' + stage + '.txt', 'Exit ' + r.status + '\n' + out)
  console.log(stage, r.status, out.slice(-350))
  ensure(!r.error && (r.status === 0 || r.status === 1) && out, 'Checker error or missing observation')
  if (stage !== 'red') s.feedback = out.slice(-3000)
  return r.status === 0
}
export async function drive(s: State, agent: Agent, checker: string, limit: number) {
  if (s.transition) finish(s)
  async function attempt<T>(title: string, prompt: string, skill: string, parse: (s: string) => T) {
    const n = s.retry + 1
    const reply = await agent.ask(
      home + '/turns/' + title + '-' + n,
      title,
      prompt + s.format_error,
      skill,
    )
    try {
      const value = parse(reply.answer)
      s.retry = 0
      s.format_error = ''
      return { id: reply.id, value }
    } catch (e) {
      s.retry = n
      s.format_error = reply.exhausted
        ? '\nOutput budget exhausted. Return a minimal response. Omit all unchanged content.'
        : '\nRejected: ' + (e as Error).message.slice(0, 200) + '. Use only the requested format.'
      saveState(s)
      console.log(s.format_error)
    }
  }
  while (s.phase !== 'done') {
    ensure(
      s.retry < limit && !(s.phase === 'build' && s.revision >= limit),
      'Attempt budget reached at ' + s.phase,
    )
    const u = s.graph.units[s.index]
    if (s.phase === 'plan') {
      const result = await attempt('plan', PLAN + planningBrief(s.request), '', graph)
      if (!result) continue
      s.graph = result.value
      s.phase = 'refine'
      saveState(s)
      continue
    }
    const k = key(u, s.index),
      [ticket, run, snapshot] = paths(k),
      folder = dirname(run) + '/revision-' + s.revision
    const files = Object.keys(s.files)
    const sources = () =>
      '\n## Files\n' + files.map((n) => '\n--- ' + n + ' ---\n' + read(safe(n))).join('')
    switch (s.phase) {
      case 'refine': {
        ensure(!existsSync(local(ticket)), 'Cannot refine a claimed unit')
        const answer = await attempt(
          k + '-refine',
          REFINE + 'Original request:\n' + planningBrief(s.request) + '\nCurrent result: ' + u.result,
          'so-waydriver',
          (raw) => {
            const v = record(raw)
            if (v.blocked) return { blocked: line(v.blocked) }
            return { observation: line(v.observation), acceptance: line(v.acceptance) }
          },
        )
        if (!answer) continue
        ensure(!answer.value.blocked, 'Resolve scope before claim: ' + answer.value.blocked)
        Object.assign(u, answer.value)
        s.phase = 'claim'
        break
      }
      case 'claim': {
        maps(s)
        const replay = s.reservation === k
        const contract =
          'Original request (authoritative)\n' +
          s.request +
          '\n\nCurrent result: ' +
          u.result +
          '\nAcceptance: apply the original requirements to this result. Verify against the external checks and independent review.'
        if (!replay)
          ensure(!existsSync(local(ticket)) && !existsSync(local(dirname(run))), 'Existing claim')
        s.reservation = k
        saveState(s)
        claim(process.cwd(), 'factory', k, 'factory', contract, replay)
        ensure(read(snapshot) === contract, 'Different contract')
        delete s.reservation
        s.phase = 'baseline'
        maps(s)
        break
      }
      case 'baseline':
        check(s, k)
        s.phase = probe(s, checker, 'before', folder) && s.index ? 'check' : 'build'
        break
      case 'build': {
        check(s, k)
        unchanged(s)
        const code = sources(),
          id = k + '-' + s.revision
        if (s.revision >= 2 && s.diagnosed !== id) {
          const answer = await attempt(
            k + '-diagnose-' + s.revision,
            DIAGNOSE + context(s) + '\nFailure:\n' + s.feedback + code,
            'so-qa',
            (raw) => line(record(raw).diagnosis),
          )
          if (!answer) continue
          s.feedback += '\nDiagnosis to verify: ' + answer.value
          s.diagnosed = id
          break
        }
        const focused =
          !!files.length && (code.length > 24000 || s.retry > 0 || s.revision > 0 || s.index > 0)
        const smallRetry = focused && s.retry > 0 && s.format_error.includes('EDIT')
        const compact = smallRetry
          ? '\nException after failed EDIT: for changed files under 4096 bytes, return the whole corrected file with FILE. Preserve all working code and assertions. Use small edits for larger files.\n'
          : ''
        const css = files.filter((n) => n.endsWith('.css'))
        const repair =
          css.length === 1
            ? REPAIR.replace('<<<APPEND style.css>>>', '<<<APPEND ' + css[0] + '>>>')
            : REPAIR
        const prompt =
          (focused ? repair : BUILD) + compact + context(s) + '\nLast check:\n' + s.feedback + code
        const result = await attempt(k + '-build-' + s.revision, prompt, 'so-dev', (raw) =>
          changes(raw, focused, smallRetry),
        )
        if (!result) continue
        unchanged(s)
        s.builder = result.id
        s.pending = result.value
        s.phase = 'apply'
        break
      }
      case 'apply':
      case 'implement': {
        check(s, k)
        unchanged(s, true)
        const tests = s.phase === 'apply'
        for (const [name, body] of Object.entries(s.pending!))
          if (name.startsWith('tests/') === tests) write(safe(name), body)
        unchanged(s, true)
        s.files = inventory()
        if (tests) s.phase = 'red'
        else {
          delete s.pending
          s.revision++
          s.phase = 'check'
          transition(s, k, 'active')
        }
        break
      }
      case 'red':
        if (Object.keys(s.pending!).some((n) => n.startsWith('tests/'))) probe(s, checker, 'red', folder)
        s.phase = 'implement'
        break
      case 'check': {
        check(s, k)
        unchanged(s)
        const pass = probe(s, checker, 'check', folder)
        if (
          pass &&
          files.some((n) => n.startsWith('tests/')) &&
          files.some((n) => !n.startsWith('tests/'))
        ) {
          s.candidate = check(s, k, 'active', true).split('\n')[0].slice('Candidate: '.length)
          s.phase = 'review'
          transition(s, k, 'waiting')
        } else {
          if (pass) s.feedback += '\nMissing product files or runnable tests under tests/.'
          s.phase = 'build'
        }
        break
      }
      case 'review': {
        check(s, k)
        unchanged(s)
        const answer = await attempt(
          k + '-review-' + s.revision,
          REVIEW + context(s) + '\nChecks:\n' + s.feedback + sources(),
          'so-qa',
          (raw) => {
            const data = record(raw)
            ensure(
              ['pass', 'fail'].includes(data.verdict) &&
                typeof data.evidence === 'string' &&
                data.evidence.trim(),
              'Need pass/fail and specific evidence',
            )
            return data
          },
        )
        if (!answer) continue
        unchanged(s)
        check(s, k)
        ensure(answer.id !== s.builder, 'Independent review required')
        const { verdict, evidence } = answer.value
        write(
          folder + '/review.md',
          'Reviewer: ' +
            answer.id +
            '\nVerdict: ' +
            verdict +
            '\nCandidate: ' +
            s.candidate +
            '\n' +
            JSON.stringify(evidence) +
            '\n',
        )
        if (verdict === 'fail') {
          s.feedback = evidence
          s.phase = 'build'
          transition(s, k, 'active')
        } else s.phase = s.index + 1 === s.graph.units.length ? 'destination' : 'accept'
        break
      }
      case 'destination':
        check(s, k)
        unchanged(s)
        if (probe(s, checker, 'destination', folder)) s.phase = 'accept'
        else {
          s.phase = 'build'
          transition(s, k, 'active')
        }
        break
      case 'accept': {
        unchanged(s)
        const report = folder + '/review.md'
        s.reports[k] = '../' + report.slice('.scratch/'.length)
        s.index++
        s.phase = s.index === s.graph.units.length ? 'done' : 'refine'
        transition(s, k, 'accepted', report)
        console.log('ACCEPTED', k)
        break
      }
      default:
        throw Error('Unknown phase')
    }
    saveState(s)
  }
  console.log('DESTINATION VERIFIED', s.index, 'units')
}
async function main() {
  const {
    positionals: [project, brief],
    values,
  } = parseArgs({
    allowPositionals: true,
    options: {
      checker: { type: 'string' },
      cli: { type: 'string', default: 'opencode' },
      model: { type: 'string', default: 'local/qwen4-w2#none' },
      limit: { type: 'string', default: '6' },
      'resume-interrupted': { type: 'boolean' },
    },
  })
  ensure(project && brief && values.checker, 'Usage: node factory.ts PROJECT BRIEF --checker CHECKER')
  const checker = resolve(values.checker),
    request = read(brief).trim(),
    limit = Number(values.limit)
  const client = new OpenCode(
    existsSync(values.cli) ? resolve(values.cli) : values.cli,
    values.model,
    values['resume-interrupted'],
  )
  ensure(
    request && Number.isSafeInteger(limit) && limit > 0,
    'Expected request and positive attempt limit',
  )
  const rel = relative(project, checker)
  ensure(
    /\.(?:cjs|mjs|ts)$/.test(checker) &&
      (rel.startsWith('..\\') || rel.startsWith('../') || isAbsolute(rel)),
    'Specify a trusted external Node checker',
  )
  mkdirSync(project, { recursive: true })
  process.chdir(project)
  await locked('project:' + process.cwd(), false, () =>
    drive(resume(request, checker), client, checker, limit),
  )
}
if (import.meta.main)
  main().catch((e) => {
    console.error('Stopped before acceptance:', e.message)
    process.exitCode = 1
  })
