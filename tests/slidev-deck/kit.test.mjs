// Seam 1, for the Kit: the optional pieces in the skill's `kit/` folder, as an
// agent copies them into a Presentation and as the browser shows them, under
// the three themes the sample must work in (see THEMES in support.mjs).
//
// The first tests hold for every piece in `kit/`, so a piece added there is
// covered with no change here: it is copied only when a slide uses it, the
// sample uses it, and the Kit reference names it. The tests after them are
// each piece's own behaviour, written against what the slide shows.

import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { after, before, test } from 'node:test'

import { THEMES, assemble, install, listFiles, listKit, loadSlides, openSlides, removeDir, sampleDir, sh, skillDir, slideText, tempDir, templateDir, useTheme } from './support.mjs'

// A real QR decoder, pinned, to read the codes the way a phone's reader does.
const DECODER = 'jsqr@1.4.0'

// A section renamed in each copy, so a piece that lists the sections can only
// show it by reading the Presentation it sits in.
const RENAMED = ['section: The idea', 'section: The idea, renamed in this copy']

let pieces
let scaffold
let decoder
const dirs = {}
const browsers = {}

before(async () => {
  pieces = await listKit()
  scaffold = await assemble(templateDir)
  decoder = await tempDir('decoder')
  await sh('npm', ['install', '--no-save', '--no-audit', '--no-fund', '--prefix', decoder, DECODER], decoder)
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
  await Promise.all([scaffold, decoder, ...Object.values(dirs)].filter(Boolean).map(removeDir))
})

// The slides of the Presentation in `dir` that use the piece, as Slidev reads them.
async function slidesWith(dir, name) {
  const piece = pieces.find((piece) => piece.name === name)
  assert.ok(piece, `the Kit has ${name}`)
  const { slides } = await loadSlides(dir)
  const found = slides.filter((slide) => piece.usedIn(slide.source?.raw ?? ''))
  assert.ok(found.length > 0, `the sample uses ${name}`)
  return found
}

test('the Kit holds its pieces in the skill folder, and the template holds none of them', async () => {
  assert.ok(pieces.length > 0, 'the Kit has pieces')
  const template = await listFiles(templateDir)
  for (const piece of pieces) assert.ok(!template.includes(piece.path), `the template already holds ${piece.path}`)
})

test('a Presentation scaffolded from the template holds no Kit piece until a slide uses one', async () => {
  const files = await listFiles(scaffold)
  for (const piece of pieces) assert.ok(!files.includes(piece.path), `the scaffold holds ${piece.path}`)
  const { dependencies } = JSON.parse(await readFile(join(scaffold, 'package.json'), 'utf8'))
  for (const spec of pieces.flatMap((piece) => piece.needs)) {
    assert.ok(!(spec.slice(0, spec.lastIndexOf('@')) in dependencies), `the scaffold depends on ${spec}`)
  }
})

test('the sample uses every piece, and holds each one it uses', async () => {
  const text = await slideText(dirs.bare)
  const files = await listFiles(dirs.bare)
  for (const piece of pieces) {
    assert.ok(piece.usedIn(text), `the sample uses ${piece.name}`)
    assert.ok(files.includes(piece.path), `the sample holds ${piece.path}`)
  }
})

