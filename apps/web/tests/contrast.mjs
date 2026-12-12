/**
 * Tema renklerinin WCAG 2.1 kontrast oranlarını hesaplar.
 *
 * ÖNEMLİ: İlk sürüm yalnızca düz renk çiftlerine bakıyordu ve gerçek arayüzü
 * yanlış onaylıyordu. Arayüzde `opacity-*` ve `bg-surface/85 + backdrop-blur`
 * kullanıldığı için ekranda görünen renk, token'ın kendisi DEĞİL, arka planla
 * karışmış halidir. Lighthouse 5 öğede 2.78-4.19:1 ölçtü; bu test 12/12 "geçti"
 * diyordu. Artık alfa kompozisyonu modelleniyor.
 *
 * Palet artık bu dosyada KOPYALANMAZ: `src/index.css` okunur. Böylece tek
 * kaynak CSS'tir ve tema değişince test kendiliğinden izler. İki tema
 * (gece = `@theme`, gündüz = `[data-theme='day']`) ayrı ayrı sınanır.
 *
 * Arayüzde metin 9-13 px (küçük metin) → AA eşiği 4.5:1.
 */

import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const css = readFileSync(join(here, '..', 'src', 'index.css'), 'utf8')

/** Bir CSS metninden --color-* değerlerini çıkarır. */
function readPalette(block) {
  const out = {}
  for (const m of block.matchAll(/--color-([\w-]+):\s*(#[0-9a-fA-F]{3,8})/g)) {
    out[m[1]] = m[2]
  }
  return out
}

const PALETTES = {
  gece: readPalette(css.slice(css.indexOf('@theme'), css.indexOf('[data-theme'))),
  gunduz: readPalette(css.slice(css.indexOf("[data-theme='day']"))),
}

const rgb = (hex) => {
  const h = hex.replace('#', '')
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16))
}

const srgb = (channel) => {
  const c = channel / 255
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
}

const luminance = (c) => 0.2126 * srgb(c[0]) + 0.7152 * srgb(c[1]) + 0.0722 * srgb(c[2])

const ratio = (fg, bg) => {
  const a = luminance(rgb(typeof fg === 'string' ? fg : hexOf(fg)))
  const b = luminance(rgb(typeof bg === 'string' ? bg : hexOf(bg)))
  const [hi, lo] = a > b ? [a, b] : [b, a]
  return (hi + 0.05) / (lo + 0.05)
}

/** fg rengini `alpha` ile bg üstüne bindirir (ekranda görünen gerçek renk). */
const over = (fg, alpha, bg) => {
  const f = rgb(fg)
  const b = rgb(bg)
  return f.map((c, i) => Math.round(c * alpha + b[i] * (1 - alpha)))
}

const hexOf = (c) => '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('')

/**
 * [etiket, ön plan token'ı, arka plan token'ı, nerede]
 * Her iki tema için aynı çiftler çalışır.
 */
const pairDefs = [
  ['text / bg', 'text', 'bg', 'gövde metni'],
  ['text / surface', 'text', 'surface', 'panel metni'],
  ['text-strong / surface', 'text-strong', 'surface', 'başlık metni'],
  ['text-dim / bg', 'text-dim', 'bg', 'sol alt imleç'],
  ['text-dim / surface', 'text-dim', 'surface', 'panel etiketleri'],
  ['text-dim / surface-2', 'text-dim', 'surface-2', 'ikincil satırlar'],
  ['accent / surface', 'accent', 'surface', 'vurgu metni'],
  ['accent / accent-soft', 'accent', 'accent-soft', 'seçili katman'],
  ['warn / surface-2', 'warn', 'surface-2', 'ERİŞİLEMİYOR rozeti'],
  ['danger / surface', 'danger', 'surface', 'hata metni'],
  ['danger / surface-2', 'danger', 'surface-2', 'hover: buton metni (PushSettings)'],
  ['ok / surface', 'ok', 'surface', 'çevrimiçi durumu'],
  ['text / accent-soft', 'text', 'accent-soft', 'seçili satır metni'],
  ['data-muted / surface', 'data-muted', 'surface', 'soluk veri etiketi'],
]

