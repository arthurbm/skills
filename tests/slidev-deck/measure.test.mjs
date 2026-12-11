// Seam 1, as the measurement script sees it: the script shipped in the
// template visits every slide at every click of a Presentation, in a real
// browser on a real Slidev dev server, and reports what it finds.

import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'

import { assemble, install, measure, removeDir, sampleDir, templateDir } from './support.mjs'

const presentations = {}

before(async () => {
  presentations.sample = await assemble(templateDir, sampleDir)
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
