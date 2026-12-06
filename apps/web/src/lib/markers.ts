/**
 * Pürüzsüz dairesel harita işaretçileri.
 *
 * Neden var: Cesium'un `point` grafiği KARE çizer ve kenarları pürüzlüdür
 * (kenar yumuşatma yok). Bu yüzden tüm katmanlar `point` yerine, canvas ile
 * üretilmiş yumuşak kenarlı bir daire sprite'ını `billboard` olarak kullanır.
 *
 * Sprite renk başına bir kez üretilir ve önbelleklenir.
 */

const SPRITE = 128
/** Çekirdek dairenin çapı (sprite pikseli); kalan alan parlama payı. */
const CORE_DIAMETER = 84

const CENTER = SPRITE / 2
const RADIUS = CORE_DIAMETER / 2

const cache = new Map<string, string>()

/** '#rrggbb' (veya '#rgb') → 'rgba(r, g, b, a)' */
function rgba(hex: string, alpha: number): string {
  const h = hex.replace('#', '')
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h
  const n = Number.parseInt(full, 16)
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`
}

/**
 * Verilen renkte dairesel işaretçi sprite'ı (data URL) döndürür.
 * @param color '#rrggbb' biçiminde CSS rengi
 */
export function circleMarker(color: string): string {
  const hit = cache.get(color)
  if (hit) return hit

  const canvas = document.createElement('canvas')
  canvas.width = SPRITE
  canvas.height = SPRITE
  const ctx = canvas.getContext('2d')!

  // 1) Dış parlama — koyu altlıkta işaretçinin kaybolmasını önler.
  const glow = ctx.createRadialGradient(CENTER, CENTER, RADIUS * 0.7, CENTER, CENTER, CENTER)
  glow.addColorStop(0, rgba(color, 0.5))
  glow.addColorStop(0.45, rgba(color, 0.2))
  glow.addColorStop(1, rgba(color, 0))
  ctx.fillStyle = glow
  ctx.beginPath()
  ctx.arc(CENTER, CENTER, CENTER, 0, Math.PI * 2)
  ctx.fill()

  // 2) Koyu dış çerçeve — AÇIK renkli altlıklarda (sokak haritası) işaretçinin
  //    kaybolmasını önler. Yalnızca beyaz halka açık zeminde görünmüyordu.
  ctx.fillStyle = 'rgba(8, 13, 23, 0.92)'
  ctx.beginPath()
  ctx.arc(CENTER, CENTER, RADIUS + 4, 0, Math.PI * 2)
  ctx.fill()

  // 3) Renkli çekirdek disk.
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.arc(CENTER, CENTER, RADIUS - 2, 0, Math.PI * 2)
  ctx.fill()

  // 4) Üst-sol parlaklık — düz daire yerine hafif hacim hissi.
  const sheen = ctx.createRadialGradient(
    CENTER - RADIUS * 0.35,
    CENTER - RADIUS * 0.35,
    RADIUS * 0.05,
    CENTER,
    CENTER,
    RADIUS,
  )
  sheen.addColorStop(0, 'rgba(255, 255, 255, 0.45)')
  sheen.addColorStop(0.55, 'rgba(255, 255, 255, 0.08)')
  sheen.addColorStop(1, 'rgba(255, 255, 255, 0)')
  ctx.fillStyle = sheen
  ctx.beginPath()
  ctx.arc(CENTER, CENTER, RADIUS - 2, 0, Math.PI * 2)
  ctx.fill()

  // 5) İnce beyaz ayrım çizgisi — renkli disk ile koyu çerçeveyi birbirinden ayırır.
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)'
  ctx.lineWidth = 2.5
  ctx.beginPath()
  ctx.arc(CENTER, CENTER, RADIUS - 3.2, 0, Math.PI * 2)
  ctx.stroke()

  const url = canvas.toDataURL('image/png')
  cache.set(color, url)
  return url
}

/**
 * İstenen görünür çap (px) → billboard width/height.
 * Sprite'ın kenarındaki parlama payı telafi edilir.
 */
export function markerSize(pixelSize: number): number {
  return Math.round((pixelSize * SPRITE) / CORE_DIAMETER)
}
