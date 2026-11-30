import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type BasemapId = 'satellite' | 'dark' | 'street'

export type LayerId = 'earthquakes' | 'satellites' | 'flights' | 'fires' | 'weather' | 'outages'

/**
 * Zaman penceresi.
 * - `live`: pencere "ÅŸimdi"ye sabit, canlÄ± yenilenir.
 * - `center`: geÃ§miÅŸ modda seÃ§ilen an (ms). `live` iken kullanÄ±lmaz.
 * - `spanDays`: pencerenin geniÅŸliÄŸi (gÃ¼n). Merkez Â± span/2.
 */
export type TimeWindow = {
  from: number
  to: number
  live: boolean
  center: number
  spanDays: number
}

const DAY = 24 * 60 * 60 * 1000

/** Zaman yolculuÄŸu menzilinin baÅŸlangÄ±cÄ±: 1 Ocak 1970. */
export const HISTORY_START = Date.UTC(1970, 0, 1)

/** GeÃ§miÅŸ pencerede uydu yÃ¶rÃ¼ngesi gÃ¼venilir sayÄ±lan mesafe (TLE epoch'u bugÃ¼ne ait). */
export const SATELLITE_MAX_AGE_DAYS = 30

export const SPAN_PRESETS = [
  { days: 1, key: 'span24h' },
  { days: 7, key: 'span7d' },
  { days: 30, key: 'span30d' },
  { days: 365, key: 'span1y' },
] as const

/** Merkez + geniÅŸlikten pencere Ã¼retir. */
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

/** "Åimdi" penceresi. */
export function liveWindow(spanDays = 1): TimeWindow {
  const now = Date.now()
  return { from: now - spanDays * DAY, to: now, live: true, center: now, spanDays }
}

export type AppState = {
  basemap: BasemapId
  layers: Record<LayerId, boolean>
  timeWindow: TimeWindow
  ui: { leftPanel: boolean; rightPanel: boolean }

  setBasemap: (basemap: BasemapId) => void
  toggleLayer: (layer: LayerId) => void
  setTimeWindow: (window: Partial<TimeWindow>) => void
  /** GeÃ§miÅŸte bir ana git (canlÄ± moddan Ã§Ä±kar). */
  travelTo: (center: number) => void
  /** Pencerenin geniÅŸliÄŸini deÄŸiÅŸtir; canlÄ± moddaysa "ÅŸimdi"ye gÃ¶re yeniden hesaplanÄ±r. */
  setSpan: (spanDays: number) => void
  /** CanlÄ± moda dÃ¶n. */
  goLive: () => void
  togglePanel: (panel: 'leftPanel' | 'rightPanel') => void
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      basemap: 'satellite',
      layers: {
        earthquakes: true,
        satellites: true,
        flights: false,
        fires: false,
        weather: false,
        outages: false,
      },
      timeWindow: liveWindow(1),
      ui: { leftPanel: true, rightPanel: true },

      setBasemap: (basemap) => set({ basemap }),
      toggleLayer: (layer) =>
        set((state) => ({ layers: { ...state.layers, [layer]: !state.layers[layer] } })),
      setTimeWindow: (window) =>
        set((state) => ({ timeWindow: { ...state.timeWindow, ...window } })),

      travelTo: (center) => {
        const { spanDays } = get().timeWindow
        const clamped = Math.min(center, Date.now())
        set({ timeWindow: windowFromCenter(clamped, spanDays, false) })
      },

      setSpan: (spanDays) => {
        const { live, center } = get().timeWindow
        set({ timeWindow: windowFromCenter(live ? Date.now() : center, spanDays, live) })
      },

      goLive: () => set({ timeWindow: liveWindow(get().timeWindow.spanDays) }),

      togglePanel: (panel) =>
        set((state) => ({ ui: { ...state.ui, [panel]: !state.ui[panel] } })),
    }),
    {
      name: 'globe.state',
      // YalnÄ±zca kalÄ±cÄ± olmasÄ± gereken alanlar saklanÄ±r (zaman penceresi her aÃ§Ä±lÄ±ÅŸta tazelenir).
      partialize: (state) => ({ basemap: state.basemap, layers: state.layers }),
    },
  ),
)


