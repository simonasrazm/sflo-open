const fs = require('node:fs'),
  path = require('node:path'),
  assert = require('node:assert/strict')
const [stage, idx, count] = process.argv.slice(2)
const final = stage === 'destination' || idx === count
const root = process.cwd(),
  origin = 'https://project.invalid'
const art = path.join(root, '.scratch', 'evidence')
const error = []
const diagnostics = []
const loadedScripts = new Set()
function assertSuiteLoaded(files, scripts) {
  for (const file of files) {
    if (/^tests\/.*\.m?js$/i.test(file))
      assert.ok(
        scripts.includes('/' + file),
        'tests/index.html did not load ' +
          file +
          '. Wire the regression into the active suite and keep the running test count.',
      )
  }
}
exports.assertSuiteLoaded = assertSuiteLoaded
async function page(browser, width, height, entry = '/index.html') {
  const p = await browser.newPage({
    viewport: { width, height },
    offline: true,
    serviceWorkers: 'block',
    acceptDownloads: false,
  })
  p.setDefaultTimeout(3500)
  p.on('pageerror', (e) => error.push(e.message))
  if (entry === '/tests/index.html') {
    p.on('response', (r) => {
      if (r.ok() && r.request().resourceType() === 'script')
        loadedScripts.add(decodeURIComponent(new URL(r.url()).pathname))
    })
    p.on('console', (m) => {
      if (['warning', 'error'].includes(m.type()) && diagnostics.length < 8)
        diagnostics.push(m.text().slice(0, 200))
    })
  }
  p.on('dialog', (d) => {
    error.push('System dialog requested')
    d.dismiss()
  })
  await p.route('**/*', async (r) => {
    const u = new URL(r.request().url()),
      rel = decodeURIComponent(u.pathname.slice(1))
    const file = path.resolve(root, rel)
    if (
      u.origin !== origin ||
      !file.startsWith(root + path.sep) ||
      rel.includes('..') ||
      rel.startsWith('.') ||
      !fs.existsSync(file) ||
      !fs.statSync(file).isFile()
    )
      return r.abort()
    return r.fulfill({
      path: file,
      headers: {
        'Content-Security-Policy':
          "default-src 'self' data:; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; connect-src 'none'; frame-src 'self'; form-action 'none'; object-src 'none'",
      },
    })
  })
  await p.goto(origin + entry)
  return p
}
async function shot(p, label) {
  await p.screenshot({ path: path.join(art, idx + '-' + label + '.png') })
}
async function garden(p, w) {
  const cards = p.locator('[data-card]'),
    turns = p.locator('#turns')
  assert.equal(await cards.count(), 12, 'expect 12 [data-card] buttons')
  await shot(p, w + '-entry')
  const face = (i) => cards.nth(i).getAttribute('data-face')
  const click = (i) => cards.nth(i).click({ timeout: 1100 })
  const reset = () => p.locator('#restart').click()
  const faces = () => cards.evaluateAll((c) => c.map((x) => x.getAttribute('data-face') || ''))
  const checkTurns = async (n) => assert.equal((await turns.innerText()).trim(), String(n), 'turns')
  assert.ok(
    (await faces()).every((v) => !v),
    'Hidden pairs leak data-face',
  )
  await checkTurns(0)
  await cards.first().focus()
  await p.keyboard.press('Enter')
  await p.waitForTimeout(330)
  assert.ok(await face(0), 'Keyboard did not reveal first card')
  if (final) {
    const [focus, label] = await cards
      .first()
      .evaluate((c) => [document.activeElement === c, c.getAttribute('aria-label') || ''])
    assert.ok(
      focus && !/face[ -]?down/i.test(label),
      'After Enter, the revealed card should retain focus and no longer announce face down. Observed focus=' +
        focus +
        ', label=' +
        label +
        '. Tab must continue through the grid. Restore focus after rebuilding cards, update aria-label when revealed. Use focused EDITs on renderBoard and CSS. Do not copy unchanged SVG art.',
    )
  }
  await checkTurns(0)
  let mismatch = false,
    mismatchIndex
  for (let i = 1; i < 12 && !mismatch; i++) {
    if (!(await face(0))) await click(0)
    await click(i)
    await p.waitForTimeout(75)
    const before = await faces()
    if (before[i] && before[0] && before[i] !== before[0]) {
      mismatch = true
      mismatchIndex = i
      const j = i === 2 ? 3 : 2
      const b = await cards.nth(j).boundingBox()
      await p.mouse.click(b.x + b.width / 2, b.y + b.height / 2)
      assert.ok(!(await face(j)), 'third pick during mismatch')
      await p.waitForTimeout(1750)
      assert.ok(!(await face(0)) && !(await face(i)), 'mismatches should hide')
    } else if (!mismatch) {
      assert.ok(before[i] && before[0], 'Missing or premature concealment of faces')
      await checkTurns(1)
      if (+idx === 1 && !final) {
        console.log('First pair matched and counted')
        return
      }
      await reset()
      await p.waitForTimeout(300)
    }
  }
  assert.ok(mismatch, 'could not see two distinct cards')
  await checkTurns(1)
  if (+idx > 1 || final) {
    await click(0)
    await click(mismatchIndex)
    await reset()
    await click(0)
    await p.waitForTimeout(1800)
    assert.ok(
      await face(0),
      'Restart during a delayed mismatch, pick card 0 again. Old timer corrupted new round. Cancel previous pending callbacks on reset.',
    )
    await checkTurns(0)
    await reset()
  }
  // Play from observable reveals only. First learn the board in pairs.
  const ids = [],
    done = new Set()
  let n = +idx > 1 || final ? 0 : 1
  for (let i = 0; i < 12; i += 2) {
    await click(i)
    await click(i + 1)
    await p.waitForTimeout(90)
    ids.push(await face(i), await face(i + 1))
    assert.ok(ids[i] && ids[i + 1], 'Both reveals must be observable')
    await checkTurns(++n)
    if (ids[i] !== ids[i + 1]) {
      await p.waitForFunction(
        (i) => !document.querySelectorAll('[data-card]')[i].getAttribute('data-face'),
        i,
      )
      await p.waitForTimeout(300)
    } else done.add(ids[i])
  }
  assert.equal(new Set(ids).size, 6, 'six distinct garden pairs')
  for (const v of new Set(ids)) {
    const a = ids.indexOf(v),
      b = ids.lastIndexOf(v)
    assert.notEqual(a, b, 'Every tile has a mate')
    if (!done.has(v)) {
      await click(a)
      await click(b)
      await checkTurns(++n)
    }
    assert.equal(await face(a), v, 'Matched pair must persist')
    if (done.size === 2) await shot(p, w + '-playing')
    done.add(v)
  }
  await p.waitForTimeout(550)
  await shot(p, w + '-won')
  if (+idx > 1 || final) {
    await p.locator('#victory').waitFor({ state: 'visible' })
    assert.ok(
      (await p.locator('#victory').innerText()).includes(String(n)),
      'victory must include turns',
    )
    await reset()
    await checkTurns(0)
    assert.ok(
      (await faces()).every((v) => !v),
      'reset must conceal all pairs',
    )
    assert.ok(!(await p.locator('#victory').isVisible()), 'reset must hide victory')
    await click(0)
    await click(1)
    if ((await face(0)) === ids[0] && (await face(1)) === ids[1]) {
      await reset()
      await click(0)
      await click(1)
      assert.ok((await face(0)) !== ids[0] || (await face(1)) !== ids[1], 'shuffle appears fixed')
    }
  }
  console.log(w, 'played six pairs', n, 'turns, matched cards persist and mismatches locked')
}
async function library(p, w) {
  const el = (id) => p.locator('#' + id)
  const input = async (n, b) => {
    await el('books').fill(String(n))
    await el('capacity').fill(String(b))
  }
  const value = async (id, n) => assert.equal((await el(id).innerText()).trim(), String(n), id)
  await shot(p, w + '-entry')
  for (const [a, b] of [
    [1, 2],
    [5, 4],
    [12, 3],
    [999, 1],
    [2, 999],
    [999, 999],
  ]) {
    await input(a, b)
    await p.waitForTimeout(100)
    const n = Math.ceil(a / b)
    await value('boxes', n)
    await value('spare', n * b - a)
  }
  for (const v of ['', -1, 0, 1.5, 1000]) {
    for (const [a, b] of [
      [v, 2],
      [7, v],
    ]) {
      await input(a, b)
      await p.waitForTimeout(90)
      assert.ok(
        !/^\d+$/.test((await el('boxes').innerText()).trim()),
        'invalid or blank input should clear stale boxes: ' + a + ' / ' + b,
      )
    }
  }
  await input(0, 2)
  assert.ok((await el('error').innerText()).trim(), 'Zero must show validation feedback in #error')
  await shot(p, w + '-invalid')
  await input(5, 4)
  await el('books').focus()
  await shot(p, w + '-estimate')
  console.log(w, '6 estimates and 10 invalid cases checked')
  if (!final && (+idx === 1 || !(await el('add').count()))) return
  const rows = p.locator('[data-shipment]')
  const add = async (name, a, b) => {
    await el('name').fill(name)
    await input(a, b)
    if (await el('add').isEnabled()) await el('add').click()
  }
  await add('Hill', 5, 4)
  await add('Pine', 2, 4)
  assert.equal(await rows.count(), 2, 'Two named shipments')
  assert.ok((await rows.first().innerText()).includes('Hill'), 'Name missing')
  await value('total', 3)
  await shot(p, w + '-rows')
  const hill = (await rows.first().innerText()).replace(/\s+/g, ' ')
  assert.ok(
    !/\bboxs\b|\b2 box\b/i.test(hill),
    'Incorrect plural in the actual shipment: ' +
      hill +
      '. English uses 1 box and 2 boxes. Fix the product rule and verify both forms with project tests.',
  )
  await add('  ', 1, 2)
  await add('discard', 1.5, 3)
  assert.equal(await rows.count(), 2, 'Blank or invalid job added')
  await value('total', 3)
  if (!final && !(await rows.first().locator('button').count())) return
  await rows.first().locator('button').first().click()
  await value('total', 1)
  assert.equal(await rows.count(), 1, 'Remove only the selected shipment')
  assert.ok((await rows.first().innerText()).includes('Pine'))
  await add('<em>Quiet</em>', 1, 8)
  assert.ok((await rows.last().innerText()).includes('<em>Quiet</em>'), 'Name must be plain text')
  assert.equal(await rows.last().locator('em').count(), 0, 'Markup was parsed')
  await value('total', 2)
  await rows.first().locator('button').first().click()
  await rows.first().locator('button').first().click()
  await value('total', 0)
  assert.equal(await rows.count(), 0)
  await add('Pine', 1, 4)
  const label = await rows.first().innerText()
  const problems = []
  if (/\b1\s+(books|boxes)\b/i.test(label))
    problems.push(
      "Grammar in displayed shipment '" +
        label.replace(/\n/g, ' ') +
        "'. Use 1 box / 1 book, preserve plural labels. Add a project test for the changed display.",
    )
  const size = await rows.first().locator('button').first().boundingBox()
  if (size.height < 24)
    problems.push(
      'Small Remove button (' + size.height + 'px high). Make it at least 32px tall on phones.',
    )
  await add('W'.repeat(60), 5, 4)
  if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth))
    problems.push(
      'Unbroken 60-character names overflow. Wrap the name and keep the remove action reachable at 375px.',
    )
  await shot(p, w + '-boundary')
  if (problems.length) throw Error(problems.join(' '))
  console.log('Sum of independent roundings, invalid adds, plain names, removal and empty reset passed')
}
async function duration(p, w) {
  const el = (id) => p.locator('#' + id)
  await shot(p, w + '-entry')
  const check = async (input, output, value, expected) => {
    await el(input).fill(value)
    await p.waitForTimeout(80)
    const actual = (await el(output).innerText()).trim()
    if (expected === null)
      assert.ok(
        !/^\d+(?::\d+)?$/.test(actual),
        'Typing ' +
          JSON.stringify(value) +
          ' into #' +
          input +
          ' must clear #' +
          output +
          ', saw ' +
          actual +
          '. ' +
          (input === 'duration'
            ? 'Check the reverse conversion from H:MM to minutes. Require exactly two minute digits (00–59) and hours 0–999. Test that direction in the real rules.'
            : 'Check conversion of whole minutes 0–59999 to H:MM.'),
      )
    else assert.equal(actual, expected, input + ' ' + value + ' must display ' + expected)
  }
  const forward = (value, expected) => check('minutes', 'clock', value, expected)
  for (const n of [0, 1, 59, 60, 61, 1439, 1440, 1500, 59999])
    await forward(String(n), Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0'))
  for (const invalid of ['', '-1', '1.5', '1.0', '1e2', '0x10', '60000', 'xx'])
    await forward(invalid, null)
  await forward('1500', '25:00')
  console.log(w, 'minutes to duration passed')
  if (!final && !(await el('duration').count())) return
  const reverse = (value, expected) => check('duration', 'count', value, expected)
  for (const [v, n] of [
    ['0:00', 0],
    ['0:59', 59],
    ['1:00', 60],
    ['24:00', 1440],
    ['25:30', 1530],
    ['999:59', 59999],
  ])
    await reverse(v, String(n))
  for (const invalid of ['', 'xx', '1:5', '-1:10', '3:60', '1.5:00', '1000:00'])
    await reverse(invalid, null)
  await reverse('17:05', '1025')
  assert.equal(await el('minutes').inputValue(), '1500', 'reverse changed forward input')
  await forward('65', '1:05')
  assert.equal(await el('duration').inputValue(), '17:05', 'forward changed reverse input')
  for (const id of ['minutes', 'duration'])
    assert.equal(
      await el(id).evaluate((x) => x.type),
      'text',
      id + ' must be a text input for malformed values',
    )
  await shot(p, w + '-results')
  console.log(w, 'reverse conversion and input isolation passed')
}
function reviewVisual() {
  const crypto = require('node:crypto')
  const hash = crypto.createHash('sha256')
  const names = fs
    .readdirSync('.', { recursive: true })
    .map((s) => s.replaceAll('\\', '/'))
    .filter((x) => !x.startsWith('.') && fs.statSync(x).isFile())
    .sort()
  for (const n of names)
    hash.update(n + '\0').update(crypto.createHash('sha256').update(fs.readFileSync(n)).digest())
  const candidate = hash.digest('hex')
  const receipt = path.join(art, 'review-' + candidate + '.json')
  if (stage === 'check') fs.writeFileSync(path.join(art, 'candidate.txt'), candidate + '\n')
  if (stage !== 'destination' && !fs.existsSync(receipt)) return
  if (!fs.existsSync(receipt)) {
    console.error('Visual review pending:', receipt)
    process.exitCode = 2
    return
  }
  let record
  try {
    record = JSON.parse(fs.readFileSync(receipt, 'utf8').replace(/^\uFEFF/, ''))
  } catch (e) {
    console.error('Invalid visual review', receipt)
    process.exitCode = 2
    return
  }
  const { reviewer, verdict, evidence } = record || {}
  if (
    ![reviewer, evidence].every((s) => typeof s === 'string' && s.trim()) ||
    !['pass', 'fail'].includes(verdict)
  ) {
    console.error('Incomplete visual review', receipt)
    process.exitCode = 2
    return
  }
  console.log('Visual review', reviewer, verdict, evidence)
  if (verdict === 'fail') throw Error('Independent visual finding: ' + evidence)
}
exports.run = async function (kind) {
  let browser
  try {
    if (!fs.existsSync('index.html'))
      throw Error(
        'No index.html or working interface yet. Write the runnable tests first, then implement the unit, including its quality in use.',
      )
    const files = fs
      .readdirSync('.', { recursive: true })
      .map((s) => s.replaceAll('\\', '/'))
      .filter((x) => !x.startsWith('.') && !x.startsWith('tests/') && /\.(js|html|css)$/.test(x))
    const js = files.filter((n) => n.endsWith('.js'))
    const src = (n) => fs.readFileSync(n, 'utf8')
    const problems = []
    if (js.length < 2 || !js.some((n) => !/\b(document|innerHTML|querySelector)\b/.test(src(n))))
      problems.push(
        'Missing separate pure domain.js. Move the calculation or interaction rules into their own DOM-free classic script with a small API. Exercise that API in tests/index.html, not a copied DOM.',
      )
    if (!files.some((n) => n.endsWith('.css'))) problems.push('Missing separate stylesheet')
    if (kind === 'garden' && files.some((n) => /\p{Extended_Pictographic}/u.test(src(n))))
      problems.push(
        'Violates design contract. Remove emoji from title, art AND IDs. Draw six different garden designs using inline SVG paths with chalk strokes and use text ids. Carry this through the first interaction, not later.',
      )
    if (problems.length)
      throw Error(
        problems.join('\n') +
          ' Make tests deterministic. Do not rely on random matches or real time if you can pass the deck and delay as inputs. Use only a few compact tests of the real API. Show PASS and count.',
      )
    fs.mkdirSync(art, { recursive: true })
    try {
      browser = await require('playwright-core').chromium.launch({
        executablePath: process.env.SFLO_CHROMIUM || undefined,
      })
    } catch (e) {
      console.error(e.message)
      process.exitCode = 2
      return
    }
    if (!fs.existsSync('tests/index.html'))
      throw Error('Missing tests/index.html. Load and exercise real application logic.')
    const t = await page(browser, 1024, 720, '/tests/index.html')
    await t.waitForTimeout(2400)
    const out = (await t.innerText('body')).trim()
    console.log('Suite:', out.slice(-320))
    const suitePassed =
      /\bpass(?:ed)?\b/i.test(out) && /\d*[1-9]\d*/.test(out) && !/\bFAIL(?:ED)?\b/i.test(out)
    if (!suitePassed) {
      console.error('Suite diagnostics:', diagnostics)
      if (stage === 'red') throw Error('New suite did not pass against previous product')
    }
    const scripts = await t.evaluate(() =>
      performance.getEntriesByType('resource').map((e) => new URL(e.name).pathname),
    )
    assert.ok(
      scripts.some((name) => js.includes(name.slice(1))) || scripts.includes('/index.html'),
      'Project tests must load real product code',
    )
    assertSuiteLoaded(
      fs.readdirSync('tests', { recursive: true }).map((f) => 'tests/' + f.replaceAll('\\', '/')),
      [...loadedScripts],
    )
    await t.close()
    for (const [w, h] of [[1024, 720], kind === 'garden' ? [390, 844] : [375, 812]]) {
      const p = await page(browser, w, h)
      const bounds = await p.evaluate(() => [
        document.documentElement.scrollWidth,
        document.documentElement.scrollHeight,
      ])
      console.log('layout', w, h, bounds)
      if (kind === 'garden') await garden(p, w)
      else if (kind === 'duration') await duration(p, w)
      else await library(p, w)
      if (final) {
        const offenders = await p.evaluate(() =>
          [...document.querySelectorAll('h1,button,input,[data-card],#turns')]
            .filter((e) => {
              let b = e.getBoundingClientRect()
              return (
                b.width &&
                b.height &&
                (b.left < -1 || b.right > innerWidth + 1 || b.top < -1 || b.bottom > innerHeight + 1)
              )
            })
            .map((e) => e.id || e.tagName),
        )
        if (kind === 'garden')
          assert.ok(!offenders.length, 'Clipped or offscreen at ' + w + 'px: ' + offenders.join(', '))
      }
      if (final) {
        assert.ok(bounds[0] <= w, 'horizontal overflow')
        if (kind === 'garden') assert.ok(bounds[1] <= h, 'board and controls should fit on screen')
      }
      await p.close()
    }
    assert.ok(
      suitePassed,
      'tests/index.html must execute and show PASS with a count. Check failed expectations against the original request and the observed product behavior.',
    )
    assert.deepEqual(error, [])
    reviewVisual()
  } catch (e) {
    console.error(e.message, error.slice(0, 4))
    if (stage === 'before')
      try {
        reviewVisual()
      } catch (finding) {
        console.error(finding.message)
      }
    process.exitCode = 1
  } finally {
    if (browser) await browser.close()
  }
}
