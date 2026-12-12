// Seam 1: Presentations assembled from the template in a temporary folder,
// as Slidev reads and builds them. Two are checked: the bare scaffold (the
// template alone, as an agent first copies it) and the sample Presentation.

import assert from 'node:assert/strict'
import { access, readdir } from 'node:fs/promises'
import { basename, join, relative } from 'node:path'
import { after, before, test } from 'node:test'

import { assemble, install, listFiles, loadSlides, removeDir, installedDeck, sampleDir, sh } from './support.mjs'

const presentations = {}
let templateDir

before(async () => {
  templateDir = join(await installedDeck(), 'template')
  presentations.scaffold = await assemble(templateDir)
  presentations.sample = await assemble(templateDir, sampleDir)
  await Promise.all(Object.values(presentations).map(install))
})

after(() => Promise.all(Object.values(presentations).map(removeDir)))

for (const name of ['scaffold', 'sample']) {
  test(`the ${name} builds`, async () => {
    const dir = presentations[name]
    await sh('pnpm', ['run', 'build'], dir)
    await access(join(dir, 'dist/index.html'))
  })

  test(`the ${name} runs with no theme and imports one file per section`, async () => {
    const dir = presentations[name]
    const { headmatter, slides, entry, markdownFiles } = await loadSlides(dir)

    assert.equal(headmatter.theme, 'none')
    const errors = Object.values(markdownFiles).flatMap((md) => md.errors ?? [])
    assert.deepEqual(errors, [])

    const [cover, ...rest] = slides
    assert.equal(cover.frontmatter.layout, 'cover')
    assert.ok(rest.length > 0, 'there is a slide after the cover')
    for (const slide of rest) {
      assert.equal(slide.importChain?.length, 1, `slide ${slide.index + 1} comes straight from an imported section file`)
      assert.match(relative(dir, slide.source.filepath), /^pages\/\d\d-[\w-]+\.md$/)
      assert.ok(slide.frontmatter.section, `slide ${slide.index + 1} knows its section`)
    }

    const imports = entry.slides.filter((slide) => slide.frontmatter.src).map((slide) => basename(slide.frontmatter.src))
    const sectionFiles = (await listFiles(join(dir, 'pages'))).map((path) => basename(path))
    assert.deepEqual(imports.toSorted(), sectionFiles, 'each section file is imported once, and nothing else is')
  })
}

// The template's own layouts, by name.
const LAYOUTS = ['cover', 'figure', 'section', 'statement']

test('the template ships the four layouts and the sample uses each', async () => {
  const files = (await readdir(join(templateDir, 'layouts'))).filter((file) => file.endsWith('.vue')).map((file) => file.slice(0, -4))
  assert.deepEqual(files.toSorted(), LAYOUTS)
  const { slides } = await loadSlides(presentations.sample)
  const used = new Set(slides.map((slide) => slide.frontmatter.layout))
  for (const layout of LAYOUTS) assert.ok(used.has(layout), `the sample uses the ${layout} layout`)
})
