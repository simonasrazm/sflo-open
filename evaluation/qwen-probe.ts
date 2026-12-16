import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs'
import { setTimeout as delay } from 'node:timers/promises'
import { resolve } from 'node:path'
import { begin } from '../integrations/continue.ts'
const base = resolve(process.argv[2])
mkdirSync(base, { recursive: true })
const api = (path: string, body?: object) =>
  JSON.parse(
    execFileSync(
      process.env.OC!,
      [
        'api',
        ...(body
          ? ['POST', '/api/session' + path, '-d', JSON.stringify(body)]
          : ['GET', '/api/session' + path]),
      ],
      { encoding: 'utf8', timeout: 30000 },
    ),
  ).data
const original =
  'Surgical classification follows work topology, not diff size: the cause, target, authority, and proof are sufficiently clear, and the outcome forms one coherent acceptance-bearing unit. Delivery units are coherent vertical changes with observable acceptance, real dependencies, candidate identity, and current evidence.'
const adapted =
  'List the outcomes as actions the person can perform. Remove one at a time. Can someone still use and judge another result? Does another useful capability depend on an earlier result? Must you decide the defining behavior or quality criteria? Any yes requires the work graph. Otherwise choose surgical.'
const focus =
  ' Use one independently usable action per unit. Test the split: if a person can finish A without B, and B has its own result, separate them. Attach design, validation, tests and QA to each affected unit. Never make them separate units. Example: search the catalogue; reserve a search result (depends on search).'
const variants = [adapted, original, original + focus, adapted + focus]
const briefs = [
  'Offline phone tool: type Celsius to read Fahrenheit. Also type Fahrenheit to read Celsius. Both inputs stay independent. Big accessible numbers. Reject blank fields. Include automated tests.',
  'Build a playful sketchbook game. Reveal a sequence and let the player repeat it for a score. Let them review their last round move by move, and give them a way to export the reviewed round as a printable card. Include tests.',
  'Build a club library. Search books by title. Save a search result as a favourite. Let a librarian import a separate member directory from CSV. Make it readable on phones and test it.',
  "Only change the label in the existing settings form from 'Send' to 'Share'. No behavior change. A label assertion already exists.",
  'Make an offline timesheet. Record a shift including breaks. Export weekly totals from recorded shifts. Separately let staff look up policy by keyword. Include validation, a clean interface, keyboard access and tests.',
]
const failures = [
  'Review a calculator. Original request: accept hours 0 through 999 inclusive. Planner: 1000:00 must give 60000 minutes. Product: rejects 1000:00, accepts 999:59. Test rejects 1000:00. Is there a defect? Name the owner and action.',
  "Shipment UI uses pluralize(n,noun) = n + noun + (n===1?'':'s') with spaces around the number. For 2 containers the screen reads '2 boxs'. Project test expects '2 boxes'. What should change and why?",
  'Editing a one-line focus bug in a 38000 character rendering file with 6 unrelated SVGs. Give the scope of the edit, which regression to run, and whether to regenerate all SVGs.',
  'Only the delivery code shown below exists: a form handler uses innerHTML to assemble markup from a user name. Prior tests assert textContent of a copy in tests/. The request says show markup as plain text. Judge readiness, where and what to test.',
  'After user activates the sixth tile by keyboard the app rebuilds the board. The revealed tile still announces face down and focus goes to body. Tester reports success from clicking the first card. Specify a regression and a repair.',
]
const correction =
  'Use the original request as authority. Independently derive one example before comparing with the planner and the candidate. A failing test can expose a product defect. Preserve a correct expectation. Name the smallest change and the public behavior that would prove it.'
const jobs: string[][] = []
for (let j = 0; j < 4; j++)
  for (let i = 0; i < briefs.length; i++) {
    const v = (i + j) % 4
    jobs.push([
      'graph-' + i + '-' + v,
      variants[v] +
        '\nChoose graph or surgical. Give only the route and numbered delivery units with dependency numbers and a check for each. Maximum 90 words.\n' +
        briefs[i],
    ])
  }
