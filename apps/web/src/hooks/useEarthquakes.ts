import { useQuery } from '@tanstack/react-query'

import { getEarthquakes } from '../services/api'
import { useAppStore } from '../stores/appStore'

const DAY = 24 * 60 * 60 * 1000

/**
 * Pencere genişliğine göre minimum magnitüd.
 *
 * Neden: USGS tek istekte en fazla 20.000 olay döndürür. Geniş pencerede düşük
 * magnitüd istemek yanıtı keser ve noktalar rastgele kaybolur. Bu yüzden pencere
 * büyüdükçe eşik yükselir — istatistiksel olarak anlamlı veri korunur.
 */
export function minmagForSpan(spanDays: number): number {
  if (spanDays <= 2) return 2.5
  if (spanDays <= 31) return 3.0
  if (spanDays <= 366) return 4.0
  return 5.0
}

function limitForSpan(spanDays: number): number {
  if (spanDays <= 2) return 2000
  if (spanDays <= 31) return 5000
  if (spanDays <= 366) return 12000
  return 20000
}

export type ResolvedWindow = {
  from: number
  to: number
  live: boolean
  spanDays: number
}

/** Seçili pencereyi döndürür; canlı modda her çağrıda "şimdi"ye kayar. */
export function useTimeWindow(): ResolvedWindow {
  const timeWindow = useAppStore((s) => s.timeWindow)

  if (timeWindow.live) {
    const now = Date.now()
    return {
      from: now - timeWindow.spanDays * DAY,
      to: now,
      live: true,
      spanDays: timeWindow.spanDays,
    }
  }

  return {
    from: timeWindow.from,
    to: timeWindow.to,
    live: false,
    spanDays: timeWindow.spanDays,
  }
}

export function useEarthquakes(options: { enabled?: boolean } = {}) {
  const range = useTimeWindow()
  const layerOn = useAppStore((s) => s.layers.earthquakes)

  const minmag = minmagForSpan(range.spanDays)
  const limit = limitForSpan(range.spanDays)

  // Canlı pencerede 5 dakikalık kovaya yuvarlanır -> tüm kullanıcılar aynı cache'i paylaşır.
  const bucket = 300_000
  const keyFrom = range.live ? Math.round(range.from / bucket) : range.from
  const keyTo = range.live ? Math.round(range.to / bucket) : range.to

  return useQuery({
    queryKey: ['earthquakes', keyFrom, keyTo, minmag],
    queryFn: () =>
      getEarthquakes({
        from: range.from,
        to: range.to,
        minmag,
        limit,
      }),
    enabled: (options.enabled ?? true) && layerOn,
    // Canlı modda dakikada bir tazelenir; geçmiş pencerede veri değişmez.
    refetchInterval: range.live ? 60_000 : false,
    staleTime: range.live ? 60_000 : Infinity,
    placeholderData: (previous) => previous,
  })
}
