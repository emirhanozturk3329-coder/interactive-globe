import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type BasemapId = 'satellite' | 'dark' | 'street'

export type LayerId = 'earthquakes' | 'satellites' | 'flights' | 'fires' | 'weather' | 'outages'

export type TimeWindow = { from: number; to: number; live: boolean }

const DAY = 24 * 60 * 60 * 1000

export type AppState = {
  basemap: BasemapId
  layers: Record<LayerId, boolean>
  timeWindow: TimeWindow
  ui: { leftPanel: boolean; rightPanel: boolean }

  setBasemap: (basemap: BasemapId) => void
  toggleLayer: (layer: LayerId) => void
  setTimeWindow: (window: Partial<TimeWindow>) => void
  togglePanel: (panel: 'leftPanel' | 'rightPanel') => void
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      basemap: 'satellite',
      layers: {
        earthquakes: true,
        satellites: true,
        flights: false,
        fires: false,
        weather: false,
        outages: false,
      },
      timeWindow: { from: Date.now() - DAY, to: Date.now(), live: true },
      ui: { leftPanel: true, rightPanel: true },

      setBasemap: (basemap) => set({ basemap }),
      toggleLayer: (layer) =>
        set((state) => ({ layers: { ...state.layers, [layer]: !state.layers[layer] } })),
      setTimeWindow: (window) =>
        set((state) => ({ timeWindow: { ...state.timeWindow, ...window } })),
      togglePanel: (panel) =>
        set((state) => ({ ui: { ...state.ui, [panel]: !state.ui[panel] } })),
    }),
    {
      name: 'globe.state',
      // Yalnızca kalıcı olması gereken alanlar saklanır (zaman penceresi her açılışta tazelenir).
      partialize: (state) => ({ basemap: state.basemap, layers: state.layers }),
    },
  ),
)
