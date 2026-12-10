/**
 * Tema renklerinin WCAG 2.1 kontrast oranlarını hesaplar.
 *
 * ÖNEMLİ: İlk sürüm yalnızca düz renk çiftlerine bakıyordu ve gerçek arayüzü
 * yanlış onaylıyordu. Arayüzde `opacity-*` ve `bg-surface/85 + backdrop-blur`
 * kullanıldığı için ekranda görünen renk, token'ın kendisi DEĞİL, arka planla
 * karışmış halidir. Lighthouse 5 öğede 2.78-4.19:1 ölçtü; bu test 12/12 "geçti"
 * diyordu. Artık alfa kompozisyonu modelleniyor.
 *
 * Arayüzde metin 9-13 px (küçük metin) → AA eşiği 4.5:1.
 */

const C = {
  bg: '#070d17',
  surface: '#0c1524',
  surface2: '#111d30',
  text: '#c9d6e6',
  textDim: '#7d8fa8',
  textStrong: '#eaf2fb',
  accent: '#2fd4c4',
  accentSoft: '#0d2c37',
  warn: '#f5b44a',
  danger: '#ef5f6b',
  ok: '#58d68d',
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
  const a = luminance(fg)
  const b = luminance(bg)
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
 * [etiket, ön plan, ön plan alfası, arka plan, arka plan alfası, nerede]
 *
 * Arka plan alfası < 1 ise arka plan, sayfanın en alt zemini (bg) üstüne bindirilir.
 * Bu, `bg-surface/85` gibi yarı saydam panelleri modeller.
 */
const pairs = [
  ['text / bg', C.text, 1, C.bg, 1, 'gövde metni'],
  ['text / surface', C.text, 1, C.surface, 1, 'panel metni'],
  ['text-strong / surface', C.textStrong, 1, C.surface, 1, 'başlık metni'],
  ['text-dim / bg', C.textDim, 1, C.bg, 1, 'sol alt imleç'],
  ['text-dim / surface', C.textDim, 1, C.surface, 1, 'panel etiketleri'],
  ['text-dim / surface-2', C.textDim, 1, C.surface2, 1, 'ikincil satırlar'],
  ['text-dim / surface@85', C.textDim, 1, C.surface, 0.85, 'yarı saydam panel (gerçek)'],
  ['accent / surface', C.accent, 1, C.surface, 1, 'vurgu metni'],
  ['accent / accent-soft', C.accent, 1, C.accentSoft, 1, 'seçili katman'],
  ['warn / surface-2', C.warn, 1, C.surface2, 1, 'ERİŞİLEMİYOR rozeti'],
  ['danger / surface', C.danger, 1, C.surface, 1, 'hata metni'],
  ['ok / surface', C.ok, 1, C.surface, 1, 'çevrimiçi durumu'],
  ['text / accent-soft', C.text, 1, C.accentSoft, 1, 'seçili satır metni'],
]

/**
 * Regresyon testleri: bu kombinasyonlar Lighthouse'ta BAŞARISIZ olmuştu.
 * Hepsi düzeltildi; tekrar bozulursa test kırılsın.
 */
const regressions = [
  ['(eski) API sürümü opacity-60', C.textDim, 0.6, C.surface, 1],
  ['(eski) uçuş satırı opacity-60', C.textDim, 0.6, C.surface, 1],
  ['(eski) bbox notu text-dim/80', C.textDim, 0.8, C.surface, 1],
]

const AA_SMALL = 4.5
let fail = 0

/** Arka planı (gerekirse alfalı) en alt zemin üstüne bindirip hex döndürür. */
const effectiveBackground = (bg, bgA) => (bgA === 1 ? bg : hexOf(over(bg, bgA, C.bg)))

console.log('WCAG kontrast denitimi — alfa kompozisyonlu (eşik 4.5:1)\n')
for (const [label, fg, fgA, bg, bgA, where] of pairs) {
  const bgHex = effectiveBackground(bg, bgA)
  const fgHex = fgA === 1 ? fg : hexOf(over(fg, fgA, bgHex))
  const r = ratio(rgb(fgHex), rgb(bgHex))
  const pass = r >= AA_SMALL
  if (!pass) fail++
  console.log(
    `${pass ? 'GEÇTİ ' : 'KALDI '} ${label.padEnd(24)} ${r.toFixed(2).padStart(5)}:1   ${where}`,
  )
}

console.log(`\n${pairs.length - fail}/${pairs.length} çift AA eşiğini geçiyor.`)

// Regresyon: eski hatalı durumlar GERÇEKTEN eşiğin altında olmalı.
// (Yani test, sorunu yakalayabildiğini kanıtlar.)
console.log('\nRegresyon kontrolü — eski hatalar hâlâ eşik altında mı?')
let regFail = 0
for (const [label, fg, fgA, bg, bgA] of regressions) {
  const bgHex = effectiveBackground(bg, bgA)
  const fgHex = hexOf(over(fg, fgA, bgHex))
  const r = ratio(rgb(fgHex), rgb(bgHex))
  const caught = r < AA_SMALL
  if (!caught) regFail++
  console.log(`${caught ? 'YAKALANDI' : 'KAÇIRDI  '} ${label.padEnd(34)} ${r.toFixed(2)}:1`)
}

if (regFail > 0) {
  console.error('\nHATA: test bilinen bir kontrast ihlalini yakalayamıyor.')
  fail += regFail
}

process.exit(fail === 0 ? 0 : 1)
