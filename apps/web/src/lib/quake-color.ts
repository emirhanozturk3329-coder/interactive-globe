/**
 * Deprem magnitüd → arayüz rengi. Saf fonksiyon.
 *
 * Neden iki palet: aynı hex'ler haritada (koyu altlık üstünde) doğru, ama arayüz
 * rozetlerinde/çubuklarında gündüz temasının krem zemininde okunmuyor.
 * Gece değerleri haritayla birebir aynıdır (veri kodlaması bozulmaz).
 * Gündüz değerleri aynı tonun koyulaştırılmış hâlidir; hepsi krem zeminde
 * ≥4.5:1 ölçüldü.
 */

export type Theme = 'night' | 'day'

export const QUAKE_SCALE = [
  { min: 6, night: '#ef5f6b', day: '#b5362a' },
  { min: 5, night: '#f5754a', day: '#a8461a' },
  { min: 4, night: '#f5b44a', day: '#8a5608' },
  { min: 0, night: '#2fd4c4', day: '#0d6b64' },
] as const

export function quakeColor(mag: number, theme: Theme): string {
  const step =
    QUAKE_SCALE.find((s) => mag >= s.min) ?? QUAKE_SCALE[QUAKE_SCALE.length - 1]
  return theme === 'day' ? step.day : step.night
}
