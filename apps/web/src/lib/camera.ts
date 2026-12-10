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

type FlyRequest = { lon: number; lat: number; height: number; duration: number }

let handlers: CameraHandlers | null = null

/**
 * Harita henüz hazır değilken gelen uçuş isteği.
 *
 * Neden gerekli: tablo görünümünden "Haritada göster"e basıldığında harita
 * yeni kuruluyor olabilir. Önceden `handlers?.flyTo()` sessizce hiçbir şey
 * yapmıyordu (harita açılıyor ama istenen noktaya gitmiyordu).
 */
let pendingFly: FlyRequest | null = null

/** GlobeView tarafından çağrılır. */
export function registerCamera(next: CameraHandlers | null): void {
  handlers = next

  // Harita hazır oldu: bekleyen uçuş isteğini şimdi uygula.
  if (next && pendingFly) {
    const req = pendingFly
    pendingFly = null
    // Bir sonraki karede uç: GlobeView'ın başlangıç kamerası (setView) önce
    // otursun, uçuş onun üzerine yazsın.
    requestAnimationFrame(() => next.flyTo(req.lon, req.lat, req.height, req.duration))
  }
}

/** Harita hazır mı? (Cesium yüklendi mi) */
export function isMapReady(): boolean {
  return handlers !== null
}

export function flyToPoint(lon: number, lat: number, height = 2_500_000, duration = 1.8): void {
  if (handlers) {
    handlers.flyTo(lon, lat, height, duration)
    return
  }
  // Harita henüz kurulmadı: isteği sakla, registerCamera gelince çalıştır.
  pendingFly = { lon, lat, height, duration }
}

export function requestRender(): void {
  handlers?.requestRender()
}
