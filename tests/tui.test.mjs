import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { test } from 'node:test'

const directory = new URL('../themes/tui/', import.meta.url)
const luminance = (hex) => hex.slice(1).match(/../g).map((value) => {
  const channel = parseInt(value, 16) / 255
  return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
}).reduce((sum, value, i) => sum + value * [0.2126, 0.7152, 0.0722][i], 0)

for (const file of readdirSync(directory).filter((file) => file.endsWith('.json'))) {
  const theme = JSON.parse(readFileSync(new URL(file, directory), 'utf8'))
  test(`${theme.name}: terminal colors are opaque and dark diff text stays readable`, () => {
    for (const [key, value] of Object.entries(theme.colors)) {
      assert.match(value, /^#[\da-f]{6}$/i, `${key} must not rely on terminal alpha`)
    }
    if (theme.base === 'light') return
    for (const key of ['diffAdded', 'diffRemoved', 'diffAddedDimmed', 'diffRemovedDimmed']) {
      const a = luminance(theme.colors.text), b = luminance(theme.colors[key])
      const contrast = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
      assert.ok(contrast >= 4.5, `${key} contrast ${contrast.toFixed(2)}:1`)
    }
  })
}
