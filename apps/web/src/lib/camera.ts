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

/** GlobeView tarafından çağrılır. Sadece handler'ı kaydeder. */
export function registerCamera(next: CameraHandlers | null): void {
  handlers = next
}

/**
 * Bekleyen uçuş isteğini OKUR (silmez).
 *
 * Neden peek (take değil): React StrictMode geliştirmede effect'leri iki kez
 * çalıştırır (mount → cleanup → mount). İstek ilk mount'ta silinirse, ilk
 * viewer yok edilirken uçuş kaybolur. Bu yüzden istek, uçuş GERÇEKTEN
 * başlayana kadar saklanır (bkz. clearPendingFly).
 */
export function peekPendingFly(): FlyRequest | null {
  return pendingFly
}

/** Uçuş başladığında çağrılır. */
export function clearPendingFly(): void {
  pendingFly = null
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

/**
 * Teşhis kancası (yalnızca referans tutar, veri sızdırmaz).
 *
 * Neden: "tablo → haritada göster" akışı tarayıcı otomasyonuyla test edilirken
 * bekleyen uçuş isteğinin gerçekten oluşup oluşmadığı görülemiyordu. Bu kanca
 * olmadan hata ayıklama tahmine dayanıyordu.
 */
if (typeof window !== 'undefined') {
  ;(window as unknown as Record<string, unknown>).__globeCamera = {
    flyToPoint,
    isMapReady,
    pendingFly: () => pendingFly,
    hasHandlers: () => handlers !== null,
  }
}
