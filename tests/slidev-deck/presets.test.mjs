import assert from 'node:assert/strict'
import { test } from 'node:test'
import { listPresets, readPreset } from './support.mjs'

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

test('the bare Preset loads no font, so it needs no connection and no package', async () => {
  const { imports } = await readPreset('bare')
  assert.deepEqual(imports, [])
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
