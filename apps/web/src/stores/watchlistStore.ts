import { create } from 'zustand'
import { persist } from 'zustand/middleware'

import {
  newRuleId,
  type RegionId,
  type SeenMap,
  type WatchRule,
} from '../lib/watchlist'

type WatchlistState = {
  rules: WatchRule[]
  /** Kural başına "bildirimi görülmüş" deprem kimlikleri (tekrar uyarı olmasın). */
  seen: SeenMap

  addRule: (region: RegionId, minMag: number) => void
  removeRule: (id: string) => void
  toggleRule: (id: string) => void
  setRuleMagnitude: (id: string, minMag: number) => void
  /** Değerlendirme sonrası güncellenmiş "görüldü" haritasını yazar. */
  setSeen: (seen: SeenMap) => void
  clearAll: () => void
}

export const useWatchlistStore = create<WatchlistState>()(
  persist(
    (set) => ({
      rules: [],
      seen: {},

      addRule: (region, minMag) =>
        set((state) => ({
          rules: [
            ...state.rules,
            { id: newRuleId(), region, minMag, enabled: true, createdAt: Date.now() },
          ],
        })),

      removeRule: (id) =>
        set((state) => {
          const seen = { ...state.seen }
          delete seen[id]
          return { rules: state.rules.filter((r) => r.id !== id), seen }
        }),

      toggleRule: (id) =>
        set((state) => ({
          rules: state.rules.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r)),
        })),

      setRuleMagnitude: (id, minMag) =>
        set((state) => ({
          rules: state.rules.map((r) => (r.id === id ? { ...r, minMag } : r)),
        })),

      setSeen: (seen) => set({ seen }),

      clearAll: () => set({ rules: [], seen: {} }),
    }),
    {
      name: 'globe.watchlist',
      // Yalnızca veri saklanır; fonksiyonlar zaten store tanımında.
      partialize: (state) => ({ rules: state.rules, seen: state.seen }),
    },
  ),
)