/**
 * Ton üstünde metin çiftleri (`bg-x/20 text-x` deseni).
 * Bu desen rozetlerde ve uyarı toast'unda kullanılıyor; alfa kompozisyonu
 * yüzünden düz çift listesi bunları yakalamıyordu.
 */
const tintPairs = [
  ['ok / ok@20', 'ok', 'ok', 'abone rozeti (PushSettings)'],
  ['danger / danger@20', 'danger', 'danger', 'uyarı toast (WatchlistAlerts)'],
]

/**
 * Regresyon testleri: bu kombinasyonlar Lighthouse'ta BAŞARISIZ olmuştu.
 * Hepsi düzeltildi; tekrar bozulursa test kırılsın.
 * Bilerek sabit hex: geçmişteki hatalı paleti temsil ediyor, CSS'ten okunmaz.
 */
const OLD = {
  bg: '#070d17',
  surface: '#0c1524',
  textDim: '#7d8fa8',
}

const regressions = [
  ['(eski) API sürümü opacity-60', OLD.textDim, 0.6, OLD.surface],
  ['(eski) uçuş satırı opacity-60', OLD.textDim, 0.6, OLD.surface],
  ['(eski) bbox notu text-dim/80', OLD.textDim, 0.8, OLD.surface],
]

const AA_SMALL = 4.5
let fail = 0
let total = 0

console.log('WCAG kontrast denetimi — alfa kompozisyonlu (eşik 4.5:1)')
console.log('Kaynak: src/index.css (gece = @theme, gündüz = [data-theme=day])')

for (const [themeName, p] of Object.entries(PALETTES)) {
  console.log(`\n--- ${themeName} ---`)

  for (const [label, fgKey, bgKey, where] of pairDefs) {
    total++
    const r = ratio(p[fgKey], p[bgKey])
    const pass = r >= AA_SMALL
    if (!pass) fail++
    console.log(
      `${pass ? 'GEÇTİ ' : 'KALDI '} ${label.padEnd(24)} ${r.toFixed(2).padStart(5)}:1   ${where}`,
    )
  }

  // Yarı saydam panel: gerçek görünen renk, bg üstüne bindirilmiş hâlidir.
  total++
  const panelBg = hexOf(over(p['surface'], 0.85, p['bg']))
  const panelFg = hexOf(over(p['text-dim'], 1, panelBg))
  const panelRatio = ratio(panelFg, panelBg)
  const panelPass = panelRatio >= AA_SMALL
  if (!panelPass) fail++
  console.log(
    `${panelPass ? 'GEÇTİ ' : 'KALDI '} ${'text-dim / surface@85'.padEnd(24)} ${panelRatio
      .toFixed(2)
      .padStart(5)}:1   yarı saydam panel (gerçek)`,
  )

  // Ton üstünde metin: zemin, rengin kendisinin %20'si + surface.
  for (const [label, fgKey, tintKey, where] of tintPairs) {
    total++
    const tintBg = hexOf(over(p[tintKey], 0.2, p['surface']))
    const r = ratio(p[fgKey], tintBg)
    const pass = r >= AA_SMALL
    if (!pass) fail++
    console.log(
      `${pass ? 'GEÇTİ ' : 'KALDI '} ${label.padEnd(24)} ${r.toFixed(2).padStart(5)}:1   ${where}`,
    )
  }
}

console.log(`\n${total - fail}/${total} çift AA eşiğini geçiyor.`)

// Regresyon: eski hatalı durumlar GERÇEKTEN eşiğin altında olmalı.
// (Yani test, sorunu yakalayabildiğini kanıtlar.)
console.log('\nRegresyon kontrolü — eski hatalar hâlâ eşik altında mı?')
let regFail = 0
for (const [label, fg, fgA, bg] of regressions) {
  const fgHex = hexOf(over(fg, fgA, bg))
  const r = ratio(fgHex, bg)
  const caught = r < AA_SMALL
  if (!caught) regFail++
  console.log(`${caught ? 'YAKALANDI' : 'KAÇIRDI  '} ${label.padEnd(34)} ${r.toFixed(2)}:1`)
}

if (regFail > 0) {
  console.error('\nHATA: test bilinen bir kontrast ihlalini yakalayamıyor.')
  fail += regFail
}

process.exit(fail === 0 ? 0 : 1)
