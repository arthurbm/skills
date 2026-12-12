// Seam 1, for the Kit's motion pieces: the pieces that move, as the browser
// shows them under the three versions the sample must work in (see VARIANTS in
// support.mjs), clicked forward and back, with reduced motion requested, and
// in print.
//
// A motion piece is a Kit piece whose header has a `Motion:` line. The checks
// that follow the three rules of motion (forward and back, a still frame that
// reads alone, reduced motion respected) take every slide of the sample that
// uses one, so a motion piece added to `kit/` is covered with no change here.
// They are proven on `motion-defects/`, where each declared defect breaks
// one rule. The tests after them are each piece's own behaviour, written
// against what the slide shows.

import assert from 'node:assert/strict'
import { cp, readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { after, before, test } from 'node:test'

import { VARIANTS, assemble, copyKit, install, listKit, loadSlides, measure, openSlides, repoRoot, skillDir, templateDir } from './support.mjs'
import { slidesWith, underVariants } from './sample.mjs'

const MOTION_DEFECTS = join(repoRoot, 'tests/slidev-deck/motion-defects')

let pieces
let motion
let defects
let defectsView
const { dirs, browsers } = underVariants()

before(async () => {
  pieces = await listKit()
  motion = pieces.filter((piece) => piece.motion)
  // The pieces that break the rules join the template's own components.
  defects = await assemble(templateDir)
  await cp(join(MOTION_DEFECTS, 'slides.md'), join(defects, 'slides.md'))
  for (const file of await readdir(join(MOTION_DEFECTS, 'components'))) {
    await cp(join(MOTION_DEFECTS, 'components', file), join(defects, 'components', file))
  }
  await copyKit(defects)
  await install(defects)
  defectsView = await openSlides(defects)
})

after(() => defectsView?.close())

// The slides of the Presentation in `dir` that use a motion piece, as Slidev
// reads them, each with the pieces it uses.
async function motionSlides(dir) {
  const { slides } = await loadSlides(dir)
  return slides
    .map((slide) => ({ ...slide, number: slide.index + 1, uses: motion.filter((piece) => piece.usedIn(slide.source?.raw ?? '')) }))
    .filter((slide) => slide.uses.length)
}

// --- What a slide shows ------------------------------------------------------

// Everything a viewer sees of each element on the slide on screen, once
// nothing moves: its own text, opacity, transform, how much of its stroke is
// drawn, and its box in the slide's own pixels. Of an element nobody sees
// (hidden, or all but transparent) only that is kept; of an element that
// loops (a backdrop drifting), which has no state to reach, only that it loops.
function look(page) {
  const root = page.querySelector('.slidev-layout') ?? page
  const origin = page.getBoundingClientRect()
  const k = origin.width / page.offsetWidth
  const opacity = (el) => {
    let value = 1
    for (let a = el; a && a !== page; a = a.parentElement) value *= parseFloat(getComputedStyle(a).opacity)
    return value
  }
  return [...root.querySelectorAll('*')].map((el) => {
    const loops = el.getAnimations().some((a) => a.playState === 'running' && !Number.isFinite(a.effect?.getComputedTiming().endTime))
    if (loops) return `${el.tagName} loops`
    const s = getComputedStyle(el)
    if (!el.getClientRects().length || s.visibility === 'hidden' || opacity(el) < 0.05) return `${el.tagName} unseen`
    const r = el.getBoundingClientRect()
    const text = [...el.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE).map((node) => node.textContent).join('').trim()
    const box = [r.left - origin.left, r.top - origin.top, r.width, r.height].map((n) => Math.round(n / k))
    return [el.tagName, text, s.opacity, s.transform, s.strokeDashoffset, ...box].join(' | ')
  })
}

// The first element that differs between two looks, or null.
function difference(expected, actual) {
  if (expected.length !== actual.length) return `${actual.length} elements instead of ${expected.length}`
  const i = expected.findIndex((line, j) => line !== actual[j] && !line.endsWith(' loops') && !actual[j].endsWith(' loops'))
  return i < 0 ? null : `element ${i + 1} is "${actual[i]}", not "${expected[i]}"`
}

// --- Rule 1: forward and back --------------------------------------------------

// Reaches every click of slide `n` forward from the slide before, back from
// the slide after, by clicking fast in both directions and by opening each
// click directly, and returns every way a state differs from the one reached
// forward. A click that changes nothing is reported too: a piece that does
// not answer its clicks passes the rest trivially.
async function forwardAndBack(view, n) {
  const problems = []
  const snap = () => view.slide().evaluate(look)
  const press = async (key, slide, click) => {
    await view.page.keyboard.press(key)
    await view.settled(slide, click)
  }
  await view.show(n, 999)
  const total = await view.page.evaluate(() => window.__slidev__.nav.total)
  const clicks = await view.page.evaluate(() => window.__slidev__.nav.clicksTotal)

  if (n > 1) {
    await view.show(n - 1, 999)
    await press('ArrowRight', n, 0)
  } else {
    await view.show(n, 0)
  }
  const forward = [await snap()]
  for (let click = 1; click <= clicks; click++) {
    await press('ArrowRight', n, click)
    forward[click] = await snap()
    if (!difference(forward[click - 1], forward[click])) problems.push(`click ${click} changes nothing`)
  }

  const compare = async (how, click) => {
    const found = difference(forward[click], await snap())
    if (found) problems.push(`click ${click}, ${how}: ${found}`)
  }
  if (n < total) {
    await press('ArrowRight', n + 1, 0)
    await press('ArrowLeft', n, clicks)
    await compare('coming back from the next slide', clicks)
  }
  for (let click = clicks - 1; click >= 0; click--) {
    await press('ArrowLeft', n, click)
    await compare('coming back', click)
  }
  if (clicks > 1) {
    for (let i = 0; i < clicks; i++) await view.page.keyboard.press('ArrowRight')
    await view.settled(n, clicks)
    await compare('clicking forward fast', clicks)
    for (let i = 0; i < clicks; i++) await view.page.keyboard.press('ArrowLeft')
    await view.settled(n, 0)
    await compare('clicking back fast', 0)
  }
  for (let click = 0; click <= clicks; click++) {
    await view.show(n, click)
    await compare('opened there', click)
  }
  return problems
}

// --- Rule 3: reduced motion respected -----------------------------------------

// Records every animation that runs on the page from now for `ms`: what it
// animates, and for how long.
function recordMotion(ms) {
  window.motionSeen = []
  const seen = new Set()
  const start = performance.now()
  const poll = () => {
    for (const animation of document.getAnimations()) {
      if (seen.has(animation) || animation.playState !== 'running') continue
      seen.add(animation)
      const properties = animation.transitionProperty
        ? [animation.transitionProperty]
        : [...new Set(animation.effect.getKeyframes().flatMap(Object.keys))].filter((key) => !['offset', 'computedOffset', 'easing', 'composite'].includes(key))
      const target = animation.effect?.target
      window.motionSeen.push({
        properties,
        loops: !Number.isFinite(animation.effect.getComputedTiming().endTime),
        target: `${target?.tagName?.toLowerCase()}.${target?.getAttribute?.('class') ?? ''}`,
      })
    }
    if (performance.now() - start < ms) requestAnimationFrame(poll)
  }
  poll()
}

// What moves: a change of place, size, shape or drawn length. A change of
// opacity or colour is not movement; an animation with no keyframes is the
// clock of something computed, such as a number counting, and counts as
// movement.
const MOVES = /^(transform|translate|rotate|scale|offset.*|left|right|top|bottom|width|height|margin.*|inset.*|stroke-dash.*|clip-path|d|x|y|cx|cy|r|all)$/

function movement(seen) {
  return seen.filter((animation) => animation.loops || animation.properties.length === 0 || animation.properties.some((property) => MOVES.test(property)))
    .map((animation) => `${animation.target} ${animation.loops ? 'loops' : animation.properties.length ? `moves ${animation.properties.join(', ')}` : 'runs a clock'}`)
}

// Clicks through slide `n` with reduced motion requested and returns every
// movement seen, and every click whose settled state differs from `expected`,
// the states the slide reaches when motion is not reduced.
async function underReducedMotion(view, n, expected) {
  const problems = []
  const clicks = expected.length - 1
  for (let click = 0; click <= clicks; click++) {
    // Each click is reached from the one before; click 0 from the slide
    // before, or, on the first slide, back from the second.
    const [from, key] = click > 0 ? [[n, click - 1], 'ArrowRight'] : n > 1 ? [[n - 1, 999], 'ArrowRight'] : [[n + 1, 0], 'ArrowLeft']
    await view.show(...from)
    await view.page.evaluate(recordMotion, 1500)
    await view.page.keyboard.press(key)
    await view.settled(n, click)
    // Anything that starts once the click has landed is seen too.
    await new Promise((done) => setTimeout(done, 400))
    for (const moved of movement(await view.page.evaluate(() => window.motionSeen))) problems.push(`click ${click}: ${moved}`)
    const found = difference(expected[click], await view.slide().evaluate(look))
    if (found) problems.push(`click ${click}: ${found}`)
  }
  return problems
}

// The states slide `n` settles in at each click, opened there.
async function settledStates(view, n) {
  await view.show(n, 999)
  const clicks = await view.page.evaluate(() => window.__slidev__.nav.clicksTotal)
  const states = []
  for (let click = 0; click <= clicks; click++) {
    await view.show(n, click)
    states.push(await view.slide().evaluate(look))
  }
  return states
}

async function withReducedMotion(view, run) {
  await view.page.emulateMedia({ reducedMotion: 'reduce' })
  try {
    return await run()
  } finally {
    await view.page.emulateMedia({ reducedMotion: 'no-preference' })
  }
}

// --- Rule 2: a still frame that reads alone, in print ---------------------------

// Match the template's export, with every slide laid out in the same document.
async function openPrint(view) {
  await view.page.goto(`${view.url}/print?print=true`, { waitUntil: 'networkidle', timeout: 90_000 })
  await view.page.locator('.print-slide-container .slidev-layout').first().waitFor()
  await view.page.locator('.slidev-slide-loading').first().waitFor({ state: 'detached' })
  await view.page.evaluate(() => document.fonts.ready)
}

async function inPrint(view, n, expected) {
  const problems = []
  const page = view.page.locator(`.print-slide-container .slidev-page-${n}`)
  const printed = await page.evaluate(look)
  const moving = await page.evaluate((el) => el.getAnimations({ subtree: true }).filter((a) => a.playState === 'running')
    .map((a) => `${a.effect?.target?.tagName?.toLowerCase()}.${a.effect?.target?.getAttribute?.('class') ?? ''}`))
  for (const target of moving) problems.push(`${target} is still moving when the page is printed`)
  const found = difference(expected, printed.map((line, i) => (expected[i]?.endsWith(' loops') ? expected[i] : line)))
  if (found) problems.push(`printed: ${found}`)
  return problems
}

// --- The pieces and the reference -----------------------------------------------

test('every motion piece says what its motion shows, and the Kit reference lists it under Motion pieces', async () => {
  assert.ok(motion.length > 0, 'the Kit has motion pieces')
  const reference = await readFile(join(skillDir, 'KIT.md'), 'utf8')
  const section = /^## Motion pieces$([\s\S]*?)^## /m.exec(reference)?.[1] ?? ''
  const headings = [...section.matchAll(/^###\s+(.+)$/gm)].map(([, heading]) => heading)
  for (const piece of pieces) {
    const listed = headings.some((heading) => heading.includes(`\`${piece.name}\``))
    assert.equal(listed, Boolean(piece.motion), `${piece.name} ${piece.motion ? 'moves but is not' : 'does not move but is'} under Motion pieces in KIT.md`)
  }
})

test('no motion piece imports a package', () => {
  for (const piece of motion) {
    const imported = [...piece.source.matchAll(/^import\s[^'"]*['"]([^'"./][^'"]*)['"]/gm)].map(([, specifier]) => specifier)
    assert.deepEqual(imported.filter((specifier) => specifier !== 'vue' && specifier !== '@slidev/client'), [], `${piece.path} imports a package`)
    assert.deepEqual(piece.needs, [], `${piece.path} needs a package`)
  }
})

// --- The checks, proven on pieces that break the rules ------------------------

test('a swallowed back key cannot pass as a successful transition', async () => {
  const view = defectsView
  await view.show(2, 1)
  await view.page.evaluate(() => window.addEventListener('keydown', (event) => event.stopImmediatePropagation(), { capture: true, once: true }))
  await view.page.keyboard.press('ArrowLeft')
  await assert.rejects(view.settled(2, 0, 500), /did not open/)
})

test('the motion checks flag each piece that breaks a rule, and only the rule it breaks', async () => {
  const { slides } = await loadSlides(defects)
  const declared = slides.filter((slide) => slide.frontmatter.motionDefect)
  assert.ok(declared.length >= 3, 'each rule has a piece that breaks it')
  for (const slide of declared) {
    const n = slide.index + 1
    const expected = await settledStates(defectsView, n)
    const found = {
      'forward-back': await forwardAndBack(defectsView, n),
      'reduced-motion': await withReducedMotion(defectsView, () => underReducedMotion(defectsView, n, expected)),
      print: await openPrint(defectsView).then(() => inPrint(defectsView, n, expected.at(-1))),
    }
    for (const [check, problems] of Object.entries(found)) {
      if (check === slide.frontmatter.motionDefect) assert.ok(problems.length > 0, `slide ${n}: ${check} flags nothing`)
      else assert.deepEqual(problems, [], `slide ${n}: ${check} flags what it should not`)
    }
  }
})

// --- The three rules, on every motion piece of the sample -----------------------
//
// Each check runs under the three versions at once, each in its own browser
// against its own dev server: the first test of a group starts the three runs,
// and the test for each theme waits for its own.

function underEveryVariant(check) {
  const runs = {}
  return (theme) => {
    for (const each of VARIANTS) runs[each] ??= check(each).then((value) => ({ value }), (error) => ({ error }))
    return runs[theme].then(({ value, error }) => {
      if (error) throw error
      return value
    })
  }
}

// Every difference found by `forwardAndBack`, slide by slide.
const forwardAndBackRuns = underEveryVariant(async (theme) => {
  const found = []
  for (const slide of await motionSlides(dirs[theme])) {
    found.push({ slide: `slide ${slide.number} (${slide.uses.map((piece) => piece.name).join(', ')})`, problems: await forwardAndBack(browsers[theme], slide.number) })
  }
  return found
})

for (const theme of VARIANTS) {
  test(`under ${theme}, every motion piece reaches the same state at each click, forward, back, clicked fast or opened there`, async () => {
    const used = await motionSlides(dirs[theme])
    for (const piece of motion) assert.ok(used.some((slide) => slide.uses.includes(piece)), `the sample uses ${piece.name}`)
    for (const { slide, problems } of await forwardAndBackRuns(theme)) assert.deepEqual(problems, [], slide)
  })
}

// The measurement with reduced motion requested, then every movement seen
// while clicking through with reduced motion requested. Under a Preset the
// template's own rule makes every reveal fade in place, so every slide with a
// click is clicked through; under another theme only the motion pieces carry
// the rule, so only their slides are.
const reducedMotionRuns = underEveryVariant(async (theme) => {
  const view = browsers[theme]
  // Each browser the measurement drives asks for reduced motion its own way;
  // the dark stage Preset is measured with Playwright, the others with
  // agent-browser.
  const driver = theme === 'dark-stage' ? 'playwright' : 'agent-browser'
  const measured = await measure(dirs[theme], ['--url', view.url, '--reduced-motion', '--driver', driver])
  const { slides } = await loadSlides(dirs[theme])
  const used = (await motionSlides(dirs[theme])).map((slide) => slide.number)
  const found = []
  for (const n of theme === 'apple-basic' ? used : slides.map((slide) => slide.index + 1)) {
    const expected = await settledStates(view, n)
    if (expected.length === 1 && !used.includes(n)) continue
    found.push({ slide: `slide ${n}`, problems: await withReducedMotion(view, () => underReducedMotion(view, n, expected)) })
  }
  return { driver, measured, found }
})

for (const theme of VARIANTS) {
  test(`under ${theme}, with reduced motion requested, the sample measures clean and its clicks move nothing`, async () => {
    const { driver, measured: { code, report }, found } = await reducedMotionRuns(theme)
    assert.equal(report.reducedMotion, true, `${driver} asked the page for reduced motion`)
    assert.deepEqual(report.findings, [], 'the sample measures clean with reduced motion requested')
    assert.equal(code, 0)
    for (const { slide, problems } of found) assert.deepEqual(problems, [], slide)
  })
}

const printRuns = underEveryVariant(async (theme) => {
  const view = browsers[theme]
  const expected = new Map()
  for (const slide of await motionSlides(dirs[theme])) {
    await view.show(slide.number, 999)
    expected.set(slide.number, await view.slide().evaluate(look))
  }
  const { slides } = await loadSlides(dirs[theme])
  const content = new Map()
  for (const { index, source } of slides) {
    if (!/<(Predict|Swap|CodeWalk)\b/.test(source.raw)) continue
    await view.show(index + 1, 999)
    content.set(index + 1, await view.slide().locator('.predict, .swap, .code-walk__notes').allInnerTexts())
  }
  await openPrint(view)
  const found = []
  for (const [n, state] of expected) {
    found.push({ slide: `slide ${n}`, problems: await inPrint(view, n, state) })
  }
  for (const [n, text] of content) {
    assert.ok(text.length, `slide ${n} has a Predict, Swap or CodeWalk whose printed text is compared`)
    const page = view.page.locator(`.print-slide-container .slidev-page-${n}`)
    assert.deepEqual(await page.locator('.predict, .swap, .code-walk__notes').allInnerTexts(), text, `printed slide ${n}`)
  }
  return found
})

for (const theme of VARIANTS) {
  test(`under ${theme}, in print every motion piece shows its final state at once, with nothing moving`, async () => {
    for (const { slide, problems } of await printRuns(theme)) assert.deepEqual(problems, [], slide)
  })
}

// --- Each piece, as its slide shows it ----------------------------------------
//
// Each runs under the three versions at once, as the rules above do.

// Clicks forward on slide `n` from `click - 1` to `click`, calling `sample`
// in the page on every frame of the move, and returns what it gave, in order.
// The dev server may reload the page while it prepares a dependency met for
// the first time, which loses the samples; the click is then taken again.
async function sampleClick(view, n, click, sample, arg) {
  return sampleKey(view, n, click - 1, 'ArrowRight', click, sample, arg)
}

// The same, for any key: opens slide `n` at click `from`, presses `key`, and
// samples every frame until the slide settles at click `to`.
async function sampleKey(view, n, from, key, to, sample, arg) {
  for (let attempt = 0; ; attempt++) {
    await view.show(n, from)
    await view.slide().evaluate((page, [source, arg]) => {
      const sample = new Function(`return (${source})`)()
      window.samples = []
      const start = performance.now()
      const poll = () => {
        window.samples.push(sample(page, arg))
        if (performance.now() - start < 2500) requestAnimationFrame(poll)
      }
      poll()
    }, [sample.toString(), arg])
    await view.page.keyboard.press(key)
    await view.settled(n, to)
    await new Promise((done) => setTimeout(done, 2600))
    const samples = await view.page.evaluate(() => window.samples).catch(() => undefined)
    if (samples?.length || attempt === 2) return samples ?? []
  }
}

const numberRollRuns = underEveryVariant(async (theme) => {
  const view = browsers[theme]
  for (const slide of await slidesWith(dirs[theme], 'NumberRoll')) {
    const rolls = [...slide.source.raw.matchAll(/<NumberRoll[^>]*:values="\[([^\]]+)\]"/g)].map(([, list]) => list.split(',').map(Number))
    assert.ok(rolls.length > 0, `slide ${slide.number} gives NumberRoll its values`)
    const shown = () => view.slide().locator('.number-roll__value').allInnerTexts()
    const written = []
    for (let click = 0; click < rolls[0].length; click++) {
      await view.show(slide.number, click)
      written.push(await shown())
      assert.deepEqual(written[click].map((text) => Number(text.replace(/,/g, ''))), rolls.map((values) => values[click]), `slide ${slide.number}, click ${click}: each number reads as its value`)
    }
    // A roll keeps the decimal places of its most precise value at every
    // click, so 4 beside 0.75 reads 4.00 and the digits do not jump.
    rolls.forEach((values, i) => {
      const places = written.map((texts) => (texts[i].split('.')[1] ?? '').length)
      const needed = Math.max(...values.map((value) => (String(value).split('.')[1] ?? '').length))
      assert.deepEqual(places, values.map(() => needed), `slide ${slide.number}: number ${i + 1} shows ${needed} decimal places at every click, saw ${written.map((texts) => texts[i]).join(', ')}`)
    })
    for (let click = 1; click < rolls[0].length; click++) {
      const seen = await sampleClick(view, slide.number, click, (page) => [...page.querySelectorAll('.number-roll__value')].map((el) => el.textContent))
      rolls.forEach((values, i) => {
        const passed = [...new Set(seen.map((texts) => Number(texts[i].replace(/,/g, ''))))]
        const [from, to] = [values[click - 1], values[click]]
        assert.ok(passed.some((value) => value > Math.min(from, to) && value < Math.max(from, to)), `slide ${slide.number}, click ${click}: number ${i + 1} counts through the values between ${from} and ${to}, saw ${passed.join(', ')}`)
        assert.ok(passed.every((value, j) => j === 0 || Math.sign(value - passed[j - 1]) === Math.sign(to - from)), `slide ${slide.number}, click ${click}: number ${i + 1} only moves toward ${to}, saw ${passed.join(', ')}`)
      })
    }
  }
})

for (const theme of VARIANTS) {
  test(`under ${theme}, NumberRoll shows each value as text at its click, counting through the values between`, () => numberRollRuns(theme))
}

const drawRuns = underEveryVariant(async (theme) => {
  const view = browsers[theme]
  for (const slide of await slidesWith(dirs[theme], 'Draw')) {
    await view.show(slide.number, 999)
    const clicks = await view.page.evaluate(() => window.__slidev__.nav.clicksTotal)
    for (let click = 0; click <= clicks; click++) {
      await view.show(slide.number, click)
      const marked = await view.slide().locator('[data-draw]').evaluateAll((els) => els.map((el) => {
        const s = getComputedStyle(el)
        return { at: Number(el.dataset.draw), seen: s.opacity === '1' && s.visibility !== 'hidden', drawn: !s.strokeDasharray || s.strokeDasharray === 'none' || parseFloat(s.strokeDashoffset) === 0 }
      }))
      assert.ok(marked.length > 0, `slide ${slide.number} marks what to draw`)
      marked.forEach((el, i) => assert.equal(el.seen && el.drawn, el.at <= click, `slide ${slide.number}, click ${click}: element ${i + 1}, marked ${el.at}, is ${el.seen && el.drawn ? '' : 'not '}drawn`))
    }
    for (let click = 1; click <= clicks; click++) {
      // When each element of this click starts to show: its stroke growing,
      // or its opacity rising.
      const seen = await sampleClick(view, slide.number, click, (page, click) => [...page.querySelectorAll(`[data-draw="${click}"]`)].map((el) => {
        const s = getComputedStyle(el)
        const length = parseFloat(s.strokeDasharray)
        return parseFloat(s.opacity) > 0 && (!(length > 0) || parseFloat(s.strokeDashoffset) < length)
      }), click)
      const starts = seen[0].map((_, i) => seen.findIndex((frame) => frame[i]))
      assert.ok(starts.every((frame) => frame >= 0), `slide ${slide.number}, click ${click}: every element of the click shows`)
      assert.ok(starts.every((frame, i) => i === 0 || frame > starts[i - 1]), `slide ${slide.number}, click ${click}: each element starts after the one written before it (frames ${starts.join(', ')})`)
    }
  }
})

for (const theme of VARIANTS) {
  test(`under ${theme}, Draw shows the strokes of each click from that click on, drawn one after another in the order they are written`, () => drawRuns(theme))
}

const travelRuns = underEveryVariant(async (theme) => {
  const view = browsers[theme]
  for (const slide of await slidesWith(dirs[theme], 'Travel')) {
    // The end of each command of the path, read from the slide's source.
    const d = /data-travel-path[^>]*\sd="([^"]+)"/.exec(slide.source.raw)?.[1]
    assert.ok(d, `slide ${slide.number} marks the path`)
    const stops = d.match(/[a-df-z][^a-df-z]*/gi).map((command) => command.slice(1).trim().split(/[\s,]+/).slice(-2).map(Number))
    // Where the marker's centre is, in the figure's coordinates.
    const where = (page) => {
      const marker = page.querySelector('[data-travel-marker]')
      const svg = marker.ownerSVGElement
      const dot = marker.querySelector('circle') ?? marker
      const box = dot.getBoundingClientRect()
      const p = new DOMPoint((box.left + box.right) / 2, (box.top + box.bottom) / 2).matrixTransform(svg.getScreenCTM().inverse())
      return [p.x, p.y]
    }
    for (let click = 0; click < stops.length; click++) {
      await view.show(slide.number, click)
      const [x, y] = await view.slide().evaluate(where)
      assert.ok(Math.hypot(x - stops[click][0], y - stops[click][1]) < 1, `slide ${slide.number}, click ${click}: the marker stands at (${stops[click]}), not (${x.toFixed(1)}, ${y.toFixed(1)})`)
    }
    for (let click = 1; click < stops.length; click++) {
      const path = await sampleClick(view, slide.number, click, where)
      const [[x0, y0], [x1, y1]] = [stops[click - 1], stops[click]]
      // How far the marker strays from the straight line between the stops.
      const away = Math.max(...path.map(([x, y]) => Math.abs((x1 - x0) * (y0 - y) - (x0 - x) * (y1 - y0)) / Math.hypot(x1 - x0, y1 - y0)))
      assert.ok(away > 10, `slide ${slide.number}, click ${click}: the marker follows the path, not the straight line (it strays ${away.toFixed(1)})`)
    }
  }
})

for (const theme of VARIANTS) {
  test(`under ${theme}, Travel stands its marker at the end of one more stretch of the path at each click, moving along the path`, () => travelRuns(theme))
}

const zoomRuns = underEveryVariant(async (theme) => {
  const view = browsers[theme]
  for (const slide of await slidesWith(dirs[theme], 'Zoom')) {
    const regions = JSON.parse(/:regions="(\[[^"]+\])"/.exec(slide.source.raw)?.[1] ?? '[]')
    assert.ok(regions.length > 0, `slide ${slide.number} gives Zoom its regions`)
    for (let click = 0; click <= regions.length; click++) {
      await view.show(slide.number, click)
      const shown = await view.slide().evaluate((page, region) => {
        const svg = page.querySelector('svg.zoom')
        const layer = svg.firstElementChild
        const [W, H] = [svg.viewBox.baseVal.width, svg.viewBox.baseVal.height]
        const [x, y, w, h] = region ?? [0, 0, W, H]
        // The region's corners and the view's, in the slide's pixels.
        const m = layer.getScreenCTM()
        const corner = (px, py) => new DOMPoint(px, py).matrixTransform(m)
        const view = svg.getBoundingClientRect()
        const [a, b] = [corner(x, y), corner(x + w, y + h)]
        const texts = [...layer.querySelectorAll('text')].map((text) => {
          const r = text.getBoundingClientRect()
          return {
            text: text.textContent,
            whole: r.left >= view.left - 1 && r.right <= view.right + 1 && r.top >= view.top - 1 && r.bottom <= view.bottom + 1,
            seen: getComputedStyle(text).visibility !== 'hidden',
          }
        })
        return { region: [a.x, a.y, b.x, b.y], view: [view.left, view.top, view.right, view.bottom], texts }
      }, regions[click - 1] ?? null)
      const [rl, rt, rr, rb] = shown.region
      const [vl, vt, vr, vb] = shown.view
      const fills = Math.abs(rl - vl) < 1.5 && Math.abs(rr - vr) < 1.5 ? 'width' : Math.abs(rt - vt) < 1.5 && Math.abs(rb - vb) < 1.5 ? 'height' : null
      assert.ok(fills, `slide ${slide.number}, click ${click}: the region fills the view in width or height`)
      assert.ok(Math.abs((rl + rr) / 2 - (vl + vr) / 2) < 1.5 && Math.abs((rt + rb) / 2 - (vt + vb) / 2) < 1.5, `slide ${slide.number}, click ${click}: the region is centred in the view`)
      for (const text of shown.texts) assert.equal(text.seen, text.whole, `slide ${slide.number}, click ${click}: "${text.text}" is ${text.whole ? 'whole in view but hidden' : 'cut by the view but shown'}`)
      assert.ok(shown.texts.some((text) => text.seen), `slide ${slide.number}, click ${click}: some text is in view`)
    }
  }
})

for (const theme of VARIANTS) {
  test(`under ${theme}, Zoom fills its view with the region of each click and hides every text it would cut`, () => zoomRuns(theme))
}

// Where each link of a Connect on `page` is drawn, in the slide's own pixels:
// whether it shows, the two ends of its line, and the boxes of the two
// elements it names. `links` are the pairs of selectors read from the slide.
function connectLinks(page, links) {
  const origin = page.getBoundingClientRect()
  const k = origin.width / page.offsetWidth
  const toSlide = (x, y) => [(x - origin.left) / k, (y - origin.top) / k]
  const box = (selector) => {
    const r = page.querySelector(selector)?.getBoundingClientRect()
    return r && r.width > 0 ? [...toSlide(r.left, r.top), ...toSlide(r.right, r.bottom)] : null
  }
  const drawn = [...page.querySelectorAll('.connect__link')]
  return links.map(([from, to], i) => {
    const link = drawn[i]
    let opacity = 1
    for (let a = link; a && a !== page; a = a.parentElement) opacity *= parseFloat(getComputedStyle(a).opacity)
    const line = link?.querySelector('.connect__line')
    const length = line?.getTotalLength() ?? 0
    const ends = length > 0
      ? [0, length].map((at) => {
        const p = line.getPointAtLength(at).matrixTransform(line.getScreenCTM())
        return toSlide(p.x, p.y)
      })
      : null
    return { shown: Boolean(link) && getComputedStyle(link).visibility !== 'hidden' && opacity > 0.5, ends, from: box(from), to: box(to) }
  })
}

// How far a point is from a box, 0 inside it.
const away = ([x, y], [left, top, right, bottom]) => Math.hypot(Math.max(left - x, 0, x - right), Math.max(top - y, 0, y - bottom))

// How far a point is from the side of a box a line is asked to meet it at,
// or, with no side asked, from the box's edge: a point deep inside the box is
// as wrong as one outside it.
function offSide([x, y], box, side) {
  const [left, top, right, bottom] = box
  const beyond = (v, lo, hi) => Math.max(lo - v, 0, v - hi)
  if (side === 'left' || side === 'right') return Math.hypot(x - (side === 'left' ? left : right), beyond(y, top, bottom))
  if (side === 'top' || side === 'bottom') return Math.hypot(y - (side === 'top' ? top : bottom), beyond(x, left, right))
  return away([x, y], box) || Math.min(x - left, right - x, y - top, bottom - y)
}

// Every way the links drawn on one instance of a slide at click `click` fail:
// link k shows from click k on, and each end of its line meets the element it
// names (within 12 px of the side asked, or of its edge) and lies nearer to it
// than to the other one.
function linkProblems(where, drawn, click, links) {
  const problems = []
  drawn.forEach(({ shown, ends, from, to }, i) => {
    const at = `${where}, click ${click}, link ${i + 1}`
    if (shown !== i + 1 <= click) problems.push(`${at} ${shown ? 'shows' : 'does not show'}`)
    if (!shown) return
    if (!from || !to || !ends) return problems.push(`${at}: ${!ends ? 'no line is drawn' : 'an element it names is not on the slide'}`)
    const [start, end] = ends
    const [, , fromSide, toSide] = links[i]
    for (const [name, point, own, other, side] of [['start', start, from, to, fromSide], ['end', end, to, from, toSide]]) {
      const d = offSide(point, own, side)
      if (d > 12 || away(point, own) >= away(point, other)) problems.push(`${at}: its ${name} (${point.map(Math.round)}) is ${d.toFixed(1)} px from the ${side ?? 'edge'} of the element it names (${own.map(Math.round)})`)
    }
  })
  return problems
}

const connectRuns = underEveryVariant(async (theme) => {
  const view = browsers[theme]
  const problems = []
  for (const slide of await slidesWith(dirs[theme], 'Connect')) {
    const n = slide.number
    const links = JSON.parse(/:links="(\[[^"]+\])"/.exec(slide.source.raw)?.[1].replace(/'/g, '"') ?? '[]')
    assert.ok(links.length > 0, `slide ${n} gives Connect its links`)
    const clicks = links.length
    const onSlide = async (where, click) => problems.push(...linkProblems(where, await view.slide().evaluate(connectLinks, links), click, links))

    // The window's size and shape change the canvas's scale and where it
    // sits; the links must not depend on either.
    for (const [width, height] of [[980, 552], [1600, 900], [700, 700], [1280, 560]]) {
      await view.page.setViewportSize({ width, height })
      for (let click = 0; click <= clicks; click++) {
        await view.show(n, click)
        await onSlide(`at ${width}x${height}`, click)
      }
    }
    await view.page.setViewportSize({ width: 980, height: 552 })

    // In presenter mode the slide is drawn twice, each at its own scale:
    // the current click, and the next click in the preview beside it. The
    // presenter is kept from driving the slideshow opened after it.
    await view.page.setViewportSize({ width: 1280, height: 720 })
    await view.page.evaluate(() => localStorage.setItem('slidev-sync-directions', JSON.stringify({ viewerSend: false, viewerReceive: false, presenterSend: false, presenterReceive: false })))
    for (let click = 0; click <= clicks; click++) {
      await view.page.goto(`${view.url}/presenter/${n}?clicks=${click}`)
      await view.page.locator(`.slidev-page-${n} .connect__link`).first().waitFor({ state: 'attached', timeout: 60_000 })
      await view.page.waitForTimeout(1500)
      const instances = await view.page.locator(`.grid-section.main .slidev-page-${n}.slidev-page-active, .grid-section.next .slidev-page-${n}`)
        .evaluateAll((pages, [source, links]) => {
          const measure = new Function(`return (${source})`)()
          return pages.map((page) => ({ preview: Boolean(page.closest('.next')), drawn: measure(page, links) }))
        }, [connectLinks.toString(), links])
      assert.ok(instances.some((instance) => !instance.preview), `slide ${n}, click ${click}: the presenter shows the slide`)
      if (click < clicks) assert.ok(instances.some((instance) => instance.preview), `slide ${n}, click ${click}: the presenter previews the next click`)
      for (const { preview, drawn } of instances) {
        problems.push(...linkProblems(`in presenter mode${preview ? ', the next-click preview' : ''}`, drawn, preview ? click + 1 : click, links))
      }
    }
    await view.page.evaluate(() => localStorage.removeItem('slidev-sync-directions'))
    await view.page.setViewportSize({ width: 980, height: 552 })

    // The layout changes after the first link is drawn: the code moves down
    // and right. The link follows at once, and the next click draws the next
    // link on the new layout.
    await view.show(n, 1)
    // An unsized image changes position without touching either endpoint.
    await view.page.route('**/late.svg', async (route) => {
      await view.page.waitForTimeout(1100)
      await route.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="60"></svg>' })
    }, { times: 1 })
    const shift = await view.slide().evaluate(async (page) => {
      const code = page.querySelector('pre')
      const top = code.getBoundingClientRect().top
      const image = new Image()
      image.style.display = 'block'
      code.parentElement.before(image)
      image.src = '/late.svg'
      await image.decode()
      return code.getBoundingClientRect().top - top
    })
    assert.ok(shift >= 60)
    await view.page.waitForTimeout(300)
    await onSlide('after an image loaded', 1)
    const movedBy = await view.slide().evaluate((page, [, to]) => {
      const target = page.querySelector(to)
      const block = target.closest('pre')?.parentElement ?? target
      const before = target.getBoundingClientRect()
      block.style.setProperty('margin-top', '40px', 'important')
      block.style.setProperty('margin-left', '60px', 'important')
      const after = target.getBoundingClientRect()
      return Math.hypot(after.left - before.left, after.top - before.top) * page.offsetWidth / page.getBoundingClientRect().width
    }, links[0])
    assert.ok(movedBy > 30, `slide ${n}: the layout change moves the end of the first link (by ${movedBy.toFixed(1)} px)`)
    await view.page.waitForTimeout(600)
    await onSlide('after the layout changed', 1)
    if (clicks > 1) {
      await view.page.keyboard.press('ArrowRight')
      await view.settled(n, 2)
      await onSlide('after the layout changed', 2)
    }
    // The link approaches the code from its right side even when the
    // formula is far to the left. The bend must stay inside the slide.
    await view.slide().evaluate((page, [from, to]) => {
      for (const [el, x] of [[page.querySelector(from), 200], [page.querySelector(to), 880]]) {
        el.style.display = 'inline-block'
        el.style.transform = `translateX(${x + page.getBoundingClientRect().left - el.getBoundingClientRect().right}px)`
      }
    }, links[0])
    await view.page.waitForTimeout(500)
    assert.ok(await view.slide().evaluate((page) =>
      page.querySelector('.connect__line').getBoundingClientRect().right <= page.getBoundingClientRect().right))
  }
  return problems
})

