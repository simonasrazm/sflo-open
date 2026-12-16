import { randomUUID } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { createServer } from 'node:net'
import { existsSync, mkdirSync, renameSync, writeFileSync } from 'node:fs'
import { dirname, basename, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { setTimeout as delay } from 'node:timers/promises'
import { hash, read, ensure, local } from '../../so-waydriver/scripts/verify_pair.ts'

// A loopback reservation is released by the OS even on process termination.
export async function locked<T>(name: string, wait: boolean, task: () => Promise<T>): Promise<T> {
  const port = 20000 + (parseInt(hash(name).slice(0, 8), 16) % 28000)
  const server = createServer((socket) => socket.destroy())
  for (;;) {
    try {
      await new Promise<void>((ok, fail) =>
        server.once('error', fail).listen(port, '127.0.0.1', () => {
          server.off('error', fail)
          ok()
        }),
      )
      break
    } catch (e) {
      if (!wait || (e as NodeJS.ErrnoException).code !== 'EADDRINUSE') throw e
      await delay(1000)
    }
  }
  try {
    return await task()
  } finally {
    server.close()
  }
}
export function write(path: string, body: string) {
  local(path)
  mkdirSync(dirname(path), { recursive: true })
  const tmp = local(path + '.' + randomUUID() + '.tmp')
  writeFileSync(tmp, body, { flag: 'wx' })
  // Short-lived readers on Windows can prevent replacement. Never unlink the destination.
  for (let i = 0; ; i++) {
    try {
      renameSync(tmp, path)
      break
    } catch (e) {
      if (
        i === 8 ||
        process.platform !== 'win32' ||
        !['EBUSY', 'EACCES', 'EPERM'].includes((e as NodeJS.ErrnoException).code ?? '')
      )
        throw e
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 25 * (i + 1))
    }
  }
}
export const save = (path: string, data: unknown) => write(path, JSON.stringify(data, null, 2))
type Message = {
  type: string
  content: { type: string; text: string }[]
  error?: { message?: string }
  outcome?: string
  text: string
}
export type Reply = { id: string; answer: string; exhausted?: boolean }
export class OpenCode {
  cli: string
  model: { providerID: string; id: string; variant?: string }
  restart: boolean
  constructor(cli: string, model: string, restart = false) {
    this.cli = cli
    this.restart = restart
    const [name, variant] = model.split('#'),
      [providerID, ...rest] = name.split('/')
    ensure(providerID && rest.length, 'Specify provider/model')
    this.model = { providerID, id: rest.join('/'), variant }
  }
  api(path: string, body?: unknown): any {
    const args = ['api', body === undefined ? 'GET' : 'POST', '/api/session' + path]
    if (body !== undefined && body !== null) args.push('-d', JSON.stringify(body))
    const reply = JSON.parse(
      execFileSync(this.cli, args, { encoding: 'utf8', timeout: 60000, maxBuffer: 16000000 }),
    )
    if (body === null) return reply.interrupted
    ensure('data' in reply, 'No OpenCode data for ' + path)
    return reply.data
  }
  async ask(folder: string, title: string, prompt: string, skill: string): Promise<Reply> {
    return locked(this.model.providerID + '/' + this.model.id, true, async () => {
      const path = local(folder + '/turn.json')
      const previous = existsSync(path) ? JSON.parse(read(path)) : null
      if (previous?.outcome === 'interrupted' && !previous.exhausted) {
        ensure(
          this.restart,
          'Interrupted. Inspect ' +
            folder +
            ' and explicitly --resume-interrupted to start a fresh turn.',
        )
        this.restart = false
        renameSync(path, local(folder + '/' + previous.id + '.json'))
      }
      const turn = existsSync(path)
        ? previous
        : {
            id: this.api('', {
              location: { directory: process.cwd() },
              title: 'SFLO ' + basename(process.cwd()) + ' / ' + title,
              agent: 'build',
              model: this.model,
              permissions: [{ action: '*', resource: '*', effect: 'deny' }],
            }).id,
            model: this.model,
            prompt,
            skill,
          }
      ensure(turn.prompt === prompt && turn.skill === skill, 'Prompt changed during recovery')
      save(path, turn)
      this.restart = false
      const prefix = '/' + turn.id
      console.log(title, turn.id)
      if ('answer' in turn) return turn
      // A factory session owns exactly one user message. A later prompt,
      // including a repeated one, invalidates the association with this turn.
      const userMessages = () => this.api(prefix + '/message?limit=2&type=user')
      const matches = (users: { text: string; id?: string }[]) =>
        users.length === 1 &&
        typeof users[0].text === 'string' &&
        hash(users[0].text) === turn.sent_hash &&
        (!turn.messageID || users[0].id === turn.messageID)
      if (!turn.sent) {
        const roles = skill ? [{ id: skill }] : []
        const body: { text: string; skills: { id: string }[]; files?: { uri: string }[] } = {
          text: prompt,
          skills: roles,
        }
        if (JSON.stringify(body).length > 22000) {
          const i = prompt.indexOf('\n## Files\n')
          ensure(i > 0 && i < 20000, 'Phase prompt too long')
          const file = folder + '/source.txt'
          write(file, prompt.slice(i))
          body.text = prompt.slice(0, i) + '\nSee source.txt attached.'
          body.files = [{ uri: pathToFileURL(resolve(file)).href }]
        }
        turn.sent_hash = hash(body.text)
        const users = userMessages()
        if (!users.length) turn.messageID = this.api(prefix + '/prompt', body)?.id
        else {
          ensure(matches(users), 'Unexpected prompt in session')
          turn.messageID = users[0].id
        }
        turn.sent = true
        save(path, turn)
      }
      const deadline = Date.now() + 1800000
      while (Date.now() < deadline) {
        const items: Message[] = this.api(prefix + '/message?limit=3'),
          [last, assistant] = items
        const exhausted = items.some(
          (m) =>
            m.type === 'assistant' && m.error?.message?.includes('Thinking/output budget exhausted'),
        )
        if (last?.type === 'idle') {
          if (last.outcome === 'succeeded')
            ensure(
              matches(userMessages()),
              'Unexpected prompt in session. Inspect the saved turn before continuing.',
            )
          turn.outcome = last.outcome
          if (last.outcome === 'failed' && exhausted) turn.exhausted = true
          turn.answer =
            last.outcome === 'succeeded' && !turn.exhausted && assistant?.type === 'assistant'
              ? assistant.content
                  .filter((p) => p.type === 'text')
                  .map((p) => p.text)
                  .join('\n')
              : ''
          save(path, turn)
          ensure(
            turn.outcome !== 'interrupted' || turn.exhausted,
            'Interrupted. Inspect ' + folder + ' before using --resume-interrupted.',
          )
          return turn
        }
        if (
          exhausted &&
          !turn.exhausted &&
          items.at(-1)?.type === 'user' &&
          items.slice(0, -1).every((m) => m.type === 'assistant') &&
          hash(items.at(-1)!.text) === turn.sent_hash &&
          matches(userMessages())
        ) {
          if (this.api(prefix + '/interrupt', null)) {
            turn.exhausted = true
            save(path, turn)
          }
        }
        await delay(3500)
      }
      throw Error(turn.id + ' still pending. Reattach by resuming this factory.')
    })
  }
}
