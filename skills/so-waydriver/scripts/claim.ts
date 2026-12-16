import { existsSync, mkdirSync, readdirSync, rmdirSync, writeFileSync } from 'node:fs'
import { dirname, resolve, isAbsolute } from 'node:path'
import { digest, discovery, ensure, local, read, verify } from './verify_pair.ts'

function graph(folder: string, key: string) {
  const map = read(local(folder + '/map.md')),
    plan = read(local(folder + '/delivery.md'))
  const links = (s: string) =>
    new Set([...s.matchAll(/\[[^\]\n]+\]\((?:\.\/)?([^()\n]+)\)/g)].map((m) => m[1]))
  const decisions = links(map),
    targets = links(plan),
    errors: string[] = []
  if (!decisions.has('delivery.md')) errors.push('Link [Delivery](delivery.md) from map.md')
  if (!targets.has('delivery/' + key + '.md'))
    errors.push('Link [' + key + '](delivery/' + key + '.md) from delivery.md')
  if (
    [...targets].filter((p) => /^delivery\/\d\d-[a-z0-9-]+\.md$/.test(p)).length === 1 &&
    !/^(Planned|One unit):[ \t]+\S/im.test(plan)
  )
    errors.push(
      'Record Planned: next result and dependencies, or One unit: why inseparable and needs a run',
    )
  let count = 0
  try {
    count = discovery(map, key)
  } catch (e) {
    errors.push((e as Error).message)
  }
  const issues = local(folder + '/issues')
  if (existsSync(issues))
    for (const issue of readdirSync(issues).filter((p) => p.endsWith('.md'))) {
      if (!decisions.has('issues/' + issue)) errors.push('Link issues/' + issue + ' from map.md')
      if (
        !/^Type:[ \t]*(Grilling|Research|Prototype|Task)[ \t]*$/im.test(
          read(local(issues + '/' + issue)),
        )
      )
        errors.push(issue + ' needs Type: Grilling, Research, Prototype or Task')
    }
  ensure(!errors.length, errors.join('\n'))
  return count
}
export function claim(
  root: string,
  effort: string,
  key: string,
  owner: string,
  acceptance: string,
  replay = false,
) {
  ensure(
    isAbsolute(root) && resolve(root) === process.cwd(),
    'Run from the target root and supply its absolute path',
  )
  ensure(
    /^[a-z0-9][a-z0-9-]*$/.test(effort) && /^\d\d-[a-z0-9][a-z0-9-]*$/.test(key),
    'Expected effort and NN-slug',
  )
  ensure(owner.trim() && !/[\r\n]/.test(owner) && acceptance.trim(), 'Provide owner and acceptance')
  const folder = '.scratch/' + effort,
    unit = folder + '/delivery/' + key + '.md',
    dir = '.scratch/.sflo/' + key,
    run = dir + '/run.md',
    snapshot = dir + '/contract.md'
  for (const path of [unit, run, snapshot])
    ensure(!existsSync(local(path)) || replay, 'Inspect existing binding at ' + path)
  const count = graph(folder, key)
  mkdirSync(dirname(unit), { recursive: true })
  const lock = dirname(unit) + '/.' + key.slice(0, 2) + '.claim'
  // The factory already holds an OS lock and journals its reservation.
  const locked = effort !== 'factory' || owner !== 'factory'
  if (locked) mkdirSync(lock)
  try {
    ensure(
      !readdirSync(dirname(unit)).some(
        (p) => p.startsWith(key.slice(0, 3)) && p.endsWith('.md') && (!replay || p !== key + '.md'),
      ),
      'Unit number already exists',
    )
    mkdirSync(dirname(dir), { recursive: true })
    if (!replay || !existsSync(dir)) mkdirSync(dir)
    function create(p: string, text: string) {
      if (replay && existsSync(p))
        ensure(read(p) === text.replace(/\r\n/g, '\n'), 'Conflicting record during recovery: ' + p)
      else writeFileSync(p, text, { flag: 'wx' })
    }
    create(snapshot, acceptance)
    create(
      unit,
      '# ' +
        key +
        '\nStatus: active\nOwner: ' +
        owner +
        '\nBlocked by: none\nAcceptance: ' +
        snapshot +
        '\nRun: ' +
        run +
        '\nCandidate: pending\nEvidence: pending\n',
    )
    create(
      run,
      '# ' +
        key +
        '\nExecutor: markdown\nUnit: ' +
        unit +
        '\nContract: ' +
        digest(snapshot) +
        ' ' +
        snapshot +
        '\nDiscovery: ' +
        count +
        '\n\n## Execution\nStatus: active\nOwner: ' +
        owner +
        '\nCandidate: not yet produced\nNext: verify binding and implement the accepted change\nResources: unknown\n\n## Checks and repairs\nPending\n',
    )
    verify(unit, 'active', [], root, [run, snapshot])
    return [unit, run]
  } finally {
    if (locked) rmdirSync(lock)
  }
}
if (import.meta.main) {
  const args = process.argv.slice(2)
  if (args.length !== 5) {
    console.log('Usage: node claim.ts ABSOLUTE_ROOT EFFORT NN-slug OWNER ACCEPTANCE')
    if (args[0] !== '--help') process.exitCode = 1
  } else
    try {
      console.log(claim(args[0], args[1], args[2], args[3], args[4]).join('\n'))
      console.log(
        'Mark active in delivery.md and remove from the unclaimed frontier. Verify the pair. For implementation run a failing project test now and record Test: <project path>.',
      )
    } catch (e) {
      console.error((e as Error).message)
      process.exitCode = 1
    }
}
