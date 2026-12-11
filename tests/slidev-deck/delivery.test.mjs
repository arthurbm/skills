// Seam 1, as the day of presenting meets it: the sample Presentation exported
// to its backup PDF, built for a host, and prepared for upload.

import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { after, before, test } from 'node:test'
import { inflateSync } from 'node:zlib'

import { assemble, install, loadSlides, removeDir, sampleDir, sh, templateDir } from './support.mjs'

// Where the template's export script writes the backup PDF.
const BACKUP_PDF = 'exports/presentation.pdf'

let dir

before(async () => {
  dir = await assemble(templateDir, sampleDir)
  await install(dir)
})

after(() => removeDir(dir))

test('the sample exports to a backup PDF with one page per slide', async () => {
  await sh('pnpm', ['run', 'export'], dir)
  const pdf = await readFile(join(dir, BACKUP_PDF))
  assert.equal(pdf.subarray(0, 5).toString(), '%PDF-')
  const { slides } = await loadSlides(dir)
  assert.equal(pageCount(pdf), slides.length)
})

// Counts the page objects of a PDF, looking inside its compressed streams too,
// since Chromium keeps them in object streams.
function pageCount(pdf) {
  const raw = pdf.toString('latin1')
  const texts = [raw]
  for (const match of raw.matchAll(/stream\r?\n/g)) {
    const start = match.index + match[0].length
    const end = raw.indexOf('endstream', start)
    try {
      texts.push(inflateSync(pdf.subarray(start, end)).toString('latin1'))
    } catch {
      // not a deflated stream
    }
  }
  return texts.join('\n').match(/\/Type\s*\/Page(?![a-zA-Z])/g)?.length ?? 0
}
