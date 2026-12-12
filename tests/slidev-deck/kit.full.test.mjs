// Behaviour of the installed Kit in the bare sample.
import assert from 'node:assert/strict'
import { join } from 'node:path'
import { before, test } from 'node:test'
import { loadSlides, sh, tempDir } from './support.mjs'
import { RENAMED, slidesWith, underVariants } from './sample.mjs'

const decoder = tempDir('decoder')
const { dirs, browsers } = underVariants({ rename: true, variants: ['bare'] })
before(() => sh('npm', ['install', '--no-save', '--no-audit', '--no-fund', '--prefix', decoder, 'jsqr@1.4.0'], decoder))

// Whatever inside draws a frame around itself: a border on every side, or an
// outline.
function framed(root) {
  return [root, ...root.querySelectorAll('*')].filter((el) => {
    const s = getComputedStyle(el)
    const sides = ['Top', 'Right', 'Bottom', 'Left'].filter((side) => s[`border${side}Style`] !== 'none' && parseFloat(s[`border${side}Width`]) > 0)
    return sides.length === 4 || (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0)
  }).map((el) => el.tagName)
}

test(`the Outline lists every section in order and marks the one its slide is in`, async () => {
  const { slides } = await loadSlides(dirs.bare)
  const sections = [...new Set(slides.map((slide) => slide.frontmatter.section).filter(Boolean))]
  assert.ok(sections.includes(RENAMED[1].slice('section: '.length)), 'the renamed section is in the Presentation')
  const view = browsers.bare
  for (const slide of await slidesWith(dirs.bare, 'Outline')) {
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

test(`Compare sets the options side by side in a table, the marked one apart and no card drawn`, async () => {
  const view = browsers.bare
  for (const slide of await slidesWith(dirs.bare, 'Compare')) {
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

// The boxes of the items of a list, in the slide's own pixels.
function itemBoxes(list) {
  return [...list.children].map((li) => {
    const box = li.getBoundingClientRect()
    return { text: li.innerText.trim(), left: box.left, right: box.right, top: box.top, bottom: box.bottom }
  })
}

test(`Timeline sets its events left to right in order, none on top of another`, async () => {
  const view = browsers.bare
  for (const slide of await slidesWith(dirs.bare, 'Timeline')) {
    const whens = [...slide.source.raw.matchAll(/when:\s*'([^']+)'/g)].map(([, when]) => when)
    assert.ok(whens.length >= 3, `slide ${slide.index + 1} has events to set in order`)
    await view.show(slide.index + 1)
    const timeline = view.slide().getByRole('list', { name: 'Timeline' })
    const items = await timeline.evaluate(itemBoxes)
    assert.equal(items.length, whens.length, `slide ${slide.index + 1}: one item per event`)
    items.forEach((item, i) => {
      assert.ok(item.text.startsWith(whens[i]), `slide ${slide.index + 1}: item ${i + 1} opens with its date, ${whens[i]}`)
      if (i === 0) return
      assert.ok(item.left >= items[i - 1].right, `slide ${slide.index + 1}: item ${i + 1} sits right of item ${i}, clear of it`)
    })
    const clear = await timeline.evaluate((el) => {
      el.style.width = '420px'
      el.querySelector('.timeline__when').textContent = 'December 2026'
      const range = document.createRange()
      range.selectNodeContents(el.querySelector('.timeline__when'))
      const lines = [...el.querySelectorAll('.timeline__line')].map((line) => line.getBoundingClientRect().top)
      return range.getClientRects().length >= 2 && lines.length === el.children.length
        && lines.every((top) => top === lines[0] && top > range.getBoundingClientRect().bottom)
    })
    assert.ok(clear, 'the line clears a date that wraps')
  }
})

// The lines a Terminal shows: each line's text and rendered width.
function screenLines(screen) {
  return [...screen.querySelectorAll('[data-line]')].map((line) => ({ text: line.textContent, width: line.getBoundingClientRect().width }))
}

test(`Terminal shows the command and its saved output line for line, in columns that stay aligned`, async () => {
  const view = browsers.bare
  for (const slide of await slidesWith(dirs.bare, 'Terminal')) {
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

test(`the takeaways layout closes the Presentation with every point on screen at once, larger than body text`, async () => {
  const { slides } = await loadSlides(dirs.bare)
  const closing = await slidesWith(dirs.bare, 'takeaways')
  assert.deepEqual(closing.map((slide) => slide.index), [slides.length - 1], 'the takeaways slide is the last one, the one left up during questions')
  const view = browsers.bare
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

test(`QrLink shows a code a reader decodes to its address, and the address as a link, with no request off this machine`, async () => {
  const view = browsers.bare
  for (const slide of await slidesWith(dirs.bare, 'QrLink')) {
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
