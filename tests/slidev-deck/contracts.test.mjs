import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { join, relative } from 'node:path'
import { test } from 'node:test'
import { assemble, kitDir, listFiles, listKit, readPreset, sampleDir, skillDir, slideText, templateDir } from './support.mjs'

const pieces = await listKit()

test('the Kit holds its pieces in the skill folder, and the template holds none of them', async () => {
  assert.ok(pieces.length > 0, 'the Kit has pieces')
  const template = await listFiles(templateDir)
  for (const piece of pieces) assert.ok(!template.includes(piece.path), `the template already holds ${piece.path}`)
})

test('a Presentation scaffolded from the template holds no Kit piece until a slide uses one', async () => {
  const scaffold = await assemble(templateDir)
  const files = await listFiles(scaffold)
  for (const piece of pieces) assert.ok(!files.includes(piece.path), `the scaffold holds ${piece.path}`)
  const { dependencies } = JSON.parse(await readFile(join(scaffold, 'package.json'), 'utf8'))
  for (const spec of pieces.flatMap((piece) => piece.needs)) {
    assert.ok(!(spec.slice(0, spec.lastIndexOf('@')) in dependencies), `the scaffold depends on ${spec}`)
  }
})

test('the sample uses every piece, and holds each one it uses', async () => {
  const dir = await assemble(templateDir, sampleDir)
  const text = await slideText(dir)
  const files = await listFiles(dir)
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

test('every motion piece says what its motion shows, and the Kit reference lists it under Motion pieces', async () => {
  assert.ok(pieces.some((piece) => piece.motion), 'the Kit has motion pieces')
  const reference = await readFile(join(skillDir, 'KIT.md'), 'utf8')
  const section = /^## Motion pieces$([\s\S]*?)^## /m.exec(reference)?.[1] ?? ''
  const headings = [...section.matchAll(/^###\s+(.+)$/gm)].map(([, heading]) => heading)
  for (const piece of pieces) {
    const listed = headings.some((heading) => heading.includes(`\`${piece.name}\``))
    assert.equal(listed, Boolean(piece.motion), `${piece.name} ${piece.motion ? 'moves but is not' : 'does not move but is'} under Motion pieces in KIT.md`)
  }
})

// The components and layouts the template ships, the footer, and every piece
// of the Kit, read as the contract in docs/adr/0001 states it: each carries its own style and uses no
// class or token that only the template defines. A variable it reads is
// Slidev's own (present under every theme), its own (declared in its file),
// or optional (given a fallback), and never one of the Preset's tokens.
test('no component or layout depends on a class or token only the template defines', async () => {
  const files = [
    ...['slide-bottom.vue', ...(await listFiles(templateDir)).filter((path) => /^(components|layouts)\/[^/]+\.vue$/.test(path))].map((path) => join(templateDir, path)),
    ...pieces.map((piece) => join(kitDir, piece.path)),
  ]
  assert.ok(files.length >= 8, 'the footer, the components, the layouts and the Kit are read')
  const stylesheets = await Promise.all((await listFiles(join(templateDir, 'styles'))).map((path) => readFile(join(templateDir, 'styles', path), 'utf8')))
  const styles = stylesheets.join('\n').replace(/\/\*[\s\S]*?\*\//g, '')
  const templateClasses = new Set([...styles.replace(/@import[^;]+;/g, '').matchAll(/\.(-?[a-z_][\w-]*)/gi)].map(([, name]) => name).filter((name) => !name.startsWith('slidev-')))
  assert.ok(templateClasses.size > 0, 'the template provides shared classes for slide authors')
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