for (const theme of VARIANTS) {
  test(`under ${theme}, Connect joins the two elements each link names at any window size, in presenter mode and after the layout changes`, async () => {
    assert.deepEqual(await connectRuns(theme), [])
  })
}

// The box of each element `Flip` moves, in the slide's own pixels, and
// whether it is fully seen.
function flipBoxes(page) {
  const origin = page.getBoundingClientRect()
  const k = origin.width / page.offsetWidth
  return [...page.querySelectorAll('[data-flip]')].map((el) => {
    const r = el.getBoundingClientRect()
    let opacity = 1
    for (let a = el; a && a !== page; a = a.parentElement) opacity *= parseFloat(getComputedStyle(a).opacity)
    return {
      seen: opacity > 0.95 && getComputedStyle(el).visibility !== 'hidden' && r.width > 0,
      box: [r.left - origin.left, r.top - origin.top, r.right - origin.left, r.bottom - origin.top].map((v) => v / k),
    }
  })
}

// The largest change of any side between two boxes.
const shift = (a, b) => Math.max(...a.map((v, i) => Math.abs(v - b[i])))

const flipRuns = underEveryVariant(async (theme) => {
  const view = browsers[theme]
  const problems = []
  for (const slide of await slidesWith(dirs[theme], 'Flip')) {
    const n = slide.number
    // At a window larger than the canvas the slide is scaled, and a move
    // worked out in the screen's pixels would overshoot.
    for (const [width, height] of [[980, 552], [1600, 900]]) {
      await view.page.setViewportSize({ width, height })
      await view.show(n, 999)
      const clicks = await view.page.evaluate(() => window.__slidev__.nav.clicksTotal)
      const rest = []
      for (let click = 0; click <= clicks; click++) {
        await view.show(n, click)
        rest.push(await view.slide().evaluate(flipBoxes))
      }
      assert.ok(rest[0].length > 0, `slide ${n} marks what Flip moves`)
      for (let click = 1; click <= clicks; click++) {
        const moved = rest[click].filter((el, i) => el.seen && rest[click - 1][i].seen && shift(el.box, rest[click - 1][i].box) > 2)
        if (!moved.length) problems.push(`slide ${n}, click ${click}: nothing Flip holds changes place or size`)
        for (const [from, key, to] of [[click - 1, 'ArrowRight', click], [click, 'ArrowLeft', click - 1]]) {
          const frames = await sampleKey(view, n, from, key, to, flipBoxes)
          rest[from].forEach((start, i) => {
            const end = rest[to][i]
            if (!start.seen || !end.seen) return
            const at = `slide ${n}, from click ${from} to ${to}, element ${i + 1}`
            const path = frames.map((frame) => frame[i])
            if (!path.length) return problems.push(`${at}: no frame was seen`)
            if (path.some((frame) => !frame.seen)) problems.push(`${at} disappears on the way`)
            if (shift(path[0].box, start.box) > 1) problems.push(`${at} does not start where it rests`)
            if (shift(path.at(-1).box, end.box) > 1) problems.push(`${at} ends ${shift(path.at(-1).box, end.box).toFixed(1)} px from where it rests`)
            const change = shift(start.box, end.box)
            if (change <= 2) return
            // A move eases in and out: it leaves its place and arrives at the
            // next one slowly, so the first and last steps are small, and no
            // frame takes a large share of the way.
            const steps = path.slice(1).map((frame, j) => shift(frame.box, path[j].box)).filter((step) => step > 0.05)
            const jump = Math.max(...steps)
            if (jump > change * 0.35 + 2) problems.push(`${at} jumps ${jump.toFixed(1)} px in one frame of a ${change.toFixed(1)} px move`)
            if (steps[0] > Math.max(3, change * 0.05)) problems.push(`${at} leaves its place with a jump of ${steps[0].toFixed(1)} px`)
            if (steps.at(-1) > 2) problems.push(`${at} arrives with a jump of ${steps.at(-1).toFixed(1)} px`)
            if (!path.some((frame) => shift(frame.box, start.box) > 1 && shift(frame.box, end.box) > 1)) problems.push(`${at} is never seen between its two places`)
          })
        }
      }
    }
    await view.page.setViewportSize({ width: 980, height: 552 })
  }
  return problems
})

