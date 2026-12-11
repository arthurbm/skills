// Seam 1, for the Kit pieces whose content follows the clicks (Predict,
// CodeWalk, Swap), as the browser shows them under the three themes the
// sample must work in (see THEMES in support.mjs). Each state is read at every
// click three ways, going forward, coming back and opened there, and the three
// readings must agree: a presenter going back during questions sees what the
// audience saw the first time.

import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'

import { THEMES, assemble, install, listKit, loadSlides, openSlides, removeDir, sampleDir, templateDir, useTheme } from './support.mjs'

let pieces
const dirs = {}
const browsers = {}

before(async () => {
  pieces = await listKit()
  await Promise.all(THEMES.map(async (theme) => {
    const dir = dirs[theme] = await assemble(templateDir, sampleDir)
    await install(dir)
    await useTheme(dir, theme)
  }))
  for (const theme of THEMES) browsers[theme] = await openSlides(dirs[theme])
})

after(async () => {
  await Promise.all(Object.values(browsers).map((browser) => browser.close()))
  await Promise.all(Object.values(dirs).map(removeDir))
})

// The slides of the Presentation in `dir` that use the piece, as Slidev reads them.
async function slidesWith(dir, name) {
  const piece = pieces.find((piece) => piece.name === name)
  assert.ok(piece, `the Kit has ${name}`)
  const { slides } = await loadSlides(dir)
  const found = slides.filter((slide) => piece.usedIn(slide.source?.raw ?? ''))
  assert.ok(found.length > 0, `the sample uses ${name}`)
  return found
}

// The strings of an array prop written in the slide, `:name="['…', '…']"`,
// each in single quotes as the Kit reference shows.
function arrayProp(raw, name) {
  const list = new RegExp(`:${name}="\\[([\\s\\S]*?)\\]"`).exec(raw)?.[1]
  return list ? [...list.matchAll(/'((?:[^'\\]|\\.)*)'/g)].map(([, item]) => item.replace(/\\(.)/g, '$1')) : null
}

// Reads the slide with `read` once slide `n` is settled at `click`. `read`
// gives null while the piece is not on the page: the dev server may reload
// the page while it prepares a dependency met for the first time, and the
// reading is then taken again once the slide is back.
async function readAt(view, n, click, read) {
  const deadline = Date.now() + 90_000
  for (;;) {
    await view.settled(n, click)
    const reading = await read().catch(() => null)
    if (reading) return reading
    if (Date.now() > deadline) throw new Error(`slide ${n}, click ${click}: the piece never appeared`)
    await new Promise((done) => setTimeout(done, 500))
  }
}

// Reads the slide with `read` at every click of slide `n`: going forward one
// click at a time, coming back, and opened at each click. Asserts the three
// readings agree and returns them, one per click.
async function atEveryClick(view, n, read) {
  await view.show(n, 0)
  const total = await view.page.evaluate(() => window.__slidev__.nav.clicksTotal)
  const forward = [await readAt(view, n, 0, read)]
  for (let click = 1; click <= total; click++) {
    await view.page.keyboard.press('ArrowRight')
    forward[click] = await readAt(view, n, click, read)
  }
  for (let click = total - 1; click >= 0; click--) {
    await view.page.keyboard.press('ArrowLeft')
    assert.deepEqual(await readAt(view, n, click, read), forward[click], `slide ${n}, click ${click}: the same coming back as going forward`)
  }
  for (let click = 0; click <= total; click++) {
    await view.show(n, click)
    assert.deepEqual(await readAt(view, n, click, read), forward[click], `slide ${n}, click ${click}: the same opened there as reached by clicking`)
  }
  return forward
}

for (const theme of THEMES) {
  test(`under ${theme}, Predict holds its answer back until the click, out of the title and of the slide as it arrives`, async () => {
    const view = browsers[theme]
    for (const slide of await slidesWith(dirs[theme], 'Predict')) {
      const n = slide.index + 1
      const question = /\squestion="([^"]+)"/.exec(slide.source.raw)?.[1]
      const answer = /\sanswer="([^"]+)"/.exec(slide.source.raw)?.[1]
      assert.ok(question && answer, `slide ${n} gives Predict a question and an answer`)
      const readings = await atEveryClick(view, n, () => view.slide().evaluate((page, { question, answer }) => {
        const predict = page.querySelector('[aria-label="Prediction"]')
        if (!predict) return null
        const answerEl = [...predict.querySelectorAll('*')].find((el) => el.textContent.trim() === answer)
        return {
          title: page.querySelector('h1')?.innerText ?? '',
          text: page.innerText,
          question: predict.innerText.includes(question),
          answerShown: Boolean(answerEl?.checkVisibility({ opacityProperty: true, visibilityProperty: true })),
        }
      }, { question, answer }))
      assert.ok(readings.length >= 2, `slide ${n}: the answer waits for a click`)
      assert.ok(!readings[0].title.includes(answer), `slide ${n}: the title does not give the answer away`)
      assert.ok(readings[0].question, `slide ${n}: the question is there when the slide arrives`)
      assert.ok(!readings[0].text.includes(answer), `slide ${n}: the answer is not in the slide's text as it arrives`)
      assert.ok(!readings[0].answerShown, `slide ${n}: the answer is not on screen as the slide arrives`)
      const last = readings.at(-1)
      assert.ok(last.answerShown && last.text.includes(answer), `slide ${n}: the answer is on screen after its click`)
      assert.ok(last.question, `slide ${n}: the question stays beside its answer`)
      assert.equal(await answerFlashes(view, n, answer), false, `slide ${n}: the answer is not on screen for a single frame while the slide opens`)
    }
  })
}

