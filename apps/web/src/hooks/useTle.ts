import { useQuery } from '@tanstack/react-query'

import { getTle } from '../services/api'
import { SATELLITE_MAX_AGE_DAYS, useAppStore } from '../stores/appStore'

const DAY = 24 * 60 * 60 * 1000

/**
 * TLE verisi (yörünge parametreleri). 1 saatte bir tazelenir.
 *
 * Sınır: TLE epoch'u bugüne aittir. SGP4 ile 30 günden fazla geriye gitmek
 * konumu hızla anlamsızlaştırır (atmosferik sürüklenme modellenemez).
 * Bu yüzden geçmiş pencerede TLE isteği hiç yapılmaz.
 */
export function useTle() {
  const layerOn = useAppStore((s) => s.layers.satellites)
  const timeWindow = useAppStore((s) => s.timeWindow)

  const farInPast =
    !timeWindow.live &&
    Date.now() - (timeWindow.from + timeWindow.to) / 2 > SATELLITE_MAX_AGE_DAYS * DAY

  return useQuery({
    queryKey: ['tle'],
    queryFn: getTle,
    enabled: layerOn && !farInPast,
    staleTime: 60 * 60 * 1000,
    refetchInterval: 60 * 60 * 1000,
  })
}
