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

// Reads the slide with `read` at every click of slide `n`: going forward one
// click at a time, coming back, and opened at each click. Asserts the three
// readings agree and returns them, one per click.
async function atEveryClick(view, n, read) {
  await view.show(n, 0)
  const total = await view.page.evaluate(() => window.__slidev__.nav.clicksTotal)
  const forward = [await read()]
  for (let click = 1; click <= total; click++) {
    await view.page.keyboard.press('ArrowRight')
    await view.settled(n, click)
    forward[click] = await read()
  }
  for (let click = total - 1; click >= 0; click--) {
    await view.page.keyboard.press('ArrowLeft')
    await view.settled(n, click)
    assert.deepEqual(await read(), forward[click], `slide ${n}, click ${click}: the same coming back as going forward`)
  }
  for (let click = 0; click <= total; click++) {
    await view.show(n, click)
    assert.deepEqual(await read(), forward[click], `slide ${n}, click ${click}: the same opened there as reached by clicking`)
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
    }
  })
}
