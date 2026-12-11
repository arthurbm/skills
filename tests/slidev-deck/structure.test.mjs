// Seam 1, for the structure every Presentation gets from the template: its
// layouts and structure components, as the browser shows them, under the three
// themes the sample must work in (see THEMES in support.mjs).

import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { after, before, test } from 'node:test'

import { THEMES, assemble, install, loadSlides, openSlides, removeDir, sampleDir, templateDir, useTheme } from './support.mjs'

// A section renamed in each copy, so the trail can only show it by reading the
// Presentation it sits in.
const RENAMED = ['section: The idea', 'section: The idea, renamed in this copy']

const dirs = {}
const browsers = {}

before(async () => {
  await Promise.all(THEMES.map(async (theme) => {
    const dir = dirs[theme] = await assemble(templateDir, sampleDir)
    const entry = join(dir, 'slides.md')
    await writeFile(entry, (await readFile(entry, 'utf8')).replace(...RENAMED))
    await install(dir)
    await useTheme(dir, theme)
  }))
  for (const theme of THEMES) browsers[theme] = await openSlides(dirs[theme])
})

after(async () => {
  await Promise.all(Object.values(browsers).map((browser) => browser.close()))
  await Promise.all(Object.values(dirs).map(removeDir))
})

async function sectionsOf(dir) {
  const { slides } = await loadSlides(dir)
  const sections = [...new Set(slides.map((slide) => slide.frontmatter.section).filter(Boolean))]
  const openers = slides.filter((slide) => slide.frontmatter.layout === 'section')
  return { sections, openers }
}

for (const theme of THEMES) {
  test(`under ${theme}, each section opener shows its number, its title and its place in the trail`, async () => {
    const { sections, openers } = await sectionsOf(dirs[theme])
    assert.ok(sections.includes(RENAMED[1].slice('section: '.length)), 'the renamed section is in the Presentation')
    assert.deepEqual(openers.map((slide) => slide.frontmatter.section), sections, 'each section starts with an opener')

    const view = browsers[theme]
    for (const [i, opener] of openers.entries()) {
      await view.show(opener.index + 1)
      const slide = view.slide()
      const name = sections[i]
      await assert.doesNotReject(slide.getByRole('heading', { name, exact: true }).waitFor({ timeout: 2000 }), `opener ${i + 1} is titled "${name}"`)
      assert.match(await slide.innerText(), new RegExp(`(^|\\D)0?${i + 1}(\\D|$)`), `opener ${i + 1} shows its number`)

      const items = slide.getByRole('navigation', { name: 'Sections' }).getByRole('listitem')
      const texts = await items.allInnerTexts()
      assert.equal(texts.length, sections.length, `opener ${i + 1}: the trail lists every section`)
      texts.forEach((text, j) => assert.ok(text.includes(sections[j]), `opener ${i + 1}: trail item ${j + 1} is "${sections[j]}", not "${text}"`))

      const marks = await items.evaluateAll((lis) => lis.map((li) => {
        const s = getComputedStyle(li)
        return { current: li.getAttribute('aria-current'), look: [s.opacity, s.fontWeight, s.color].join() }
      }))
      assert.deepEqual(marks.map((mark) => Boolean(mark.current)), sections.map((_, j) => j === i), `opener ${i + 1}: only its own section is current`)
      const others = marks.filter((_, j) => j !== i)
      assert.ok(others.every((mark) => mark.look !== marks[i].look), `opener ${i + 1}: the current section looks different from the rest`)
    }
  })
}
