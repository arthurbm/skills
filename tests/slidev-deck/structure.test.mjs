// Seam 1, for the structure every Presentation gets from the template: its
// layouts and structure components, as the browser shows them, under the three
// themes the sample must work in (see THEMES in support.mjs).

import assert from 'node:assert/strict'
import { access, readdir, readFile, writeFile } from 'node:fs/promises'
import { join, relative } from 'node:path'
import { after, before, test } from 'node:test'

import { THEMES, assemble, install, kitDir, listFiles, listKit, loadSlides, measure, openSlides, readPreset, removeDir, sampleDir, sh, skillDir, templateDir, useTheme } from './support.mjs'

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

// The slides that show an image file, split by whether the file is in the
// Presentation's `public/` folder, where images are kept.
async function imagesOf(dir) {
  const { slides } = await loadSlides(dir)
  const shown = []
  const missing = []
  for (const slide of slides.filter((slide) => slide.frontmatter.image)) {
    const found = await access(join(dir, 'public', slide.frontmatter.image)).then(() => true, () => false)
    ;(found ? shown : missing).push(slide)
  }
  return { shown, missing }
}

// The template's own layouts, by name.
const LAYOUTS = ['cover', 'figure', 'section', 'statement']

test('the template ships the four layouts and the sample uses each', async () => {
  const files = (await readdir(join(templateDir, 'layouts'))).filter((file) => file.endsWith('.vue')).map((file) => file.slice(0, -4))
  assert.deepEqual(files.toSorted(), LAYOUTS)
  const { slides } = await loadSlides(dirs.bare)
  const used = new Set(slides.map((slide) => slide.frontmatter.layout))
  for (const layout of LAYOUTS) assert.ok(used.has(layout), `the sample uses the ${layout} layout`)
})

