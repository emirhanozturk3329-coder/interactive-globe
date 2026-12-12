import { create } from 'zustand'
import { persist } from 'zustand/middleware'

import type { Earthquake, FireEvent, OutageEvent } from '../services/api'
import { PANELS_MIN_WIDTH, defaultPanelsOpen, initialView, readDeviceHints } from '../lib/device'
import type { Theme } from '../lib/quake-color'

export type { Theme }

export type BasemapId = 'street' | 'satellite' | 'sentinel' | 'dark'

/**
 * Altlık başına ZORUNLU atıf metni.
 *
 * Neden burada: Cesium'un kredi sistemi metni kendi render döngüsünde yazıp
 * temizliyor (ölçüldü: `creditContainer.textContent` boşalıyor). Atıf yasal
 * zorunluluk olduğu için DOM'a güvenmek yerine, seçili altlığa göre metni
 * doğrudan biz yazıyoruz.
 *
 * Kaynaklar:
 *  - Esri World Imagery : Esri, Maxar, Earthstar Geographics
 *  - Sentinel-2 cloudless 2024 : EOX IT Services, CC BY-NC-SA 4.0
 *  - Esri Dark Gray : Esri, HERE, Garmin, © OpenStreetMap contributors
 *  - OSM : © OpenStreetMap contributors, ODbL
 */
export const BASEMAP_ATTRIBUTION: Record<BasemapId, string> = {
  satellite: 'Esri, Maxar, Earthstar Geographics',
  sentinel: 'Sentinel-2 cloudless 2024 · EOX IT Services (CC BY-NC-SA 4.0)',
  dark: 'Esri, HERE, Garmin, © OpenStreetMap contributors',
  street: '© OpenStreetMap contributors (ODbL)',
}

/**
 * Veri görünümü.
 * - `map`   : 3D Cesium haritası (varsayılan)
 * - `table` : Erişilebilir tablo görünümü — Cesium canvas'ı ekran okuyucu ve
 *             klavye için görünmez olduğundan veriler burada HTML tablolarıyla
 *             sunulur.
 */
export type ViewMode = 'map' | 'table'

export type LayerId = 'earthquakes' | 'satellites' | 'flights' | 'fires' | 'weather' | 'outages'

/**
 * Zaman penceresi.
 * - `live`: pencere "şimdi"ye sabit, canlı yenilenir.
 * - `center`: geçmiş modda seçilen an (ms). `live` iken kullanılmaz.
 * - `spanDays`: pencerenin genişliği (gün). Merkez ± span/2.
 */
export type TimeWindow = {
  from: number
  to: number
  live: boolean
  center: number
  spanDays: number
}

const DAY = 24 * 60 * 60 * 1000

/** Zaman yolculuğu menzilinin başlangıcı: 1 Ocak 1970. */
export const HISTORY_START = Date.UTC(1970, 0, 1)

/** Geçmiş pencerede uydu yörüngesi güvenilir sayılan mesafe (TLE epoch'u bugüne ait). */
export const SATELLITE_MAX_AGE_DAYS = 30

export const SPAN_PRESETS = [
  { days: 1, key: 'span24h' },
  { days: 7, key: 'span7d' },
  { days: 30, key: 'span30d' },
  { days: 365, key: 'span1y' },
] as const

/** Merkez + genişlikten pencere üretir. */
export function windowFromCenter(center: number, spanDays: number, live = false): TimeWindow {
  const half = (spanDays * DAY) / 2
  return {
    from: Math.round(center - half),
    to: Math.round(center + half),
    live,
    center,
    spanDays,
  }
}

/** "Şimdi" penceresi. */
export function liveWindow(spanDays = 1): TimeWindow {
  const now = Date.now()
  return { from: now - spanDays * DAY, to: now, live: true, center: now, spanDays }
}

/** Haritada/havuzda seçili olan deprem. */
export type SelectedQuake = Earthquake | null

