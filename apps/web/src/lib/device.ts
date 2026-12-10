/**
 * Başlangıç görünümü seçimi — saf fonksiyon.
 *
 * Neden gerekli: mobil Lighthouse ölçümünde ana iş parçacığı **20,1 s** meşgul
 * çıktı; sebep Cesium'un 4,2 MB JS'ini ayrıştırıp çalıştırmak (CPU 4× yavaş).
 * Arayüz iskeleti 1,2 s'de hazır oluyor ama LCP 8,4 s'ye çıkıyor.
 *
 * Cesium hiç yüklenmezse kullanıcı veriye 1,2 s'de ulaşır; 3D tek dokunuş
 * uzakta kalır (üst çubuktaki HARİTA düğmesi).
 *
 * Karar "3D'yi kaldır" değil, "yavaş cihazda veri önce gelir".
 */

export type DeviceHints = {
  /** Ekran genişliği (px). */
  width: number
  /** Çekirdek sayısı (navigator.hardwareConcurrency), bilinmiyorsa undefined. */
  cores?: number
  /** navigator.connection.saveData */
  saveData?: boolean
  /** navigator.connection.effectiveType: 'slow-2g' | '2g' | '3g' | '4g' */
  effectiveType?: string
  /** matchMedia('(prefers-reduced-data: reduce)') */
  prefersReducedData?: boolean
}

/** Bu genişliğin altı "mobil" sayılır. */
export const MOBILE_MAX_WIDTH = 900
/** Bu çekirdek sayısının altı "zayıf cihaz" sayılır. */
export const WEAK_CORE_COUNT = 4

/**
 * Yavaş/zayıf cihaz mı? Yavaş cihazda başlangıç görünümü tablo olur.
 *
 * Kriterler (biri yeterli):
 *  - küçük ekran (< 900 px)
 *  - az çekirdek (< 4)
 *  - tasarruf modu (saveData / prefers-reduced-data)
 *  - yavaş bağlantı (2g / slow-2g / 3g)
 */
export function isLowEndDevice(h: DeviceHints): boolean {
  if (h.width < MOBILE_MAX_WIDTH) return true
  if (typeof h.cores === 'number' && h.cores > 0 && h.cores < WEAK_CORE_COUNT) return true
  if (h.saveData) return true
  if (h.prefersReducedData) return true
  if (h.effectiveType && /^(slow-)?[23]g$/.test(h.effectiveType)) return true
  return false
}

/** Başlangıç görünümü: zayıf cihazda tablo, aksi halde harita. */
export function initialView(h: DeviceHints): 'map' | 'table' {
  return isLowEndDevice(h) ? 'table' : 'map'
}

/**
 * Yan panellerin bu genişlikte açık başlaması güvenli mi?
 *
 * Paneller 208 px (sol) + 256 px (sağ) = 464 px yer kaplıyor. Haritaya en az
 * ~300 px kalmalı. Ölçüldü: 504 px ekranda paneller açıkken Cesium canvas'ı
 * **40 px** kalıyor ve sahne HİÇ render etmiyor (uçuş da bu yüzden çalışmıyordu).
 */
export const PANELS_MIN_WIDTH = 900

export function defaultPanelsOpen(width: number): boolean {
  return width >= PANELS_MIN_WIDTH
}

/** Tarayıcıdan ipuçlarını toplar (SSR/test güvenli). */
export function readDeviceHints(): DeviceHints {
  if (typeof navigator === 'undefined' || typeof window === 'undefined') {
    return { width: 1440 }
  }

  const nav = navigator as Navigator & {
    connection?: { saveData?: boolean; effectiveType?: string }
    deviceMemory?: number
  }

  return {
    width: window.innerWidth,
    cores: typeof nav.hardwareConcurrency === 'number' ? nav.hardwareConcurrency : undefined,
    saveData: nav.connection?.saveData,
    effectiveType: nav.connection?.effectiveType,
    prefersReducedData:
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-data: reduce)').matches
        : undefined,
  }
}
