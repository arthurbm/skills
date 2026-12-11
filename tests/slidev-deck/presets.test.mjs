// Seam 1, for the looks a Presentation can start from. A Preset is a token
// file: the bare one is the template's own `styles/tokens.css`, the others sit
// in the skill's `presets/` folder. Each is read as the file an agent copies
// over `styles/tokens.css`, then the sample Presentation is measured under it.

import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { after, before, test } from 'node:test'

import { assemble, install, listPresets, measure, readPreset, removeDir, sampleDir, sh, templateDir, usePreset } from './support.mjs'

const SETTINGS = ['in a room', 'on a call', 'read alone']

// Text and the background it sits on, by token. Every pairing must reach the
// contrast normal text needs (WCAG AA), whatever size the text is set at.
const PAIRINGS = [
  ...['--color-text', '--color-text-muted', '--color-accent'].map((text) => [text, '--color-background']),
  ...['--color-code-text', '--color-code-comment', '--color-code-keyword', '--color-code-string', '--color-code-number', '--color-code-function']
    .map((text) => [text, '--color-code-background']),
]
const CONTRAST = 4.5

const presets = await listPresets()

test('the bare Preset and at least the dark stage Preset exist', () => {
  assert.ok(presets.includes('bare'))
  assert.ok(presets.includes('dark-stage'))
})

test('every Preset sets the same tokens as the bare one, and nothing else', async () => {
  const bare = await readPreset('bare')
  for (const name of presets) {
    const preset = await readPreset(name)
    assert.deepEqual(preset.rest, '', `${name}: only font imports and one :root block of tokens`)
    assert.deepEqual(Object.keys(preset.tokens).toSorted(), Object.keys(bare.tokens).toSorted(), `${name}: the bare Preset's tokens`)
  }
})

test('every Preset states the Setting it suits', async () => {
  for (const name of presets) {
    const { suits } = await readPreset(name)
    assert.ok(suits, `${name} has a "Suits:" line in its header`)
    assert.ok(SETTINGS.some((setting) => suits.includes(setting)), `${name} names a Setting: "${suits}"`)
  }
})

test('every text and background pairing in every Preset meets the contrast threshold', async () => {
  for (const name of presets) {
    const { tokens } = await readPreset(name)
    for (const [text, background] of PAIRINGS) {
      const ratio = contrast(hex(tokens, text, name), hex(tokens, background, name))
      assert.ok(ratio >= CONTRAST, `${name}: ${text} on ${background} is ${ratio.toFixed(2)}:1`)
    }
  }
})

test('no Preset uses a cream background, a contrast serif or a terracotta accent', async () => {
  for (const name of presets) {
    const { tokens } = await readPreset(name)
    const background = hsl(hex(tokens, '--color-background', name))
    assert.ok(!(background.l > 0.85 && background.s > 0.15 && background.h >= 25 && background.h <= 65), `${name}: the background is cream`)

    for (const font of ['--font-text', '--font-title']) {
      const generic = tokens[font].split(',').at(-1).trim()
      assert.ok(['sans-serif', 'system-ui'].includes(generic) || tokens[font].startsWith('var(--font-'), `${name}: ${font} falls back to a serif`)
    }

    const accent = hsl(hex(tokens, '--color-accent', name))
    assert.ok(!(accent.h >= 5 && accent.h <= 32 && accent.s >= 0.3 && accent.s <= 0.72 && accent.l >= 0.3 && accent.l <= 0.65), `${name}: the accent is terracotta`)
  }
})

test('the bare Preset loads no font, so it needs no connection and no package', async () => {
  const { imports } = await readPreset('bare')
  assert.deepEqual(imports, [])
})

// Each Preset is applied to its own copy of the sample, as an agent applies
// one, then installed and measured once; later tests reuse the run.
const dirs = {}
const runs = {}

before(async () => {
  for (const name of presets) {
    dirs[name] = await assemble(templateDir, sampleDir)
    await install(dirs[name])
    await usePreset(dirs[name], name)
  }
})

after(() => Promise.all(Object.values(dirs).map(removeDir)))

function measured(name) {
  runs[name] ??= measure(dirs[name], ['--driver', 'agent-browser'])
  return runs[name]
}

for (const name of presets) {
  test(`the sample measures clean under the ${name} Preset`, async () => {
    const { code, report } = await measured(name)
    assert.deepEqual(report.findings, [])
    assert.equal(code, 0)
  })
}

test('the sample builds under the dark stage Preset', async () => {
  await sh('pnpm', ['run', 'build'], dirs['dark-stage'])
  await readFile(join(dirs['dark-stage'], 'dist/index.html'))
})

test('switching Preset changes only the tokens: the same slides and clicks, the same content files', async () => {
  const bare = await measured('bare')
  for (const name of presets.filter((other) => other !== 'bare')) {
    const { report } = await measured(name)
    assert.deepEqual(report.states, bare.report.states, `${name}: the same slides and clicks`)
    for (const file of ['slides.md', 'styles/index.css', 'slide-bottom.vue', 'setup/shiki.ts']) {
      const [ours, theirs] = await Promise.all([readFile(join(dirs[name], file), 'utf8'), readFile(join(dirs.bare, file), 'utf8')])
      assert.equal(ours, theirs, `${name}: ${file} is untouched`)
    }
  }
})

function hex(tokens, name, preset) {
  const value = tokens[name]
  assert.match(value ?? '', /^#[0-9a-f]{6}$/i, `${preset}: ${name} is a colour written as #rrggbb`)
  return [1, 3, 5].map((i) => parseInt(value.slice(i, i + 2), 16) / 255)
}

function contrast(a, b) {
  const luminance = (rgb) => {
    const [r, g, b] = rgb.map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

function hsl([r, g, b]) {
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2
  const d = max - min
  if (d === 0) return { h: 0, s: 0, l }
  const s = d / (1 - Math.abs(2 * l - 1))
  const h = max === r ? 60 * (((g - b) / d) % 6) : max === g ? 60 * ((b - r) / d + 2) : 60 * ((r - g) / d + 4)
  return { h: (h + 360) % 360, s, l }
}
