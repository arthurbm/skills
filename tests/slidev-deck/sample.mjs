// These promises live only for a single check. Sharing starts at assembly,
// so two suites asking at once also use the same install and dev server.
import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { after, afterEach, before } from 'node:test'
import { VARIANTS, assemble, install, installedDeck, listKit, loadSlides, measure, openSlides, sampleDir, serve, useVariant } from './support.mjs'

export const RENAMED = ['section: The idea', 'section: The idea, renamed in this copy']

const samples = new Map()
export function sample(variant, rename = false) {
  const key = JSON.stringify([variant, rename])
  if (!samples.has(key)) samples.set(key, prepare(variant, rename))
  return samples.get(key)
}

async function prepare(variant, rename) {
  const root = await installedDeck()
  const dir = await assemble(join(root, 'template'), sampleDir)
  if (rename) {
    const entry = join(dir, 'slides.md')
    await writeFile(entry, (await readFile(entry, 'utf8')).replace(...RENAMED))
  }
  await install(dir)
  await useVariant(dir, variant, root)
  return dir
}

// Find uses in the slides Slidev parsed, including imported sections.
export async function slidesWith(dir, name) {
  const piece = (await listKit()).find((piece) => piece.name === name)
  assert.ok(piece, `the Kit has ${name}`)
  const { slides } = await loadSlides(dir)
  const found = slides.filter((slide) => piece.usedIn(slide.source?.raw ?? ''))
  assert.ok(found.length > 0, `the sample uses ${name}`)
  return found.map((slide) => ({ ...slide, number: slide.index + 1 }))
}

// Each file has its own browsers and closes them as soon as it finishes.
export function underVariants({ rename = false, variants = VARIANTS } = {}) {
  const dirs = {}
  const browsers = {}
  before(() => Promise.all(variants.map(async (variant) => {
    dirs[variant] = await sample(variant, rename)
    browsers[variant] = await openSlides(dirs[variant], variant)
  })))
  afterEach(async (t) => {
    if (t.passed !== false) return
    for (const view of Object.values(browsers)) {
      await view.diagnose(t).catch((error) => t.diagnostic(error.message))
    }
  })
  after(() => Promise.all(Object.values(browsers).map((browser) => browser.close())))
  return { dirs, browsers }
}

// Both the Preset and measurement checks ask for the bare sample with
// agent-browser. Share only that same run, keeping screenshots separate.
const measurements = new Map()
export function measureSample(variant, driver = 'agent-browser') {
  const key = JSON.stringify([variant, driver])
  if (!measurements.has(key)) measurements.set(key, run(variant, driver))
  return measurements.get(key)
}

async function run(variant, driver) {
  const dir = await sample(variant)
  const args = ['--driver', driver]
  if (VARIANTS.includes(variant)) args.push('--url', await serve(dir))
  if (driver === 'playwright') args.push('--shots', 'shots')
  return measure(dir, args)
}
