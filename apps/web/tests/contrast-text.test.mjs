import assert from 'node:assert/strict'
import test from 'node:test'

import { CHIP_DARK, CHIP_LIGHT, contrastText } from '../src/lib/contrast-text.ts'

test('açık zeminde koyu metin', () => {
  assert.equal(contrastText('#f5b44a'), CHIP_DARK) // sarı → siyah metin
  assert.equal(contrastText('#ffffff'), CHIP_DARK)
})

test('koyu zeminde açık metin', () => {
  assert.equal(contrastText('#64748b'), CHIP_LIGHT) // soluk gri-mavi → beyaz metin
  assert.equal(contrastText('#000000'), CHIP_LIGHT)
})

test('3 haneli hex kabul edilir', () => {
  assert.equal(contrastText('#fff'), CHIP_DARK)
  assert.equal(contrastText('#000'), CHIP_LIGHT)
})

test('seçilen metin her zaman 4.5:1 üstünde', () => {
  // Uygulamada kullanılan tüm veri renkleri
  const colors = [
    '#ef5f6b', '#f5754a', '#f5b44a', '#2fd4c4', '#f97316', '#94a3b8',
    '#ef4444', '#64748b', '#60a5fa', '#34d399', '#fbbf24', '#fb923c',
    '#a78bfa', '#22d3ee',
  ]
  for (const c of colors) {
    const text = contrastText(c)
    assert.ok(ratio(text, c) >= 4.5, `${c} → ${text} ${ratio(text, c).toFixed(2)}`)
  }
})

// test dosyasındaki bağımsız kontrast hesabı
function ratio(a, b) {
  const lum = (hex) => {
    const h = hex.replace('#', '')
    const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h
    const [r, g, bl] = [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16))
    const ch = (v) => {
      const c = v / 255
      return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
    }
    return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(bl)
  }
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}
