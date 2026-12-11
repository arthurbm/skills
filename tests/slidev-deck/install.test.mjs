// Seam 2: the skill as it reaches someone who installs it with the `skills` CLI.

import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { after, before, test } from 'node:test'

import { installAllSkills, listFiles, removeDir, tempDir, templateDir } from './support.mjs'

let project
let report

before(async () => {
  project = await tempDir('install')
  report = await installAllSkills(project)
})

after(() => removeDir(project))

test('installing from the local repository brings this repository\'s skills and no vendored ones', () => {
  const names = report.map((skill) => skill.name).sort()
  assert.deepEqual(names, ['slidev-deck', 'study-notebook'])
  for (const skill of report) assert.equal(skill.status, 'installed', `${skill.name}: ${skill.status}`)
})
