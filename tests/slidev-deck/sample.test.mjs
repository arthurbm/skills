// Seam 1: the sample Presentation, assembled from the template in a temporary
// folder and built by Slidev.

import assert from 'node:assert/strict'
import { access } from 'node:fs/promises'
import { join } from 'node:path'
import { after, before, test } from 'node:test'

import { assemble, install, removeDir, sampleDir, sh, templateDir } from './support.mjs'

let presentation

before(async () => {
  presentation = await assemble(templateDir, sampleDir)
  await install(presentation)
})

after(() => removeDir(presentation))

test('the sample Presentation builds', async () => {
  await sh('pnpm', ['run', 'build'], presentation)
  await access(join(presentation, 'dist/index.html'))
})