for (const theme of VARIANTS) {
  test(`under ${theme}, Flip moves each element between its places at two clicks, forward and back, starting and ending where it rests`, async () => {
    assert.deepEqual(await flipRuns(theme), [])
  })
}

const backdropRuns = underEveryVariant(async (theme) => {
  const view = browsers[theme]
  for (const slide of await slidesWith(dirs[theme], 'Backdrop')) {
    assert.ok(['cover', 'section'].includes(slide.frontmatter.layout), `slide ${slide.number} is a cover or a section opener, not ${slide.frontmatter.layout ?? 'a content slide'}`)
    const n = slide.number
    // What the backdrop's lines of slide `n` are doing, wherever it is mounted.
    const lines = () => view.page.evaluate(async (n) => {
      const els = [...document.querySelectorAll(`.slidev-page-${n} .backdrop__line`)]
      const at = () => els.map((el) => new DOMMatrixReadOnly(getComputedStyle(el).transform).e)
      const before = at()
      await new Promise((done) => setTimeout(done, 600))
      return {
        count: els.length,
        states: [...new Set(els.flatMap((el) => el.getAnimations().map((a) => a.playState)))],
        moved: at().some((x, i) => Math.abs(x - before[i]) > 0.01),
        opacity: Math.max(...els.map((el) => parseFloat(getComputedStyle(el).opacity))),
      }
    }, n)

    await view.show(n)
    const shown = await lines()
    assert.ok(shown.count > 0, `slide ${n} draws its lines`)
    assert.deepEqual(shown.states, ['running'], `slide ${n}: the lines drift while the slide is shown`)
    assert.ok(shown.moved, `slide ${n}: the lines move while the slide is shown`)
    assert.ok(shown.opacity <= 0.3, `slide ${n}: the lines stay faint, at ${shown.opacity} opacity`)

    // Slidev keeps the neighbouring slides mounted, and the overview draws
    // every slide at once with none of them shown: the lines must not run
    // in either.
    const neighbour = n > 1 ? n - 1 : n + 1
    await view.show(neighbour)
    const beside = await lines()
    assert.ok(beside.count > 0, `slide ${n} is still mounted beside slide ${neighbour}`)
    assert.ok(!beside.states.includes('running') && !beside.moved, `slide ${n}: the lines stop while slide ${neighbour} is shown`)
    await withReducedMotion(view, async () => {
      await view.show(n)
      await view.page.addStyleTag({ content: '.slidev-layout { background: white !important; --backdrop-color: black; --slide-cover-detail-opacity: .3 }' })
      const backdrop = view.slide().locator('.backdrop')
      assert.equal(await backdrop.evaluate((el) => getComputedStyle(el).opacity), '1')
      const painted = await view.slide().screenshot()
      await backdrop.evaluate((el) => { el.style.visibility = 'hidden' })
      assert.ok(!painted.equals(await view.slide().screenshot()), 'the lines paint above an opaque layout background')
    })
    await view.page.goto(`${view.url}/overview`)
    await view.page.locator(`.slidev-page-${n} .backdrop__line`).first().waitFor({ state: 'attached', timeout: 60_000 })
    const overview = await lines()
    assert.ok(overview.count > 0, `slide ${n} is drawn in the overview`)
    assert.ok(!overview.states.includes('running') && !overview.moved, `slide ${n}: the lines stop in the overview, where no slide is shown`)

    const reduced = await withReducedMotion(view, async () => {
      await view.show(n)
      return lines()
    })
    assert.deepEqual(reduced.states, [], `slide ${n}: with reduced motion requested, the lines have no animation`)
    assert.ok(!reduced.moved, `slide ${n}: with reduced motion requested, the lines are still`)

    await openPrint(view)
    const printed = await lines()
    assert.ok(printed.count > 0 && printed.states.length === 0 && !printed.moved, `slide ${n}: in print the lines are still`)
  }
})