// A piece that imports a package says so in its header, so the agent who
// copies it knows to add the package; anything else it imports ships with
// every Slidev Presentation.
test('every package a piece imports is named in its header', () => {
  for (const piece of pieces) {
    const imported = [...piece.source.matchAll(/^import\s[^'"]*['"]([^'"./][^'"]*)['"]/gm)].map(([, specifier]) => specifier)
    const packages = imported.map((specifier) => specifier.split('/').slice(0, specifier.startsWith('@') ? 2 : 1).join('/'))
    for (const pkg of packages.filter((pkg) => pkg !== 'vue' && pkg !== '@slidev/client')) {
      assert.ok(piece.needs.some((spec) => spec.startsWith(`${pkg}@`)), `${piece.path} imports ${pkg} without naming it under Needs:`)
    }
  }
})

test('the Kit reference names every piece and the file to copy for it', async () => {
  const reference = await readFile(join(skillDir, 'KIT.md'), 'utf8')
  const headings = [...reference.matchAll(/^###\s+(.+)$/gm)].map(([, heading]) => heading)
  for (const piece of pieces) {
    assert.ok(headings.some((heading) => heading.toLowerCase().includes(piece.name.toLowerCase())), `KIT.md has a heading for ${piece.name}`)
    assert.ok(reference.includes(`kit/${piece.path}`), `KIT.md names kit/${piece.path}`)
  }
})

// Whatever inside draws a frame around itself: a border on every side, or an
// outline.
function framed(root) {
  return [root, ...root.querySelectorAll('*')].filter((el) => {
    const s = getComputedStyle(el)
    const sides = ['Top', 'Right', 'Bottom', 'Left'].filter((side) => s[`border${side}Style`] !== 'none' && parseFloat(s[`border${side}Width`]) > 0)
    return sides.length === 4 || (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0)
  }).map((el) => el.tagName)
}

for (const theme of THEMES) {
  test(`under ${theme}, the Outline lists every section in order and marks the one its slide is in`, async () => {
    const { slides } = await loadSlides(dirs[theme])
    const sections = [...new Set(slides.map((slide) => slide.frontmatter.section).filter(Boolean))]
    assert.ok(sections.includes(RENAMED[1].slice('section: '.length)), 'the renamed section is in the Presentation')
    const view = browsers[theme]
    for (const slide of await slidesWith(dirs[theme], 'Outline')) {
      await view.show(slide.index + 1)
      const outline = view.slide().getByRole('navigation', { name: 'Outline' })
      assert.deepEqual(await outline.evaluate(framed), [], `slide ${slide.index + 1}: the Outline draws no frame`)
      const items = outline.getByRole('listitem')
      const texts = await items.allInnerTexts()
      assert.equal(texts.length, sections.length, `slide ${slide.index + 1}: the Outline lists every section`)
      texts.forEach((text, j) => assert.ok(text.includes(sections[j]), `slide ${slide.index + 1}: item ${j + 1} is "${sections[j]}", not "${text}"`))
      const marks = await items.evaluateAll((lis) => lis.map((li) => {
        const s = getComputedStyle(li)
        return { current: Boolean(li.getAttribute('aria-current')), look: [s.fontWeight, s.color, s.opacity, s.borderLeftColor, s.borderLeftWidth].join() }
      }))
      const own = sections.indexOf(slide.frontmatter.section)
      assert.deepEqual(marks.map((mark) => mark.current), sections.map((_, j) => j === own), `slide ${slide.index + 1}: only its own section is current`)
      assert.ok(marks.filter((_, j) => j !== own).every((mark) => mark.look !== marks[own].look), `slide ${slide.index + 1}: the current section looks different from the rest`)
    }
  })
}

// What each cell of a table looks like, row by row.
function cellLooks(table) {
  return [...table.rows].map((row) => [...row.cells].map((cell) => {
    const s = getComputedStyle(cell)
    return { text: cell.innerText.trim(), weight: s.fontWeight, look: [s.fontWeight, s.color, s.borderTopColor, s.borderTopWidth, s.borderBottomColor].join() }
  }))
}

// Whether anything inside paints a box: a background or rounded corners, the
// makings of a card.
function paintedBoxes(root) {
  return [root, ...root.querySelectorAll('*')].filter((el) => {
    const s = getComputedStyle(el)
    return !/^(transparent|rgba\(0, 0, 0, 0\))$/.test(s.backgroundColor) || parseFloat(s.borderTopLeftRadius) > 0 || s.boxShadow !== 'none'
  }).map((el) => el.tagName)
}

for (const theme of THEMES) {
  test(`under ${theme}, Compare sets the options side by side in a table, the marked one apart and no card drawn`, async () => {
    const view = browsers[theme]
    for (const slide of await slidesWith(dirs[theme], 'Compare')) {
      const mark = /\smark="([^"]+)"/.exec(slide.source.raw)?.[1]
      assert.ok(mark, `slide ${slide.index + 1} marks an option`)
      await view.show(slide.index + 1)
      const table = view.slide().getByRole('table')
      const [head, ...body] = await table.evaluate(cellLooks)
      assert.ok(body.length >= 2, `slide ${slide.index + 1}: the table compares on at least two rows`)
      assert.equal(await table.getByRole('rowheader').count(), body.length, `slide ${slide.index + 1}: each row is headed by what it compares`)
      const marked = head.findIndex((cell) => cell.text === mark)
      assert.ok(marked > 0, `slide ${slide.index + 1}: "${mark}" heads a column`)
      for (const [r, row] of [head, ...body].entries()) {
        assert.equal(row.length, head.length, `slide ${slide.index + 1}, row ${r + 1}: one cell per option`)
        for (const [c, cell] of row.entries()) {
          if (c === 0 || c === marked) continue
          assert.notEqual(cell.look, row[marked].look, `slide ${slide.index + 1}, row ${r + 1}: "${mark}" looks different from column ${c + 1}`)
          assert.notEqual(cell.weight, row[marked].weight, `slide ${slide.index + 1}, row ${r + 1}: "${mark}" stands apart by more than colour`)
        }
      }
      assert.deepEqual(await table.evaluate(paintedBoxes), [], `slide ${slide.index + 1}: no cell or row is drawn as a box`)
    }
  })
}

// The boxes of the items of a list, in the slide's own pixels.
function itemBoxes(list) {
  return [...list.children].map((li) => {
    const box = li.getBoundingClientRect()
    return { text: li.innerText.trim(), left: box.left, right: box.right, top: box.top, bottom: box.bottom }
  })
}

for (const theme of THEMES) {
  test(`under ${theme}, Timeline sets its events left to right in order, none on top of another`, async () => {
    const view = browsers[theme]
    for (const slide of await slidesWith(dirs[theme], 'Timeline')) {
      const whens = [...slide.source.raw.matchAll(/when:\s*'([^']+)'/g)].map(([, when]) => when)
      assert.ok(whens.length >= 3, `slide ${slide.index + 1} has events to set in order`)
      await view.show(slide.index + 1)
      const items = await view.slide().getByRole('list', { name: 'Timeline' }).evaluate(itemBoxes)
      assert.equal(items.length, whens.length, `slide ${slide.index + 1}: one item per event`)
      items.forEach((item, i) => {
        assert.ok(item.text.startsWith(whens[i]), `slide ${slide.index + 1}: item ${i + 1} opens with its date, ${whens[i]}`)
        if (i === 0) return
        assert.ok(item.left >= items[i - 1].right, `slide ${slide.index + 1}: item ${i + 1} sits right of item ${i}, clear of it`)
      })
    }
  })
}

// The lines a Terminal shows: each line's text and rendered width.
function screenLines(screen) {
  return [...screen.querySelectorAll('[data-line]')].map((line) => ({ text: line.textContent, width: line.getBoundingClientRect().width }))
}

for (const theme of THEMES) {
  test(`under ${theme}, Terminal shows the command and its saved output line for line, in columns that stay aligned`, async () => {
    const view = browsers[theme]
    for (const slide of await slidesWith(dirs[theme], 'Terminal')) {
      const command = /\scommand="([^"]+)"/.exec(slide.source.raw)?.[1]
      const output = /:output="\[([\s\S]*?)\]"/.exec(slide.source.raw)?.[1]
      assert.ok(command && output, `slide ${slide.index + 1} gives a command and its output`)
      const expected = [...output.matchAll(/'((?:[^'\\]|\\.)*)'/g)].map(([, line]) => line)
      await view.show(slide.index + 1)
      const terminal = view.slide().getByRole('figure', { name: 'Terminal' })
      const lines = await terminal.evaluate(screenLines)
      assert.deepEqual(lines.map((line) => line.text), [`$ ${command}`, ...expected], `slide ${slide.index + 1}: the command, then the output exactly as saved`)
      const perChar = lines.filter((line) => line.text.length).map((line) => line.width / line.text.length)
      for (const [i, width] of perChar.entries()) {
        assert.ok(Math.abs(width - perChar[0]) < 0.05, `slide ${slide.index + 1}: line ${i + 1} is set in the same fixed-width characters as the first`)
      }
    }
  })
}

