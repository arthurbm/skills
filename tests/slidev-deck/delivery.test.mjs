// Seam 1, as the day of presenting meets it: the sample Presentation exported
// to its backup PDF, built for a host, and prepared for upload.

import assert from 'node:assert/strict'
import { access, mkdir, readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { join, relative } from 'node:path'
import { after, before, test } from 'node:test'
import { inflateSync } from 'node:zlib'

import { assemble, install, installedDeck, listFiles, loadSlides, removeDir, sampleDir, sh, tempDir } from './support.mjs'

// Where the template's export script writes the backup PDF.
const BACKUP_PDF = 'exports/presentation.pdf'

// The client the Vercel CLI uploads with, pinned so a release cannot change
// what the hosting check observes. Its file collection is the upload itself.
const VERCEL_CLIENT = '@vercel/client@19.0.0'

let dir
let tools

before(async () => {
  dir = await assemble(join(await installedDeck(), 'template'), sampleDir)
  tools = await tempDir('tools')
  await Promise.all([
    install(dir),
    sh('npm', ['install', '--no-audit', '--no-fund', '--silent', VERCEL_CLIENT], tools),
  ])
})

after(() => Promise.all([removeDir(dir), removeDir(tools)]))

test('the sample exports to a backup PDF with one page per slide', async () => {
  await sh('pnpm', ['run', 'export'], dir)
  const pdf = await readFile(join(dir, BACKUP_PDF))
  assert.equal(pdf.subarray(0, 5).toString(), '%PDF-')
  const { slides } = await loadSlides(dir)
  assert.equal(pageCount(pdf), slides.length)
})

test('the built site leaves the speaker notes out until they are made public', async () => {
  await sh('pnpm', ['run', 'build'], dir)
  const { slides } = await loadSlides(dir)
  const notes = slides.map((slide) => slide.note?.trim()).filter(Boolean)
  assert.ok(notes.length > 0, 'the sample has speaker notes to keep out')

  const built = await listFiles(join(dir, 'dist'))
  const texts = await Promise.all(built.map((path) => readFile(join(dir, 'dist', path), 'utf8')))
  for (const note of notes) {
    const phrase = note.split('\n')[0]
    assert.ok(!texts.some((text) => text.includes(phrase)), `"${phrase}" is in the built site`)
  }
})

test('the hosting example uploads what the build needs and keeps review material and every PDF out', async () => {
  // A Presentation on the day: built, its backup PDF exported, a second PDF
  // from Slidev's default export, the review material, and the context file.
  await access(join(dir, BACKUP_PDF))
  await sh('pnpm', ['exec', 'slidev', 'export'], dir)
  await access(join(dir, 'slides-export.pdf'))
  await mkdir(join(dir, 'sources'), { recursive: true })
  await writeFile(join(dir, 'sources/chapter.md'), 'private source material')
  await mkdir(join(dir, 'review'), { recursive: true })
  await writeFile(join(dir, 'review/slide-01.png'), 'a screenshot')
  await writeFile(join(dir, 'review/fact-check.md'), '# Fact check')
  await writeFile(join(dir, 'PRESENTATION.md'), '# Presentation', { flag: 'a' })

  const upload = await vercelUpload(dir)

  const { slides } = await loadSlides(dir)
  const sources = new Set(slides.map((slide) => relative(dir, slide.source.filepath)))
  for (const needed of ['slides.md', 'package.json', 'pnpm-lock.yaml', 'vercel.json', ...sources]) {
    assert.ok(upload.includes(needed), `${needed} is uploaded`)
  }
  for (const path of upload) {
    assert.ok(!path.endsWith('.pdf'), `${path} is uploaded`)
    assert.ok(!/^(review|sources|exports|dist|node_modules)\//.test(path), `${path} is uploaded`)
  }
  assert.ok(!upload.includes('PRESENTATION.md'), 'PRESENTATION.md is uploaded')
})

// The paths the Vercel CLI would upload from `project`.
async function vercelUpload(project) {
  const { inspectDeploymentFiles } = createRequire(join(tools, 'package.json'))('@vercel/client')
  const { files } = await inspectDeploymentFiles({ path: project })
  return files.map((file) => file.path)
}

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
