// Regenerate namespaced upstream skills. Never write into the source tree.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  chmodSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { isDeepStrictEqual as equal } from 'node:util'
import assert from 'node:assert/strict'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const names: Record<string, { name: string; title: string; display: string; mode: string }> = JSON.parse(
  readFileSync(join(root, 'utilities/port-names.json'), 'utf8'),
)
const lock = join(root, 'utilities/port.lock.json')
const ids = Object.fromEntries(Object.entries(names).map(([k, v]) => [k, v.name]))
const titles = Object.fromEntries(Object.values(names).map((v) => [v.title, v.display]))
function pattern(table: Record<string, string>) {
  return (
    '(?<![\\w-])(?:' +
    Object.keys(table)
      .sort((a, b) => b.length - a.length)
      .map((s) => s.replace(/[.*+?^\x24{}()|[\]\\]/g, '\\$&'))
      .join('|') +
    ')(?![\\w-])'
  )
}
const id = new RegExp(pattern(ids), 'g'),
  title = new RegExp('(?<!SO )' + pattern(titles) + '(?! Open\\b)', 'g')
function render(s: string) {
  return s
    .replace(id, (k, i) =>
      k === 'retrospective' && s.startsWith(' revision', i + k.length) ? k : ids[k],
    )
    .replace(title, (k) => titles[k])
}
const hash = (data: Buffer) => createHash('sha256').update(data).digest('hex')
const executable = (p: string) => !!(lstatSync(p).mode & 0o111)
function local(dir: string, file: string) {
  let path = dir
  for (const part of file.split('/')) {
    assert(part && part !== '.' && part !== '..' && !part.includes('\\'), 'Invalid path')
    path = join(path, part)
    assert(!lstatSync(path, { throwIfNoEntry: false })?.isSymbolicLink(), 'Linked path: ' + path)
  }
  return path
}
function files(dir: string): string[] {
  return readdirSync(join(root, dir), { withFileTypes: true }).flatMap((entry) => {
    if (entry.name === '__pycache__' || entry.name === '.DS_Store') return []
    const file = dir + '/' + entry.name
    assert(!entry.isSymbolicLink(), 'Linked file: ' + file)
    return entry.isDirectory() ? files(file) : [file]
  })
}
type Receipt = { executable: boolean; generated: string; sha256: string; source: string }
function check() {
  const old: Record<string, Receipt> = JSON.parse(readFileSync(lock, 'utf8'))
  const all = files('skills'),
    skills = new Set(all.filter((f) => /^skills\/[^/]+\/SKILL\.md$/.test(f)).map((f) => f.split('/')[1]))
  assert.deepEqual(skills, new Set(Object.values(ids)), 'Skill inventory mismatch')
  const vendor = new Set(
    Object.values(names)
      .filter((v) => v.mode === 'vendor')
      .map((v) => v.name),
  )
  assert.deepEqual(
    new Set(all.filter((f) => vendor.has(f.split('/')[1]))),
    new Set(Object.keys(old)),
    'Vendor file set changed',
  )
  for (const file of all) {
    const p = join(root, file),
      data = readFileSync(p),
      meta = old[file]
    if (meta)
      assert(
        hash(data) === meta.generated &&
          (process.platform === 'win32' || executable(p) === meta.executable),
        'Local vendor edit: ' + file,
      )
    if (!/\.(md|yaml|ts|py|js|html)$/.test(file)) continue
    const text = data.toString()
    assert(render(text) === text, 'Stale name in ' + file)
    if (file.endsWith('.md'))
      for (const ref of text.match(/\b(?:so-[a-z0-9-]+|smart-shot-open|sflo-open)\b/g) ?? [])
        assert(skills.has(ref), file + ': missing skill dependencies ' + ref)
  }
  console.log(skills.size, 'names checked,', Object.keys(old).length, 'vendored files verified')
  return old
}
function refresh(dir: string) {
  const source = resolve(dir)
  assert(source !== root && !lstatSync(source).isSymbolicLink(), 'Use the separate upstream checkout')
  const old = existsSync(lock) ? check() : {}
  const git = (args: string[]) =>
    execFileSync('git', ['--no-optional-locks', 'ls-files', ...args, '-z', '--', 'skills'], {
      cwd: source,
      encoding: 'utf8',
    }).split('\0')
  const inputs = git(['-co', '--exclude-standard'])
  const modes = new Set(
    git(['-s'])
      .filter((x) => x.startsWith('100755 '))
      .map((x) => x.slice(x.indexOf('\t') + 1)),
  )
  const next: Record<string, Receipt> = {},
    writes = new Map<string, Buffer>()
  for (const [name, v] of Object.entries(names)) {
    if (v.mode !== 'vendor') continue
    const prefix = 'skills/' + name + '/'
    assert(inputs.includes(prefix + 'SKILL.md'), 'Missing ' + name)
    for (const file of inputs.filter((f) => f.startsWith(prefix))) {
      const p = local(source, file),
        data = readFileSync(p)
      const output = /\.(md|yaml|ts|js|html|json|py)$/.test(file)
        ? Buffer.from(render(data.toString()))
        : data
      const target = 'skills/' + v.name + '/' + file.slice(prefix.length),
        dest = local(root, target)
      assert(
        old[target] || !existsSync(dest) || readFileSync(dest).equals(output),
        'Unexpected file ' + target,
      )
      next[target] = {
        executable: process.platform === 'win32' ? modes.has(file) : executable(p),
        generated: hash(output),
        sha256: hash(data),
        source: file,
      }
      if (!equal(old[target], next[target])) writes.set(target, output)
    }
  }
  for (const file in old) assert(next[file], 'Review upstream removal: ' + file)
  for (const [file, out] of writes) {
    const p = join(root, file)
    mkdirSync(dirname(p), { recursive: true })
    writeFileSync(p, out)
    chmodSync(p, next[file].executable ? 0o755 : 0o644)
  }
  writeFileSync(
    lock,
    JSON.stringify(
      Object.fromEntries(Object.entries(next).sort(([a], [b]) => (a < b ? -1 : 1))),
      null,
      2,
    ) + '\n',
  )
}
if (process.argv.length === 4 && process.argv[2] === 'refresh') refresh(process.argv[3])
else assert(process.argv.length === 2, 'Usage: node utilities/port.ts [refresh ../skills]')
check()