for (const theme of THEMES) {
  test(`under ${theme}, the takeaways layout closes the Presentation with every point on screen at once, larger than body text`, async () => {
    const { slides } = await loadSlides(dirs[theme])
    const closing = await slidesWith(dirs[theme], 'takeaways')
    assert.deepEqual(closing.map((slide) => slide.index), [slides.length - 1], 'the takeaways slide is the last one, the one left up during questions')
    const view = browsers[theme]
    const content = slides.find((slide) => !slide.frontmatter.layout && /^[A-Z][^\n<]+$/m.test(slide.content.replace(/^#.*$/m, '')))
    await view.show(content.index + 1)
    const body = await view.slide().locator('p').first().evaluate((p) => parseFloat(getComputedStyle(p).fontSize))

    const [slide] = closing
    await view.show(slide.index + 1)
    assert.equal(await view.page.evaluate(() => window.__slidev__.nav.clicksTotal), 0, 'nothing waits for a click: every point is there when the slide arrives')
    await assert.doesNotReject(view.slide().getByRole('heading', { level: 1 }).waitFor({ timeout: 2000 }), 'the slide has its title')
    const points = await view.slide().getByRole('listitem').evaluateAll((lis) => lis.map((li) => ({
      text: li.innerText.trim(),
      size: parseFloat(getComputedStyle(li).fontSize),
      visible: li.checkVisibility({ opacityProperty: true }),
    })))
    assert.ok(points.length >= 2, 'the slide lists its points')
    for (const point of points) {
      assert.ok(point.visible, `"${point.text}" is on screen`)
      assert.ok(point.size > body, `"${point.text}" (${point.size} px) is larger than body text (${body} px)`)
    }
    const markers = await view.slide().locator('ol').evaluateAll((lists) => lists.map((ol) => getComputedStyle(ol).listStyleType))
    for (const marker of markers) assert.notEqual(marker, 'none', 'a numbered list shows its numbers')

    // What follows `::link::` sits beside the points, under the title, so the
    // title keeps the slide's full width.
    const boxes = await view.slide().evaluate((page) => {
      const box = (el) => el?.getBoundingClientRect()
      const link = [...page.querySelectorAll('a, svg')].find((el) => !el.closest('h1, li') && !el.closest('.slide-footer'))
      return { title: box(page.querySelector('h1')), link: box(link), list: box(page.querySelector('ol, ul')) }
    })
    if (boxes.link) {
      assert.ok(boxes.link.top >= boxes.title.bottom, 'the link sits under the title, not beside it')
      assert.ok(boxes.title.right > boxes.link.left, 'the title spans the width above the link too')
      assert.ok(boxes.link.left >= boxes.list.right, 'the link sits beside the points')
    }
  })
}

// Reads a QR code from a PNG of it, in the page, with the decoder loaded
// there. Like many phone readers, it does not try the code inverted (light
// modules on dark), so a code drawn in the slide's own colours on a dark
// slide does not pass.
async function decodeQr(page, png) {
  return page.evaluate(async (b64) => {
    const image = new Image()
    image.src = `data:image/png;base64,${b64}`
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = image.width
    canvas.height = image.height
    const context = canvas.getContext('2d')
    context.drawImage(image, 0, 0)
    const { data } = context.getImageData(0, 0, canvas.width, canvas.height)
    return window.jsQR(data, canvas.width, canvas.height, { inversionAttempts: 'dontInvert' })?.data ?? null
  }, png.toString('base64'))
}

for (const theme of THEMES) {
  test(`under ${theme}, QrLink shows a code a reader decodes to its address, and the address as a link, with no request off this machine`, async () => {
    const view = browsers[theme]
    for (const slide of await slidesWith(dirs[theme], 'QrLink')) {
      const url = /<QrLink[^>]*\surl="([^"]+)"/.exec(slide.source.raw)?.[1]
      assert.ok(url, `slide ${slide.index + 1} gives QrLink its address`)
      const offline = []
      const record = (request) => { if (!/^(https?|wss?):\/\/(localhost|127\.0\.0\.1)[:/]/.test(request.url()) && !/^(data|blob):/.test(request.url())) offline.push(request.url()) }
      view.page.on('request', record)
      try {
        await view.show(slide.index + 1)
      } finally {
        view.page.off('request', record)
      }
      assert.deepEqual(offline, [], `slide ${slide.index + 1}: nothing is fetched from off this machine`)

      const code = view.slide().getByRole('img', { name: `QR code for ${url}` })
      await view.page.addScriptTag({ path: join(decoder, 'node_modules/jsqr/dist/jsQR.js') })
      assert.equal(await decodeQr(view.page, await code.screenshot()), url, `slide ${slide.index + 1}: the code reads as the address`)

      const link = view.slide().getByRole('link')
      assert.equal(await link.count(), 1, `slide ${slide.index + 1}: the address is shown as one link`)
      assert.equal(await link.getAttribute('href'), url, `slide ${slide.index + 1}: the link goes to the address`)
      const text = (await link.innerText()).replace(/\s+/g, '')
      assert.ok(text.length > 0 && url.endsWith(text), `slide ${slide.index + 1}: the link reads as the address, "${text}"`)
    }
  })
}