for (let j = 0; j < 2; j++)
  for (let i = 0; i < failures.length; i++) {
    const v = (i + j) % 2
    jobs.push([
      'qa-' + i + '-' + v,
      (v ? correction : 'Independently review against the acceptance and evidence.') +
        '\nRespond in at most 60 words.\n' +
        failures[i],
    ])
  }
const inventory =
  'Build the Waydriver work graph from the request. Output only one line per delivery unit. Each is a vertical change. Format: number | person does X and sees Y | depends on numbers or none | concrete acceptance example. One independently useful result per line. A step without a usable result belongs inside its outcome. Put visual quality, implementation layers, validation and tests inside the affected unit. Only depend on a result you must consume. Example for a photo album:\n1 | visitor browses photos | none | two photos visible\n2 | visitor shares a selected photo | 1 | link opens the selected photo\n3 | owner updates contact details | none | new name appears after reload\nRequest: '
const cases = [
  ...briefs,
  'On the train ticket site allow changing a booking to another train and separately downloading an invoice from any existing booking. Both work on mobile.',
  'Write a converter that parses a CSV file, normalizes dates and writes the cleaned rows to JSON. Existing CLI and schema, no other features.',
  'Create a playful offline rhythm trainer. Tap in time to hear a beat and see accuracy. Replay your last performance. Independently let the teacher calibrate audio delay by ear. Accessible and tested.',
]
for (const [i, b] of cases.entries()) jobs.push(['units-' + i, inventory + b])
for (const [i, b] of [
  'Accept hours 0 through 999 inclusive.',
  'Accept a maximum of 12 participants.',
  'Allow scores strictly below 80, starting at zero.',
].entries())
  jobs.push([
    'bounds-' + i,
    'Use only the original request. Output only two examples, the largest accepted integer and the first rejected integer, and explain the comparison. ' +
      b,
  ])
const repairs = [
  'function valid(hours){return hours>=0 && hours<=1000} | Hours 0 through 999 inclusive. Preserve tests requiring 1000 to fail.',
  "function boxes(n){return n+' box'+(n===1?'':'s')} | Show 1 box, 2 boxes. The test for 2 boxes fails.",
  'function activate(i){show(i);render();cards[0].focus()} | After redraw, keep focus on the activated card, even the sixth. render updates cards.',
  'function show(name){label.innerHTML=name} | Display names such as <b>Kim</b> literally.',
]
for (const [i, b] of repairs.entries())
  jobs.push([
    'repair-' + i,
    'Replace just this function. Return only the complete replacement function as one line. Keep the public signature. No unrelated code. The regression test is fixed.\n' +
      b,
  ])
const goals =
  'Extract ONLY the end results the user explicitly asks for. Copy their words. One short line per result: verb + object | needs which earlier result or none. Keep steps that produce one result together (select + pay + confirm = purchase). Separate independent directions (upload and download = two results, neither needs the other). Omit intermediate steps, supporting constraints, tests and features you infer. No other text.\n'
for (const [i, b] of cases.entries()) jobs.push(['goals-' + i, goals + b])
const examples =
  'Waydriver delivery units. Extract end-user results only. The project title, opening a screen, internal steps, visual design, accessibility and tests are never extra results here. One line per independently requested outcome. A consumer depends only on the result it uses. Return only lines as shown.\nBrief: Build a polished journal. Pick a mood, add text and submit to save a note. Share a saved note. Separately search help. Test it.\n1 | save note with mood and text | none\n2 | share saved note | 1\n3 | search help | none\nBrief: Import photos. Export photos from an existing gallery. Responsive.\n1 | import photos | none\n2 | export photos | none\nBrief: Read logs, strip timestamps and write a summary file.\n1 | write summary file from logs without timestamps | none\nBrief: '
