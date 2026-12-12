// Seam 1, for the Kit's motion pieces: the pieces that move, as the browser
// shows them under the three themes the sample must work in (see THEMES in
// support.mjs), clicked forward and back, with reduced motion requested, and
// in print.
//
// A motion piece is a Kit piece whose header has a `Motion:` line. The checks
// that follow the three rules of motion (forward and back, a still frame that
// reads alone, reduced motion respected) take every slide of the sample that
// uses one, so a motion piece added to `kit/` is covered with no change here.
// They are proven on `motion-defects/`, whose slides each break one rule and
// declare it. The tests after them are each piece's own behaviour, written
// against what the slide shows.

import assert from 'node:assert/strict'
import { cp, readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { after, before, test } from 'node:test'

import { THEMES, assemble, install, listKit, loadSlides, measure, openSlides, removeDir, repoRoot, sampleDir, skillDir, templateDir, useTheme } from './support.mjs'

const MOTION_DEFECTS = join(repoRoot, 'tests/slidev-deck/motion-defects')

let pieces
let motion
let defects
let defectsView
const dirs = {}
const browsers = {}

before(async () => {
  pieces = await listKit()
  motion = pieces.filter((piece) => piece.motion)
  await Promise.all([
    ...THEMES.map(async (theme) => {
      const dir = dirs[theme] = await assemble(templateDir, sampleDir)
      await install(dir)
      await useTheme(dir, theme)
    }),
    (async () => {
      // The pieces that break the rules join the template's own components.
      defects = await assemble(templateDir)
      await cp(join(MOTION_DEFECTS, 'slides.md'), join(defects, 'slides.md'))
      for (const file of await readdir(join(MOTION_DEFECTS, 'components'))) {
        await cp(join(MOTION_DEFECTS, 'components', file), join(defects, 'components', file))
      }
      await install(defects)
    })(),
  ])
  for (const theme of THEMES) browsers[theme] = await openSlides(dirs[theme])
  defectsView = await openSlides(defects)
})

after(async () => {
  await Promise.all([...Object.values(browsers), defectsView].filter(Boolean).map((browser) => browser.close()))
  await Promise.all([defects, ...Object.values(dirs)].filter(Boolean).map(removeDir))
})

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
    if (s.visibility === 'hidden' || opacity(el) < 0.05) return `${el.tagName} unseen`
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

// Opens slide `n` as `slidev export --per-slide` does, in print mode, and
// takes what it shows as soon as the export would print it: once the network
// is idle and the slide has loaded, without waiting for anything to move.
// Returns every difference from the slide's final state, `expected`, and
// anything still moving then.
async function inPrint(view, n, expected) {
  const problems = []
  await view.page.goto(`${view.url}/${n}?print=true`, { waitUntil: 'networkidle' })
  await view.page.locator('.slidev-page-active .slidev-slide-loading').waitFor({ state: 'detached' })
  await view.page.locator('.slidev-page-active .slidev-layout').waitFor()
  const printed = await view.slide().evaluate(look)
  const moving = await view.page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running')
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
      print: await inPrint(defectsView, n, expected.at(-1)),
    }
    for (const [check, problems] of Object.entries(found)) {
      if (check === slide.frontmatter.motionDefect) assert.ok(problems.length > 0, `slide ${n}: ${check} flags nothing`)
      else assert.deepEqual(problems, [], `slide ${n}: ${check} flags what it should not`)
    }
  }
})

// --- The three rules, on every motion piece of the sample -----------------------
//
// Each check runs under the three themes at once, each in its own browser
// against its own dev server: the first test of a group starts the three runs,
// and the test for each theme waits for its own.

function underEveryTheme(check) {
  const runs = {}
  return (theme) => {
    for (const each of THEMES) runs[each] ??= check(each).then((value) => ({ value }), (error) => ({ error }))
    return runs[theme].then(({ value, error }) => {
      if (error) throw error
      return value
    })
  }
}

// Every difference found by `forwardAndBack`, slide by slide.
const forwardAndBackRuns = underEveryTheme(async (theme) => {
  const found = []
  for (const slide of await motionSlides(dirs[theme])) {
    found.push({ slide: `slide ${slide.number} (${slide.uses.map((piece) => piece.name).join(', ')})`, problems: await forwardAndBack(browsers[theme], slide.number) })
  }
  return found
})

