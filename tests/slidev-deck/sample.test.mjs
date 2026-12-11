// Seam 1: Presentations assembled from the template in a temporary folder,
// as Slidev reads and builds them. Two are checked: the bare scaffold (the
// template alone, as an agent first copies it) and the sample Presentation.

import assert from 'node:assert/strict'
import { access, readFile } from 'node:fs/promises'
import { basename, join, relative } from 'node:path'
import { after, before, test } from 'node:test'

import { assemble, install, listFiles, loadSlides, removeDir, sampleDir, sh, templateDir } from './support.mjs'

// What `create-slidev` puts in a new project to demonstrate Slidev. None of it
// belongs in a Presentation made from the template.
const STARTER_FILES = ['components/Counter.vue', 'snippets/external.ts', 'pages/imported-slides.md', 'netlify.toml', 'README.md']
const STARTER_TEXT = ['Welcome to Slidev', 'cover.sli.dev', 'Press Space for next page']

const presentations = {}

before(async () => {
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

  test(`the ${name} holds no starter leftovers`, async () => {
    const dir = presentations[name]
    const files = await listFiles(dir).then((all) => all.filter((path) => !/^(node_modules|dist)\//.test(path)))
    for (const leftover of STARTER_FILES) assert.ok(!files.includes(leftover), `${leftover} is a starter leftover`)

    const pkg = JSON.parse(await readFile(join(dir, 'package.json'), 'utf8'))
    const themes = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies }).filter((dep) => /theme/.test(dep))
    assert.deepEqual(themes, [], 'no theme package is installed')

    for (const path of files) {
      const text = await readFile(join(dir, path), 'utf8')
      for (const marker of STARTER_TEXT) assert.ok(!text.includes(marker), `${path} still says "${marker}"`)
    }
  })
}