// The components and layouts the template ships, the footer, and every piece
// of the Kit, read as the contract in docs/adr/0001 states it: each carries its own style and uses no
// class or token that only the template defines. A variable it reads is
// Slidev's own (present under every theme), its own (declared in its file),
// or optional (given a fallback), and never one of the Preset's tokens.
test('no component or layout depends on a class or token only the template defines', async () => {
  const files = [
    ...['slide-bottom.vue', ...(await listFiles(templateDir)).filter((path) => /^(components|layouts)\/[^/]+\.vue$/.test(path))].map((path) => join(templateDir, path)),
    ...(await listKit()).map((piece) => join(kitDir, piece.path)),
  ]
  assert.ok(files.length >= 8, 'the footer, the components, the layouts and the Kit are read')
  const stylesheets = await Promise.all((await listFiles(join(templateDir, 'styles'))).map((path) => readFile(join(templateDir, 'styles', path), 'utf8')))
  const styles = stylesheets.join('\n').replace(/\/\*[\s\S]*?\*\//g, '')
  const templateClasses = new Set([...styles.matchAll(/\.(-?[a-z_][\w-]*)/gi)].map(([, name]) => name).filter((name) => !name.startsWith('slidev-')))
  const presetTokens = new Set(Object.keys((await readPreset('bare')).tokens))

  for (const path of files) {
    const file = relative(skillDir, path)
    const source = await readFile(path, 'utf8')
    const code = source.replace(/<!--[\s\S]*?-->/g, '').replace(/\/\*[\s\S]*?\*\//g, '')
    assert.match(code, /<style scoped>/, `${file} carries its own scoped style`)
    const own = new Set([...code.matchAll(/(--[\w-]+)\s*:/g)].map(([, name]) => name))
    for (const [, name, fallback] of code.matchAll(/var\(\s*(--[\w-]+)\s*(,)?/g)) {
      assert.ok(!presetTokens.has(name), `${file} reads the Preset's token ${name}`)
      assert.ok(name.startsWith('--slidev-') || own.has(name) || fallback, `${file} reads ${name} with no fallback`)
    }
    for (const [, list] of code.matchAll(/\sclass="([^"]*)"/g)) {
      for (const name of list.split(/\s+/).filter(Boolean)) assert.ok(!templateClasses.has(name), `${file} uses the class ${name}, which the template's stylesheet defines`)
    }
  }
})

// Where the largest text of the slide on screen sits, and how large it is.
function headline(page) {
  const slide = page.getBoundingClientRect()
  const heading = page.querySelector('h1')
  const box = heading.getBoundingClientRect()
  return {
    size: parseFloat(getComputedStyle(heading).fontSize),
    middle: (box.top + box.bottom) / 2 - slide.top,
    height: slide.height,
    footer: Boolean(page.querySelector('.slide-footer')?.checkVisibility()),
  }
}

// Every element on the slide on screen: its class and how it looks once
// nothing moves.
function look(page) {
  return [...page.querySelectorAll('*')].map((el) => {
    const s = getComputedStyle(el)
    return { cls: el.getAttribute('class') ?? '', look: [s.opacity, s.transform, s.color, s.backgroundColor, s.visibility].join(' ') }
  })
}

// Counts the CSS transitions that start on the slide on screen from now on.
function countTransitions(page) {
  window.transitionsRun = 0
  page.addEventListener('transitionrun', () => { window.transitionsRun++ })
}

for (const theme of THEMES) {
  test(`under ${theme}, the stepped figure reaches the same state at each click, forward, back or opened there`, async () => {
    const { slides } = await loadSlides(dirs[theme])
    const stepped = slides.find((slide) => slide.source?.raw?.includes('<StepFigure'))
    assert.ok(stepped, 'the sample has a stepped figure')
    const n = stepped.index + 1
    const view = browsers[theme]
    await view.show(n, 0)
    const total = await view.page.evaluate(() => window.__slidev__.nav.clicksTotal)
    assert.ok(total >= 2, 'the stepped figure has steps to click through')

    const forward = [await view.slide().evaluate(look)]
    for (let click = 1; click <= total; click++) {
      await view.slide().evaluate(countTransitions)
      await view.page.keyboard.press('ArrowRight')
      await view.settled(n, click)
      assert.ok(await view.page.evaluate(() => window.transitionsRun) > 0, `click ${click}: the state changes by a transition`)
      forward[click] = await view.slide().evaluate(look)
      const changed = forward[click].filter((el, i) => el.cls !== forward[click - 1][i]?.cls)
      assert.ok(changed.length > 0, `click ${click}: a class changes`)
    }
    for (let click = total - 1; click >= 0; click--) {
      await view.page.keyboard.press('ArrowLeft')
      await view.settled(n, click)
      assert.deepEqual(await view.slide().evaluate(look), forward[click], `click ${click}, coming back`)
    }
    for (let click = 0; click <= total; click++) {
      await view.show(n, click)
      assert.deepEqual(await view.slide().evaluate(look), forward[click], `click ${click}, opened there`)
    }
  })

  test(`under ${theme}, the cover and the statement stand apart from a content slide`, async () => {
    const { slides } = await loadSlides(dirs[theme])
    const view = browsers[theme]
    const at = async (slide) => {
      await view.show(slide.index + 1)
      return view.slide().evaluate(headline)
    }
    const content = await at(slides.find((slide) => !slide.frontmatter.layout && /^# /m.test(slide.content)))
    const cover = await at(slides[0])
    assert.equal(slides[0].frontmatter.layout, 'cover')
    assert.ok(cover.size > content.size, `the cover's title (${cover.size} px) is larger than a content slide's (${content.size} px)`)
    assert.ok(Math.abs(cover.middle - cover.height / 2) < cover.height / 6, 'the cover\'s title sits in the middle of the slide')
    assert.ok(!cover.footer, 'the cover has no footer')

    const statements = slides.filter((slide) => slide.frontmatter.layout === 'statement')
    assert.ok(statements.length > 0, 'the sample has a statement')
    for (const slide of statements) {
      const statement = await at(slide)
      assert.ok(statement.size > content.size, `slide ${slide.index + 1}: the statement (${statement.size} px) is larger than a content slide's title (${content.size} px)`)
      assert.ok(Math.abs(statement.middle - statement.height / 2) < statement.height / 6, `slide ${slide.index + 1}: the statement sits in the middle of the slide`)
    }
  })

  test(`under ${theme}, a slide whose image is missing says so`, async () => {
    const { missing } = await imagesOf(dirs[theme])
    assert.ok(missing.length > 0, 'the sample has a slide whose image is missing')
    const view = browsers[theme]
    for (const slide of missing) {
      await view.show(slide.index + 1)
      const text = await view.slide().innerText()
      assert.match(text, /missing/i, `slide ${slide.index + 1} says its image is missing`)
      assert.ok(text.includes(slide.frontmatter.image), `slide ${slide.index + 1} names the missing file`)
      const broken = await view.slide().locator('img').evaluateAll((imgs) => imgs.filter((img) => img.checkVisibility() && !img.naturalWidth).length)
      assert.equal(broken, 0, `slide ${slide.index + 1} shows no broken image`)
    }
  })

  test(`under ${theme}, a full figure's image fills the slide from edge to edge`, async () => {
    const { shown } = await imagesOf(dirs[theme])
    assert.ok(shown.some((slide) => slide.frontmatter.layout === 'figure'), 'the sample has a full figure with its image')
    const view = browsers[theme]
    for (const slide of shown.filter((slide) => slide.frontmatter.layout === 'figure')) {
      await view.show(slide.index + 1)
      const [image] = await view.slide().locator('img').evaluateAll((imgs) => imgs.filter((img) => img.checkVisibility()).map((img) => {
        const box = img.getBoundingClientRect()
        const page = img.closest('.slidev-page').getBoundingClientRect()
        return { loaded: img.naturalWidth > 0, left: box.left - page.left, right: page.right - box.right, top: box.top - page.top }
      }))
      assert.ok(image?.loaded, `slide ${slide.index + 1} shows its image`)
      assert.deepEqual([image.left, image.right, image.top].map(Math.round), [0, 0, 0], `slide ${slide.index + 1}: the image reaches the slide's edges`)
    }
  })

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

// The code theme is the template's, so it is checked where the template's
// tokens are: under the Presets. apple-basic keeps Slidev's own code theme.
for (const theme of THEMES.filter((theme) => theme !== 'apple-basic')) {
  test(`under ${theme}, code takes its colours from the Preset's code tokens`, async () => {
    const { tokens } = await readPreset(theme)
    const { slides } = await loadSlides(dirs[theme])
    const code = slides.find((slide) => /^```py$/m.test(slide.content))
    assert.ok(code, 'the sample has a code block')
    const view = browsers[theme]
    await view.show(code.index + 1)
    const colours = await view.slide().locator('pre').first().evaluate((pre) => {
      const keyword = [...pre.querySelectorAll('span')].find((span) => span.textContent.trim() === 'def')
      return { keyword: getComputedStyle(keyword).color, text: getComputedStyle(pre).color, background: getComputedStyle(pre).backgroundColor }
    })
    const rgb = (hex) => `rgb(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(', ')})`
    assert.deepEqual(colours, {
      keyword: rgb(tokens['--color-code-keyword']),
      text: rgb(tokens['--color-code-text']),
      background: rgb(tokens['--color-code-background']),
    })
  })
}

// Under the Presets the sample is built and measured by presets.test.mjs and
// sample.test.mjs; here it is built and measured under apple-basic, with no
// stylesheet or token of the template's, against its own dev server.
test('under apple-basic, the sample builds', async () => {
  await sh('pnpm', ['run', 'build'], dirs['apple-basic'])
  await access(join(dirs['apple-basic'], 'dist/index.html'))
})

test('under apple-basic, the sample measures clean at every slide and click', async () => {
  const { code, report } = await measure(dirs['apple-basic'], ['--driver', 'agent-browser', '--url', browsers['apple-basic'].url])
  assert.deepEqual(report.findings, [])
  assert.equal(code, 0)
  assert.deepEqual([report.config.floor, report.config.labelFloor], [17.6, 12], 'measured against apple-basic\'s own sizes')
  const { slides } = await loadSlides(dirs['apple-basic'])
  assert.equal(new Set(report.states.map((state) => state.slide)).size, slides.length, 'every slide is visited')
})