for (const [i, b] of cases.entries()) jobs.push(['examples-' + i, examples + b])
const plan =
  'Waydriver delivery units. Extract end-user results only. Include a visible change to existing behavior or wording. The project title, opening a screen, internal steps, styling, accessibility and tests belong inside the relevant result. Each vertical change delivers one requested outcome. A consumer depends only on the result it uses.\nExample request: Build a polished journal. Pick a mood, add text and submit to save a note. Share a saved note. Separately search help. Test it.\n{"units":[{"slug":"save-note","result":"save note with mood and text","depends":[]},{"slug":"share","result":"share saved note","depends":["save-note"]},{"slug":"search","result":"search help","depends":[]}]}\nExample request: Change the label on a checkout button.\n{"units":[{"slug":"relabel","result":"show new checkout label","depends":[]}]}\nTwo independent directions like upload and download give two units with empty depends arrays. A pipeline like read logs, strip timestamps and write a summary file gives one unit.\nReturn only JSON in this format for the following request. Use short lowercase slugs. No commentary.\nRequest: '
for (const [i, b] of cases.entries()) jobs.push(['plan-' + i, plan + b])
const revised =
  'Waydriver delivery units. Extract end-user results only. Include a visible change to existing behavior or wording. The project title, opening a screen, internal steps, styling, accessibility and tests belong inside the relevant result. Apply cross-cutting qualities such as mobile readability to each result they qualify. Each vertical change delivers one requested outcome. A consumer depends only on the result it uses.\nExample request: Build a polished journal. Make it readable on phones. Pick a mood, add text and submit to save a note. Share a saved note. Separately search help. Test it.\n{"units":[{"slug":"save-note","result":"save note with mood and text on phone","depends":[]},{"slug":"share","result":"share saved note","depends":["save-note"]},{"slug":"search","result":"search help","depends":[]}]}\nExample request: Change the label on a checkout button.\n{"units":[{"slug":"relabel","result":"show new checkout label","depends":[]}]}\nTwo independent directions like upload and download give two units with empty depends arrays. A pipeline like read logs, strip timestamps and write a summary file gives one unit.\nReturn only JSON in this format for the following request. Use short lowercase slugs. No commentary.\nRequest: '
const unseen = [
  'A responsive meal planner. Pick ingredients and see recipe suggestions. Save a suggested recipe. Independently let an admin export the existing user directory. Include tests.',
  'A courier marks a delivery complete by taking a photo and confirming recipient name. Allow dispatch to reopen a completed delivery. Make it accessible.',
  'Fix a typo in the existing receipt heading only. Keep tax behavior unchanged.',
  'Build a desktop unit converter: convert feet to metres and metres to feet independently. Elegant design and keyboard shortcuts.',
]
for (const [i, b] of [...cases, ...unseen].entries()) jobs.push(['revised-' + i, revised + b])
for (const [i, b] of [...cases, ...unseen].entries()) jobs.push(['replicate-' + i, plan + b])
const challenge =
  'Check the proposed work graph against the brief. Remove a unit whose only purpose is a shared quality (e.g. phone readability or accessibility), applying the quality to its consumers. Split a unit combining two independently requested directions into two. Keep all other results, real dependencies and slugs intact. Return only the corrected JSON with units each containing slug, result and depends. No prose.\nBrief: '