for (const theme of VARIANTS) {
  test(`under ${theme}, Backdrop sits only on a cover or a section opener, drifts while its slide is shown, and is still everywhere else`, () => backdropRuns(theme))
}

test('a later click keeps Flip in place and CodeWalk follows an absolute range, including in print', async () => {
  const view = defectsView
  const n = (await loadSlides(defects)).slides.find((slide) => slide.frontmatter.motionCase === 'placement').index + 1
  const check = async (slide, click) => {
    assert.equal(await slide.getByText('Second position').isVisible(), click >= 1)
    assert.equal(await slide.locator('.code-walk__notes').innerText(), click >= 2 ? 'Second line' : 'First line')
  }
  await view.show(n)
  await check(view.slide(), 0)
  let previous = 0
  for (const click of [1, 2, 3, 2, 1]) {
    await view.page.keyboard.press(click > previous ? 'ArrowRight' : 'ArrowLeft')
    await view.settled(n, click)
    previous = click
    await check(view.slide(), click)
  }
  await openPrint(view)
  await check(view.page.locator(`.print-slide-container .slidev-page-${n}`), 3)
})

test('motion durations accept seconds and zero, and small values retain their precision', async () => {
  const view = defectsView
  const n = (await loadSlides(defects)).slides.find((slide) => slide.frontmatter.motionCase === 'duration').index + 1
  await view.show(n)
  const value = view.slide().locator('.number-roll__value')
  assert.equal(await value.innerText(), '0.0000001')
  for (const [duration, key, click] of [['1.5s', 'ArrowRight', 1], ['0ms', 'ArrowLeft', 0]]) {
    await view.slide().evaluate((el, duration) => {
      for (const name of ['flip', 'travel', 'number-roll']) el.style.setProperty(`--${name}-duration`, duration)
    }, duration)
    await view.page.keyboard.press(key)
    await view.page.waitForFunction((click) => window.__slidev__.nav.clicks === click, click)
    const times = await view.slide().evaluate((el) => ['.flip', '.travel', '.number-roll'].map((selector) =>
      el.querySelector(selector).getAnimations({ subtree: true }).map((a) => a.effect.getTiming().duration)))
    assert.deepEqual(times, click ? [[1500], [1500], [1500]] : [[], [], []])
    await view.settled(n, click)
    assert.equal(await value.innerText(), click ? '0.0000002' : '0.0000001')
  }
})
