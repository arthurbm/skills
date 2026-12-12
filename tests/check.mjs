// Register each file as a suite in one Node test process. Its hooks and
// tests stay together, but files can share fixtures for just this run.
import { readdir } from 'node:fs/promises'
import { describe } from 'node:test'
// Install the cleanup hook outside the individual file suites.
import './resources.mjs'

const root = new URL('./', import.meta.url)
const files = (await readdir(root, { recursive: true })).filter((name) => name.endsWith('.test.mjs'))

// Start the two longest files first. Motion already drives three browsers
// at once, so keep only two other files alongside it.
const longest = ['slidev-deck/kit-motion.test.mjs', 'slidev-deck/presets.test.mjs']
const priority = (file) => longest.includes(file) ? longest.indexOf(file) : longest.length
describe('checks', { concurrency: 3 }, async () => {
  for (const file of files.sort((a, b) => priority(a) - priority(b))) {
    // Node inherits the parent's concurrency. Tests within a file share
    // a page or build on one another's results, so keep their original order.
    await describe(file, { concurrency: 1 }, () => import(new URL(file, root)))
  }
})