// Opens slide `n` at its first click in a fresh tab, the way a presenter
// jumping to it does, and watches every frame from the first one: whether the
// answer is on screen in any of them, even while it fades.
async function answerFlashes(view, n, answer) {
  const page = await view.page.context().browser().newPage({ viewport: { width: 980, height: 552 } })
  try {
    await page.addInitScript(({ n, answer }) => {
      localStorage.setItem('slidev-sync-directions', JSON.stringify({ viewerSend: false, viewerReceive: false, presenterSend: false, presenterReceive: false }))
      window.answerSeen = false
      const look = () => {
        for (const el of document.querySelectorAll(`.slidev-page-${n} [aria-label="Prediction"] *`)) {
          if (el.textContent.trim() === answer && el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) window.answerSeen = true
        }
        requestAnimationFrame(look)
      }
      requestAnimationFrame(look)
    }, { n, answer })
    await page.goto(`${view.url}/${n}?clicks=0`)
    await page.locator(`.slidev-page-${n} [aria-label="Prediction"]`).waitFor({ timeout: 60_000 })
    await page.waitForTimeout(1500)
    return await page.evaluate(() => window.answerSeen)
  } finally {
    await page.close()
  }
}

// The line numbers a highlight range names (`3-4`, `1,3-5`, `*`), out of `count` lines.
function rangeLines(range, count) {
  if (range === '*' || range === 'all') return Array.from({ length: count }, (_, i) => i + 1)
  return range.split(',').flatMap((part) => {
    const [from, to = from] = part.split('-').map(Number)
    return Array.from({ length: to - from + 1 }, (_, i) => from + i)
  })
}

for (const theme of THEMES) {
  test(`under ${theme}, CodeWalk explains the lines highlighted at every click, forward and back`, async () => {
    const view = browsers[theme]
    for (const slide of await slidesWith(dirs[theme], 'CodeWalk')) {
      const n = slide.index + 1
      const ranges = /^```\w*\s*\{([^}]+)\}/m.exec(slide.source.raw)?.[1].split('|').map((range) => range.trim())
      const steps = arrayProp(slide.source.raw, 'steps')
      assert.ok(ranges?.length >= 2, `slide ${n} walks through its code in highlighted ranges`)
      assert.equal(steps?.length, ranges.length, `slide ${n} gives one explanation per range`)
      const readings = await atEveryClick(view, n, () => view.slide().evaluate((page) => {
        const lines = [...page.querySelectorAll('.slidev-code .line')]
        const walk = page.querySelector('[aria-label="Explanation"]')
        if (!walk || !lines.length) return null
        return {
          count: lines.length,
          highlighted: lines.flatMap((line, i) => line.classList.contains('highlighted') || line.classList.contains('slidev-code-highlighted') ? [i + 1] : []),
          explanation: walk.innerText.replace(/\s+/g, ' ').trim(),
        }
      }))
      const seen = new Set()
      for (const [click, reading] of readings.entries()) {
        const step = ranges.findIndex((range) => rangeLines(range, reading.count).join() === reading.highlighted.join())
        assert.ok(step >= 0, `slide ${n}, click ${click}: lines ${reading.highlighted} are one of the ranges`)
        assert.equal(reading.explanation, steps[step], `slide ${n}, click ${click}: the explanation is the one for lines ${ranges[step]}`)
        seen.add(step)
      }
      assert.equal(seen.size, ranges.length, `slide ${n}: every range is reached by a click`)
    }
  })
}

for (const theme of THEMES) {
  test(`under ${theme}, Swap shows its items one per click in one place, at the same outer size at every click`, async () => {
    const view = browsers[theme]
    for (const slide of await slidesWith(dirs[theme], 'Swap')) {
      const n = slide.index + 1
      const items = arrayProp(slide.source.raw, 'items')
      assert.ok(items?.length >= 2, `slide ${n} gives Swap items to swap`)
      const readings = await atEveryClick(view, n, () => view.slide().evaluate((page) => {
        const swap = page.querySelector('[aria-label="Swap"]')
        if (!swap) return null
        const box = swap.getBoundingClientRect()
        const shown = [...swap.children]
          .filter((item) => item.checkVisibility({ opacityProperty: true, visibilityProperty: true }))
          .map((item) => item.innerText.replace(/\s+/g, ' ').trim())
        return { shown, box: [box.left, box.top, box.width, box.height].map((n) => Math.round(n * 2) / 2) }
      }))
      for (const [click, reading] of readings.entries()) {
        assert.equal(reading.shown.length, 1, `slide ${n}, click ${click}: one item is on screen, not ${reading.shown.length}`)
        assert.deepEqual(reading.box, readings[0].box, `slide ${n}, click ${click}: Swap keeps its place and its outer size`)
      }
      const order = readings.map((reading) => reading.shown[0]).filter((text, i, all) => text !== all[i - 1])
      assert.deepEqual(order, items, `slide ${n}: the items come one per click, in order`)
    }
  })
}