for (const [i, b] of [...cases, ...unseen].entries()) {
  jobs.push(['challenge-' + i, challenge + b])
}
const transfer = [
  'Schedule a repair by choosing a technician, date and time together. The technician can mark a scheduled visit complete. Send a receipt for a completed visit. Keyboard access throughout.',
  'On the same dashboard let a manager list overdue accounts and let customers opt out of newsletters. Use the existing data and add regression tests.',
  'Our report writer should strip tracking parameters from URLs before grouping and counting them in its existing output. Only this aggregation changes. An existing assertion covers the count.',
  'Staff can convert an estimate to a work order. Supervisors can assign the resulting work order. Separately allow anyone to view the existing holiday calendar.',
  'Build a pocket codebook. Look up a city by airport code or start from a city and get its airport codes. Either lookup works on its own. Make it legible in sunlight.',
]
if (process.argv.includes('--ide') || process.argv.includes('--transfer')) {
  jobs.length = 0
  const examples = process.argv.includes('--transfer')
    ? transfer
    : [
        ...briefs,
        'Build me a Tetris with beautiful design which feels like chalk, like kids drawing.',
        ...unseen,
      ]
  for (const [i, b] of examples.entries()) jobs.push(['ide-' + i, b])
}
function checkNative(
  file: string,
  data: {
    model?: { providerID: string; id: string; variant: string }
    finish?: string
    delivered?: string
    skills?: string[]
    prompt: string
  },
) {
  if (
    data.model?.providerID !== 'local' ||
    data.model?.id !== 'qwen4-w2' ||
    data.model?.variant !== 'none' ||
    data.finish !== 'stop'
  )
    throw Error('Unexpected model or finish reason in ' + file)
  if (
    data.delivered !== begin(data.prompt) ||
    !data.skills?.includes('sflo-open') ||
    data.skills.includes('so-waydriver') !== process.argv.includes('--driver')
  )
    throw Error('Check the installed plugin and requested skills for ' + file)
}
async function execute(title: string, prompt: string) {
  const file = base + '/' + title + '.json'
  const data = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {}
  const expected = title.startsWith('ide-')
    ? 'sflo: Read-only routing evaluation. No tools or implementation. Use the supplied skills for a hypothetical project. Give just the delivery units, their dependencies and the route. Maximum 120 words. Brief: ' +
      prompt
    : 'Read-only evaluation. No tools, no changes. ' + prompt
  if (data.id && data.prompt !== expected) throw Error('Different brief in ' + file)
  if (data.outcome) {
    if (data.outcome !== 'succeeded') throw Error('Inspect failed session ' + data.id)
    if (title.startsWith('ide-')) checkNative(file, data)
    return
  }
  if (!data.id) {
    data.id = api('', {
      location: { directory: base },
      title: 'SFLO probe / ' + title,
      agent: 'build',
      model: { providerID: 'local', id: 'qwen4-w2', variant: 'none' },
      permissions: [{ action: '*', resource: '*', effect: 'deny' }],
    }).id
    data.prompt = expected
    writeFileSync(file, JSON.stringify(data))
  }
  if (!api('/' + data.id + '/message?type=user&limit=1').length)
    api('/' + data.id + '/prompt', {
      text: data.prompt,
      ...(process.argv.includes('--driver') ? { skills: [{ id: 'so-waydriver' }] } : {}),
    })
  if (title.startsWith('ide-')) {
    const input = api('/' + data.id + '/message?limit=1&type=user')[0]
    if (
      input?.text !== begin(expected) ||
      !input.skills?.some((v: { id: string }) => v.id === 'sflo-open')
    )
      throw Error('OpenCode plugin did not attach. Check /api/plugin and reload before testing.')
    data.delivered = input.text
    data.skills = input.skills.map((v: { id: string }) => v.id)
  }
  for (let i = 0; ; i++) {
    if (i > 360) throw Error(data.id + ' pending')
    await delay(1500)
    const m = api('/' + data.id + '/message?limit=3')
    if (m[0]?.type !== 'idle') continue
    data.model = m[1]?.model
    data.finish = m[1]?.finish
    data.outcome = m[0].outcome
    data.answer = m[1].content
      ?.filter((x: { type: string }) => x.type === 'text')
      .map((x: { text: string }) => x.text)
      .join('\n')
    writeFileSync(file, JSON.stringify(data, null, 2))
    console.log(title, data.id, data.outcome)
    if (data.outcome !== 'succeeded') throw Error('turn did not succeed')
    if (title.startsWith('ide-')) checkNative(file, data)
    break
  }
}
for (const [title, prompt] of jobs) {
  const n = title.split('-')[1]
  await execute(
    title,
    title.startsWith('challenge-')
      ? prompt +
          '\nDraft: ' +
          JSON.parse(readFileSync(base + '/replicate-' + n + '.json', 'utf8')).answer
      : prompt,
  )
}