for (const theme of THEMES) {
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
const reducedMotionRuns = underEveryTheme(async (theme) => {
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

for (const theme of THEMES) {
  test(`under ${theme}, with reduced motion requested, the sample measures clean and its clicks move nothing`, async () => {
    const { driver, measured: { code, report }, found } = await reducedMotionRuns(theme)
    assert.equal(report.reducedMotion, true, `${driver} asked the page for reduced motion`)
    assert.deepEqual(report.findings, [], 'the sample measures clean with reduced motion requested')
    assert.equal(code, 0)
    for (const { slide, problems } of found) assert.deepEqual(problems, [], slide)
  })
}

const printRuns = underEveryTheme(async (theme) => {
  const view = browsers[theme]
  const found = []
  for (const slide of await motionSlides(dirs[theme])) {
    const expected = (await settledStates(view, slide.number)).at(-1)
    found.push({ slide: `slide ${slide.number}`, problems: await inPrint(view, slide.number, expected) })
  }
  return found
})

for (const theme of THEMES) {
  test(`under ${theme}, in print every motion piece shows its final state at once, with nothing moving`, async () => {
    for (const { slide, problems } of await printRuns(theme)) assert.deepEqual(problems, [], slide)
  })
}

// --- Each piece, as its slide shows it ----------------------------------------
//
// Each runs under the three themes at once, as the rules above do.

// The slides of the sample that use the piece, as Slidev reads them.
async function slidesWith(dir, name) {
  const found = (await motionSlides(dir)).filter((slide) => slide.uses.some((piece) => piece.name === name))
  assert.ok(found.length > 0, `the sample uses ${name}`)
  return found
}

// Clicks forward on slide `n` from `click - 1` to `click`, calling `sample`
// in the page on every frame of the move, and returns what it gave, in order.
// The dev server may reload the page while it prepares a dependency met for
// the first time, which loses the samples; the click is then taken again.
async function sampleClick(view, n, click, sample, arg) {
  for (let attempt = 0; ; attempt++) {
    await view.show(n, click - 1)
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
    await view.page.keyboard.press('ArrowRight')
    await view.settled(n, click)
    await new Promise((done) => setTimeout(done, 2600))
    const samples = await view.page.evaluate(() => window.samples).catch(() => undefined)
    if (samples?.length || attempt === 2) return samples ?? []
  }
}

const numberRollRuns = underEveryTheme(async (theme) => {
  const view = browsers[theme]
  for (const slide of await slidesWith(dirs[theme], 'NumberRoll')) {
    const rolls = [...slide.source.raw.matchAll(/<NumberRoll[^>]*:values="\[([^\]]+)\]"/g)].map(([, list]) => list.split(',').map(Number))
    assert.ok(rolls.length > 0, `slide ${slide.number} gives NumberRoll its values`)
    const format = (values, value) => {
      const places = Math.max(...values.map((v) => (String(v).split('.')[1] ?? '').length))
      return value.toLocaleString('en', { minimumFractionDigits: places, maximumFractionDigits: places })
    }
    const shown = () => view.slide().locator('.number-roll__value').allInnerTexts()
    for (let click = 0; click < rolls[0].length; click++) {
      await view.show(slide.number, click)
      assert.deepEqual(await shown(), rolls.map((values) => format(values, values[click])), `slide ${slide.number}, click ${click}: each number reads as its value`)
    }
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

for (const theme of THEMES) {
  test(`under ${theme}, NumberRoll shows each value as text at its click, counting through the values between`, () => numberRollRuns(theme))
}

const drawRuns = underEveryTheme(async (theme) => {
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

for (const theme of THEMES) {
  test(`under ${theme}, Draw shows the strokes of each click from that click on, drawn one after another in the order they are written`, () => drawRuns(theme))
}

const travelRuns = underEveryTheme(async (theme) => {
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

for (const theme of THEMES) {
  test(`under ${theme}, Travel stands its marker at the end of one more stretch of the path at each click, moving along the path`, () => travelRuns(theme))
}

const zoomRuns = underEveryTheme(async (theme) => {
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

for (const theme of THEMES) {
  test(`under ${theme}, Zoom fills its view with the region of each click and hides every text it would cut`, () => zoomRuns(theme))
}

const backdropRuns = underEveryTheme(async (theme) => {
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

    await view.page.goto(`${view.url}/${n}?print=true`, { waitUntil: 'networkidle' })
    const printed = await lines()
    assert.ok(printed.count > 0 && printed.states.length === 0 && !printed.moved, `slide ${n}: in print the lines are still`)
  }
})

for (const theme of THEMES) {
  test(`under ${theme}, Backdrop sits only on a cover or a section opener, drifts while its slide is shown, and is still everywhere else`, () => backdropRuns(theme))
}
