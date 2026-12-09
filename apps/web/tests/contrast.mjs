/**
 * Tema renklerinin WCAG 2.1 kontrast oranlarını hesaplar.
 *
 * Arayüzde metin 9-13 px aralığında (küçük metin), bu yüzden AA eşiği 4.5:1.
 * Büyük metin eşiği (3:1) bu projede geçerli değil.
 *
 * Çiftler index.css'deki gerçek token'lardan oluşturuldu.
 */

const C = {
  bg: '#070d17',
  surface: '#0c1524',
  surface2: '#111d30',
  border: '#1c2b42',
  borderStrong: '#26395a',
  text: '#c9d6e6',
  textDim: '#7d8fa8',
  textStrong: '#eaf2fb',
  accent: '#2fd4c4',
  accentDim: '#1a8f86',
  accentSoft: '#0d2c37',
  warn: '#f5b44a',
  danger: '#ef5f6b',
  ok: '#58d68d',
}

function srgb(channel) {
  const c = channel / 255
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
}

function luminance(hex) {
  const h = hex.replace('#', '')
  const r = parseInt(h.slice(0, 2), 16)
  const g = parseInt(h.slice(2, 4), 16)
  const b = parseInt(h.slice(4, 6), 16)
  return 0.2126 * srgb(r) + 0.7152 * srgb(g) + 0.0722 * srgb(b)
}

function ratio(fg, bg) {
  const a = luminance(fg)
  const b = luminance(bg)
  const [hi, lo] = a > b ? [a, b] : [b, a]
  return (hi + 0.05) / (lo + 0.05)
}

// [etiket, ön plan, arka plan, nerede kullanılıyor]
const pairs = [
  ['text / bg', C.text, C.bg, 'gövde metni'],
  ['text / surface', C.text, C.surface, 'panel metni'],
  ['text-strong / surface', C.textStrong, C.surface, 'başlık metni'],
  ['text-dim / bg', C.textDim, C.bg, 'sol alt imleç'],
  ['text-dim / surface', C.textDim, C.surface, 'panel etiketleri'],
  ['text-dim / surface-2', C.textDim, C.surface2, 'ikincil satırlar'],
  ['accent / surface', C.accent, C.surface, 'vurgu metni'],
  ['accent / accent-soft', C.accent, C.accentSoft, 'seçili katman'],
  ['warn / surface', C.warn, C.surface, 'uyarı etiketi'],
  ['danger / surface', C.danger, C.surface, 'hata metni'],
  ['ok / surface', C.ok, C.surface, 'çevrimiçi durumu'],
  ['text / accent-soft', C.text, C.accentSoft, 'seçili satır metni'],
]

const AA_SMALL = 4.5
let fail = 0

console.log('WCAG kontrast denetimi (küçük metin eşiği 4.5:1)\n')
for (const [label, fg, bg, where] of pairs) {
  const r = ratio(fg, bg)
  const pass = r >= AA_SMALL
  if (!pass) fail++
  console.log(
    `${pass ? 'GEÇTİ ' : 'KALDI '} ${label.padEnd(24)} ${r.toFixed(2).padStart(5)}:1   ${where}`,
  )
}

console.log(`\n${pairs.length - fail}/${pairs.length} çift AA eşiğini geçiyor.`)
process.exit(fail === 0 ? 0 : 1)
