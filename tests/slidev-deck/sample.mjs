// These promises live only for a single check. Sharing starts at assembly,
// so two suites asking at once also use the same install and dev server.
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { after, before } from 'node:test'
import { THEMES, assemble, install, measure, openSlides, sampleDir, serve, templateDir, useTheme } from './support.mjs'

export const RENAMED = ['section: The idea', 'section: The idea, renamed in this copy']

const samples = new Map()
export function sample(theme, rename = false) {
  const key = JSON.stringify([theme, rename])
  if (!samples.has(key)) samples.set(key, prepare(theme, rename))
  return samples.get(key)
}

async function prepare(theme, rename) {
  const dir = await assemble(templateDir, sampleDir)
  if (rename) {
    const entry = join(dir, 'slides.md')
    await writeFile(entry, (await readFile(entry, 'utf8')).replace(...RENAMED))
  }
  await install(dir)
  await useTheme(dir, theme)
  return dir
}

// Each file has its own browsers and closes them as soon as it finishes.
export function underThemes({ rename = false } = {}) {
  const dirs = {}
  const browsers = {}
  before(() => Promise.all(THEMES.map(async (theme) => {
    dirs[theme] = await sample(theme, rename)
    browsers[theme] = await openSlides(dirs[theme])
  })))
  after(() => Promise.all(Object.values(browsers).map((browser) => browser.close())))
  return { dirs, browsers }
}

// Both the Preset and measurement checks ask for the bare sample with
// agent-browser. Share only that same run, keeping screenshots separate.
const measurements = new Map()
export function measureSample(theme, driver = 'agent-browser') {
  const key = JSON.stringify([theme, driver])
  if (!measurements.has(key)) measurements.set(key, run(theme, driver))
  return measurements.get(key)
}

async function run(theme, driver) {
  const dir = await sample(theme)
  const args = ['--driver', driver]
  if (THEMES.includes(theme)) args.push('--url', await serve(dir))
  if (driver === 'playwright') args.push('--shots', 'shots')
  return measure(dir, args)
}
