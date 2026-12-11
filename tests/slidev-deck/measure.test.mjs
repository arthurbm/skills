// Seam 1, as the measurement script sees it: the script shipped in the
// template visits every slide at every click of a Presentation, in a real
// browser on a real Slidev dev server, and reports what it finds.

import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'

import { assemble, defectsDir, install, loadSlides, measure, removeDir, sampleDir, templateDir } from './support.mjs'

const presentations = {}

before(async () => {
  presentations.sample = await assemble(templateDir, sampleDir)
  presentations.defects = await assemble(templateDir, defectsDir)
  await Promise.all(Object.values(presentations).map(install))
})

after(() => Promise.all(Object.values(presentations).map(removeDir)))

test('the sample measures clean at every slide and click with agent-browser', async () => {
  const { code, report } = await measure(presentations.sample, ['--driver', 'agent-browser'])
  assert.deepEqual(report.findings, [])
  assert.equal(code, 0)
  assert.equal(report.driver, 'agent-browser')
  const slides = new Set(report.states.map((state) => state.slide))
  assert.equal(slides.size, report.slides, 'every slide is visited')
})

// Each slide of the defective content declares its defect in its frontmatter
// (`defect:` names the check, `defectClick:` the click it appears at, 0 when
// unset). The script must report exactly those, one finding each.
test('each deliberate defect is flagged once, and nothing else is', async () => {
  const dir = presentations.defects
  const { slides } = await loadSlides(dir)
  const expected = slides
    .filter((slide) => slide.frontmatter.defect)
    .map((slide) => ({ slide: slide.index + 1, click: slide.frontmatter.defectClick ?? 0, check: slide.frontmatter.defect }))
  assert.ok(expected.length >= 6, 'the defective content declares its defects')

  const { code, report } = await measure(dir, ['--driver', 'agent-browser'])
  const found = report.findings.map(({ slide, click, check }) => ({ slide, click, check }))
  assert.deepEqual(found, expected)
  assert.equal(code, 1)
})
