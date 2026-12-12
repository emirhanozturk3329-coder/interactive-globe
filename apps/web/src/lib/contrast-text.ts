/**
 * Veri rengi bir rozetin/zeminin üstüne yazılacak metnin rengini seçer.
 *
 * Neden gerekli: rozet metni tema token'ı (`text-bg`) ile yazılıyordu. Gece
 * temasında bg koyu olduğu için doğru sonuç veriyordu; gündüz temasında bg krem
 * olduğu için turuncu/teal zeminde okunmuyordu (ölçüldü: 1.49:1).
 * Metin rengi artık zemine göre türetilir, böylece rozet temadan bağımsız
 * kendi kendine yeterli olur.
 */

export const CHIP_DARK = '#0b0b0b'
export const CHIP_LIGHT = '#fbfaf7'

function toRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '')
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h
  const n = Number.parseInt(full, 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

function luminance(hex: string): number {
  const ch = (v: number) => {
    const c = v / 255
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
  }
  const [r, g, b] = toRgb(hex)
  return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b)
}

/** İki renk arasındaki WCAG kontrast oranı. */
export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

/** Verilen zemin rengi üstünde daha okunur olan metin rengini döndürür. */
export function contrastText(backgroundColor: string): string {
  return contrastRatio(CHIP_DARK, backgroundColor) >=
    contrastRatio(CHIP_LIGHT, backgroundColor)
    ? CHIP_DARK
    : CHIP_LIGHT
}