export type AppState = {
  basemap: BasemapId
  /**
   * Görsel tema. Varsayılan gece; kullanıcı üst çubuktan değiştirebilir.
   * DOM'a yansıması `<html data-theme>`; CSS paleti index.css'te tanımlı.
   */
  theme: Theme
  view: ViewMode
  /**
   * Kullanıcı görünümü AÇIKÇA değiştirdi mi?
   * false ise her açılışta cihaza uygun varsayılan uygulanır
   * (telefonda tablo, masaüstünde harita). Böylece telefonda otomatik
   * tabloya düşen bir kullanıcı masaüstünde harita görür.
   */
  viewUserSet: boolean
  layers: Record<LayerId, boolean>
  timeWindow: TimeWindow
  ui: { leftPanel: boolean; rightPanel: boolean }
  selectedQuake: SelectedQuake
  selectedFire: FireEvent | null
  selectedOutage: OutageEvent | null

  setBasemap: (basemap: BasemapId) => void
  setTheme: (theme: Theme) => void
  setView: (view: ViewMode) => void
  toggleView: () => void
  toggleLayer: (layer: LayerId) => void
  setTimeWindow: (window: Partial<TimeWindow>) => void
  /** Geçmişte bir ana git (canlı moddan çıkar). */
  travelTo: (center: number) => void
  /** Pencerenin genişliğini değiştir; canlı moddaysa "şimdi"ye göre yeniden hesaplanır. */
  setSpan: (spanDays: number) => void
  /** Canlı moda dön. */
  goLive: () => void
  togglePanel: (panel: 'leftPanel' | 'rightPanel') => void
  setSelectedQuake: (quake: SelectedQuake) => void
  setSelectedFire: (fire: FireEvent | null) => void
  setSelectedOutage: (outage: OutageEvent | null) => void
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      // Varsayilan: sokak (OSM). Uydu (Esri) karolari daha agir; kullanici isterse secer.
      basemap: 'street',
      // Varsayılan gece (kullanıcı kararı).
      theme: 'night',
      // Yavas/zayif cihazda tablo ile basla: Cesium'un 4.2 MB JS'i ana is parcacigini
      // ~20 sn mesgul ediyor (mobil olcum). 3D tek dokunus uzakta (ust cubuk HARITA).
      view: initialView(readDeviceHints()),
      viewUserSet: false,
      layers: {
        earthquakes: true,
        satellites: true,
        flights: false,
        fires: false,
        weather: false,
        outages: false,
      },
      timeWindow: liveWindow(1),
      ui: {
        // Dar ekranda paneller kapalı başlar: 208+256 px panel, haritaya yer
        // bırakmıyordu (ölçüldü: 504 px ekranda canvas 40 px kalıyor ve Cesium
        // hiç render etmiyordu).
        leftPanel: defaultPanelsOpen(readDeviceHints().width),
        rightPanel: defaultPanelsOpen(readDeviceHints().width),
      },
      selectedQuake: null,
      selectedFire: null,
      selectedOutage: null,

      setBasemap: (basemap) => set({ basemap }),
      setTheme: (theme) => set({ theme }),
      setView: (view) => set({ view, viewUserSet: true }),
      toggleView: () =>
        set((state) => ({
          view: state.view === 'map' ? 'table' : 'map',
          viewUserSet: true,
        })),
      toggleLayer: (layer) =>
        set((state) => ({ layers: { ...state.layers, [layer]: !state.layers[layer] } })),
      setTimeWindow: (window) =>
        set((state) => ({ timeWindow: { ...state.timeWindow, ...window } })),

      travelTo: (center) => {
        const { spanDays } = get().timeWindow
        const clamped = Math.min(center, Date.now())
        // Zaman değişince seçili deprem artık pencerede olmayabilir.
        set({ timeWindow: windowFromCenter(clamped, spanDays, false), selectedQuake: null })
      },

      setSpan: (spanDays) => {
        const { live, center } = get().timeWindow
        set({ timeWindow: windowFromCenter(live ? Date.now() : center, spanDays, live) })
      },

      goLive: () => set({ timeWindow: liveWindow(get().timeWindow.spanDays), selectedQuake: null }),

      togglePanel: (panel) =>
        set((state) => {
          const next = !state.ui[panel]

          // Dar ekranda AKORDEON: iki panel birlikte açılırsa (208+256 px)
          // haritaya 40 px kalıyor ve Cesium hiç render etmiyor (ölçüldü).
          // Bu yüzden dar ekranda birini açmak diğerini kapatır.
          const narrow = readDeviceHints().width < PANELS_MIN_WIDTH
          if (narrow && next) {
            const other = panel === 'leftPanel' ? 'rightPanel' : 'leftPanel'
            return { ui: { ...state.ui, [panel]: true, [other]: false } }
          }

          return { ui: { ...state.ui, [panel]: next } }
        }),

      // Detay kartlarından yalnızca biri aynı anda açık olsun.
      setSelectedQuake: (quake) =>
        set({ selectedQuake: quake, selectedFire: null, selectedOutage: null }),
      setSelectedFire: (fire) =>
        set({ selectedFire: fire, selectedQuake: null, selectedOutage: null }),
      setSelectedOutage: (outage) =>
        set({ selectedOutage: outage, selectedQuake: null, selectedFire: null }),
    }),
    {
      name: 'globe.state',
      // Yalnızca kalıcı olması gereken alanlar saklanır; pencere ve seçim her açılışta sıfırlanır.
      partialize: (state) => ({
        basemap: state.basemap,
        theme: state.theme,
        view: state.view,
        viewUserSet: state.viewUserSet,
        layers: state.layers,
      }),
      // Yeniden yüklerken: kullanıcı görünümü seçmediyse cihaza uygun varsayılanı uygula.
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<typeof current>
        return {
          ...current,
          ...p,
          // Bilinmeyen/eski bir değer geldiyse geceye düş (çökmek yerine).
          theme: p.theme === 'day' ? 'day' : 'night',
          view: p.viewUserSet ? (p.view ?? current.view) : initialView(readDeviceHints()),
        }
      },
    },
  ),
)
