import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { before, test } from 'node:test'

import { listPresets, sh } from './support.mjs'
import { measureSample as measured, sample } from './sample.mjs'

const presets = await listPresets()

// Each Preset is applied to its own copy of the sample, as an agent applies
// one, then installed and measured once; later tests reuse the run.
const dirs = {}

before(async () => {
  for (const name of presets) dirs[name] = await sample(name)
})

for (const name of presets) {
  test(`the sample measures clean under the ${name} Preset`, async () => {
    const { code, report } = await measured(name)
    assert.deepEqual(report.findings, [])
    assert.equal(code, 0)
  })
}

test('the sample builds under the dark stage Preset', async () => {
  await sh('pnpm', ['run', 'build'], dirs['dark-stage'])
  await readFile(join(dirs['dark-stage'], 'dist/index.html'))
})

test('switching Preset changes only the tokens: the same slides and clicks, the same content files', async () => {
  const bare = await measured('bare')
  for (const name of presets.filter((other) => other !== 'bare')) {
    const { report } = await measured(name)
    assert.deepEqual(report.states, bare.report.states, `${name}: the same slides and clicks`)
    for (const file of ['slides.md', 'styles/index.css', 'slide-bottom.vue', 'setup/shiki.ts']) {
      const [ours, theirs] = await Promise.all([readFile(join(dirs[name], file), 'utf8'), readFile(join(dirs.bare, file), 'utf8')])
      assert.equal(ours, theirs, `${name}: ${file} is untouched`)
    }
  }
})
