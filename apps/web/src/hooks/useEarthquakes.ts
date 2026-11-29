import { useQuery } from '@tanstack/react-query'

import { useAppStore } from '../stores/appStore'
import { getEarthquakes } from '../services/api'

/**
 * Deprem verisi. Zaman penceresi (timeWindow) mağazadan gelir; Faz 2'de
 * zaman yolculuğu çubuğu bu pencereyi değiştirdiğinde sorgu kendiliğinden yenilenir.
 */
export function useEarthquakes(options: { minmag?: number; enabled?: boolean } = {}) {
  const { from, to, live } = useAppStore((s) => s.timeWindow)
  const layerOn = useAppStore((s) => s.layers.earthquakes)
  const minmag = options.minmag ?? 2.5

  return useQuery({
    queryKey: ['earthquakes', Math.round(from / 300_000), Math.round(to / 300_000), minmag],
    queryFn: () => getEarthquakes({ from, to, minmag }),
    enabled: (options.enabled ?? true) && layerOn,
    // Canlı modda dakikada bir tazelenir; geçmiş pencerede veri değişmez.
    refetchInterval: live ? 60_000 : false,
    staleTime: live ? 60_000 : 10 * 60_000,
  })
}
