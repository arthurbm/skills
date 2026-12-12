// Register each file as a suite in one Node test process. Its hooks and
// tests stay together, but files can share fixtures for just this run.
import { readdir } from 'node:fs/promises'
import { describe } from 'node:test'
// Install the cleanup hook outside the individual file suites.
import './resources.mjs'

const root = new URL('./', import.meta.url)
const full = process.argv.includes('--full')
const files = (await readdir(root, { recursive: true }))
  .filter((name) => name.endsWith('.test.mjs') && (full || !name.endsWith('.full.test.mjs')))

// Start the longest browser suites first when explicitly requested.
const longest = ['slidev-deck/kit-motion.full.test.mjs', 'slidev-deck/presets.full.test.mjs']
const priority = (file) => longest.includes(file) ? longest.indexOf(file) : longest.length
describe('checks', { concurrency: 3 }, async () => {
  for (const file of files.sort((a, b) => priority(a) - priority(b))) {
    // Node inherits the parent's concurrency. Tests within a file share
    // a page or build on one another's results, so keep their original order.
    await describe(file, { concurrency: 1 }, () => import(new URL(file, root)))
  }
})
