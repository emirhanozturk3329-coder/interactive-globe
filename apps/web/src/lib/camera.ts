/**
 * Kamera köprüsü (bridge) — panellerden haritaya erişim.
 *
 * ÖNEMLİ: Bu dosya BİLİNÇLİ olarak Cesium'u import ETMEZ.
 *
 * Neden: "En büyük depreme uç" gibi eylemler panellerden tetikleniyor. Panel bir
 * Cesium import etseydi, 4.7 MB'lık Cesium paketi uygulamanın tamamına bağlanır ve
 * arayüz Cesium inmeden açılamazdı. Bunun yerine GlobeView (Cesium'u zaten yükleyen
 * tek yer) buraya bir uygulama (handler) kaydeder; paneller sadece fonksiyon çağırır.
 */

export type CameraHandlers = {
  /** Kamerayı verilen noktaya uçurur. */
  flyTo: (lon: number, lat: number, heightMeters: number, durationSeconds: number) => void
  /** Sahneyi tek kare çizdirir (requestRenderMode ile gerekli). */
  requestRender: () => void
}

let handlers: CameraHandlers | null = null

/** GlobeView tarafından çağrılır. */
export function registerCamera(next: CameraHandlers | null): void {
  handlers = next
}

/** Harita hazır mı? (Cesium yüklendi mi) */
export function isMapReady(): boolean {
  return handlers !== null
}

export function flyToPoint(lon: number, lat: number, height = 2_500_000, duration = 1.8): void {
  handlers?.flyTo(lon, lat, height, duration)
}

export function requestRender(): void {
  handlers?.requestRender()
}
