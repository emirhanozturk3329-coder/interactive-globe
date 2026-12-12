/**
 * KİLİT testi — veri renklerinin iki temada okunurluğunu sabitler.
 *
 * Neden ayrı dosya: `contrast.mjs` yalnız tema token'larına bakıyor. Deprem /
 * yangın / kesinti renkleri METİN olarak detay kartlarında kullanılıyor ve
 * gündüz temasında okunmuyordu (ölçüldü: 1.49–2.25:1). Bu test o cepheyi kilitler.
 */

import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { contrastRatio, contrastText } from '../src/lib/contrast-text.ts'
import { quakeColor } from '../src/lib/quake-color.ts'

const here = dirname(fileURLToPath(import.meta.url))
const css = readFileSync(join(here, '..', 'src', 'index.css'), 'utf8')

function readPalette(block) {
  const out = {}
  for (const m of block.matchAll(/--color-([\w-]+):\s*(#[0-9a-fA-F]{3,8})/g)) {
    out[m[1]] = m[2]
  }
  return out
}

const palettes = {
  gece: readPalette(css.slice(css.indexOf('@theme'), css.indexOf('[data-theme'))),
  gunduz: readPalette(css.slice(css.indexOf("[data-theme='day']"))),
}

for (const [name, p] of Object.entries(palettes)) {
  test(`${name}: veri rengi token'lari yuzeyde 4.5:1`, () => {
    for (const key of ['data-muted', 'data-warm', 'data-alert']) {
      const r = contrastRatio(p[key], p.surface)
      assert.ok(r >= 4.5, `${name} ${key}: ${r.toFixed(2)}`)
    }
  })
}

for (const theme of ['night', 'day']) {
  test(`${theme}: deprem rengi zemin/yuzeyde 3:1 (grafik)`, () => {
    const p = palettes[theme === 'day' ? 'gunduz' : 'gece']
    for (const mag of [6.5, 5.5, 4.5, 3.1]) {
      const c = quakeColor(mag, theme)
      assert.ok(contrastRatio(c, p.bg) >= 3, `${theme} m${mag} bg`)
      assert.ok(contrastRatio(c, p.surface) >= 3, `${theme} m${mag} surface`)
    }
  })
}

test('rozet metni tum veri renklerinde okunur', () => {
  const cols = [
    '#ef5f6b', '#f5754a', '#f5b44a', '#2fd4c4',
    '#f97316', '#94a3b8', '#ef4444', '#64748b',
  ]
  for (const c of cols) assert.ok(contrastRatio(contrastText(c), c) >= 4.5, c)
})
