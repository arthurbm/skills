// Seam 1, as the measurement script sees it: the script shipped in the
// template visits every slide at every click of a Presentation, in a real
// browser on a real Slidev dev server, and reports what it finds.

import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { after, before, test } from 'node:test'

import { assemble, defectsDir, install, listFiles, loadSlides, measure, removeDir, sampleDir, templateDir } from './support.mjs'
import { measureSample, sample } from './sample.mjs'

const presentations = {}

before(async () => {
  presentations.sample = await sample('bare')
  presentations.defects = await assemble(templateDir, defectsDir)
  // At 1225 px the agreed 20 and 16 px floors become 25 and 20 px.
  presentations.lowered = await assemble(templateDir)
  await writeFile(join(presentations.lowered, 'slides.md'), `---
theme: none
canvasWidth: 1225
footer: false
measure:
  floor: 20
  labelFloor: 16
  contrast: 3
---

<p style="font-size:25px;color:#888">At the adjusted floor and above the chosen contrast.</p>
<small style="font-size:20px">At the label floor</small>

---
footer: false
---

<p style="font-size:24px">Below the adjusted floor</p>
<small style="font-size:18px">Below the label floor</small>`)
  await Promise.all([presentations.defects, presentations.lowered].map(install))
})

after(() => Promise.all([presentations.defects, presentations.lowered].filter(Boolean).map(removeDir)))

// Each Presentation is measured once per driver; later tests reuse the run.
// The sample's Playwright run also asks for screenshots, into `shots/`.
const runs = new Map()
function measured(name, driver) {
  const key = `${name}:${driver}`
  if (name === 'sample') return measureSample('bare', driver)
  if (!runs.has(key)) runs.set(key, measure(presentations[name], ['--driver', driver]))
  return runs.get(key)
}

test('the sample measures clean at every slide and click with agent-browser', async () => {
  const { code, report } = await measured('sample', 'agent-browser')
  assert.deepEqual(report.findings, [])
  assert.equal(code, 0)
  assert.equal(report.driver, 'agent-browser')
  const slides = new Set(report.states.map((state) => state.slide))
  assert.equal(slides.size, report.slides, 'every slide is visited')
})

// Each slide of the defective content declares its defect in its frontmatter
// (`defect:` names the check, `defectClick:` the click it appears at, 0 when
// unset). The script must report exactly those, one finding each.
// What a naive measurement reports although the slide is fine. The sample
// holds each one, so measuring it clean proves none is reported.
test('the known false positives are in the sample and are not reported', async () => {
  const pages = await listFiles(join(sampleDir, 'pages'))
  const content = (await Promise.all(pages.map((page) => readFile(join(sampleDir, 'pages', page), 'utf8')))).join('\n')
  assert.match(content, /\$\$[^$]+\$\$/, 'rendered math, which keeps a hidden copy for screen readers')
  assert.match(content, /\.slidev-vclick-hidden\s*\{\s*transform:/, 'a step translated out of its clipping box while hidden')
  assert.match(content, /```\w+ \{\d[^}]*\|/, 'code whose lines are dimmed outside the highlighted range')

  const { report } = await measured('sample', 'agent-browser')
  assert.deepEqual(report.findings, [])
})

test('each deliberate defect is flagged once, and nothing else is', async () => {
  const dir = presentations.defects
  const { slides } = await loadSlides(dir)
  const expected = slides
    .filter((slide) => slide.frontmatter.defect)
    .map((slide) => ({ slide: slide.index + 1, click: slide.frontmatter.defectClick ?? 0, check: slide.frontmatter.defect }))
  assert.ok(expected.length >= 6, 'the defective content declares its defects')

  const { code, report } = await measured('defects', 'agent-browser')
  const offset = slides.find((slide) => slide.frontmatter.clicksStart === 2)
  assert.ok(offset, 'one slide starts at click 2')
  const visits = report.states.filter((state) => state.slide === offset.index + 1)
  assert.deepEqual(visits.map((state) => state.click), [2, 3, 4])
  const found = report.findings.map(({ slide, click, check }) => ({ slide, click, check }))
  assert.deepEqual(found, expected)
  assert.equal(code, 1)
})

test('the Playwright browser Slidev exports with gives the same findings as agent-browser', async () => {
  for (const name of ['sample', 'defects']) {
    const [primary, fallback] = await Promise.all([measured(name, 'agent-browser'), measured(name, 'playwright')])
    assert.equal(fallback.report.driver, 'playwright')
    assert.deepEqual(fallback.report.states, primary.report.states, `${name}: the same states are visited`)
    assert.deepEqual(fallback.report.findings, primary.report.findings, `${name}: the same findings`)
    assert.equal(fallback.code, primary.code)
  }
})

test('a Presentation sets its own floors and contrast threshold, and the floors scale with its canvas width', async () => {
  const { report } = await measured('lowered', 'agent-browser')
  assert.deepEqual(report.config, { floor: 20, labelFloor: 16, contrast: 3, footer: '.slide-footer' })
  assert.deepEqual(report.findings.map(({ slide, check, items }) => [slide, check, items.length]), [[2, 'font-floor', 2]])
})

test('screenshots are taken only when asked for: one of each slide at its final click', async () => {
  const measurementOnly = await measured('sample', 'agent-browser')
  assert.deepEqual(measurementOnly.report.screenshots, [])

  const withShots = await measured('sample', 'playwright')
  const shots = (await listFiles(join(presentations.sample, 'shots'))).filter((path) => path.endsWith('.png'))
  assert.equal(shots.length, withShots.report.slides)
  for (const shot of shots) {
    const png = await readFile(join(presentations.sample, 'shots', shot))
    assert.equal(png.toString('latin1', 1, 4), 'PNG', `${shot} is a PNG`)
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1960, 1104], `${shot} is the canvas at twice its size`)
  }

  const elsewhere = (await listFiles(presentations.sample)).filter((path) => path.endsWith('.png') && !/^(node_modules|shots)\//.test(path))
  assert.deepEqual(elsewhere, [], 'no screenshot lands anywhere else in the Presentation')
})

test('each slide has timed notes and a cue per click within its section budget', async () => {
  const dir = presentations.sample
  const { slides } = await loadSlides(dir)
  const { report } = await measured('sample', 'agent-browser')
  const context = await readFile(join(dir, 'PRESENTATION.md'), 'utf8')
  const budget = [...context.matchAll(/^### .*\(([\d.]+) min\)/gm)].map(([, minutes]) => Number(minutes) * 60)
  const times = new Map()
  const missing = []
  for (const { index, note, frontmatter } of slides) {
    const seconds = Number(/(\d+) seconds\./.exec(note)?.[1])
    assert.ok(seconds > 0, `slide ${index + 1} has a time`)
    const section = frontmatter.section ?? 'Opening'
    times.set(section, (times.get(section) ?? 0) + seconds)
    const clicks = report.states.filter((state) => state.slide === index + 1).length - 1
    const cues = note.match(/^\[click\]\s+\S/gm)?.length ?? 0
    if (cues !== clicks) missing.push({ slide: index + 1, clicks, cues })
  }
  assert.deepEqual({ seconds: [...times.values()], missing }, { seconds: budget, missing: [] })
})
