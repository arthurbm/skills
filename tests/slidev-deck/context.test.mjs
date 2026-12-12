// Seam 1, without a browser: the context file of Presentations assembled from
// the template. The scaffold carries it blank, as an agent first copies it; the
// sample carries it filled, as it stands after the alignment and the outline.

import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { after, before, test } from 'node:test'

import { assemble, removeDir, sampleDir, templateDir } from './support.mjs'

const presentations = {}

before(async () => {
  presentations.scaffold = await assemble(templateDir)
  presentations.sample = await assemble(templateDir, sampleDir)
})

after(() => Promise.all(Object.values(presentations).map(removeDir)))

// A context file read the way an agent fills it: each `- **Field**: value` line
// of the agreement, and the text under each `##` section that holds no fields.
// HTML comments are guidance for whoever fills the file, not content.
async function readContext(dir) {
  const text = await readFile(join(dir, 'PRESENTATION.md'), 'utf8')
  const content = text.replace(/<!--[\s\S]*?-->/g, '')
  const fields = Object.fromEntries(
    [...content.matchAll(/^- \*\*(.+?)\*\*:(.*)$/gm)].map(([, name, value]) => [name, value.trim()]),
  )
  const sections = {}
  for (const part of content.split(/^## /m).slice(1)) {
    const [heading, ...body] = part.split('\n')
    const text = body.join('\n')
    if (!/^- \*\*/m.test(text)) sections[heading.trim()] = text.trim()
  }
  return { fields, sections }
}

test('the scaffold carries a blank context file', async () => {
  const { fields, sections } = await readContext(presentations.scaffold)
  assert.ok(Object.keys(fields).includes('Setting'), 'the agreement starts from the Setting')
  for (const [name, value] of Object.entries(fields)) assert.equal(value, '', `${name} is left for the alignment`)
  for (const [heading, body] of Object.entries(sections)) assert.equal(body, '', `${heading} is left for the alignment`)
})

test('the sample carries a filled context file with the same fields', async () => {
  const blank = await readContext(presentations.scaffold)
  const { fields, sections } = await readContext(presentations.sample)
  assert.deepEqual(Object.keys(fields), Object.keys(blank.fields))
  assert.deepEqual(Object.keys(sections), Object.keys(blank.sections))
  for (const [name, value] of Object.entries(fields)) assert.notEqual(value, '', `${name} is filled`)
  for (const [heading, body] of Object.entries(sections)) assert.notEqual(body, '', `${heading} is filled`)
})
