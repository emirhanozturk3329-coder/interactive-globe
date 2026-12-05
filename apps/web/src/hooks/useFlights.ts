import { useQuery } from '@tanstack/react-query'

import { getFlights, type BoundingBox } from '../services/api'
import { useAppStore } from '../stores/appStore'

/**
 * Uçuşlar (OpenSky). Yalnızca katman açıkken istek atılır.
 *
 * OpenSky anahtarsız kullanımda yavaş (~10-15 sn) ve günlük istek sayısı düşük.
 * Bu yüzden 60 sn önbellek + bbox yuvarlama (aynı görünüm = aynı cache anahtarı).
 */
export function useFlights(bbox?: BoundingBox) {
  const layerOn = useAppStore((s) => s.layers.flights)

  return useQuery({
    queryKey: ['flights', bbox ? `${bbox.lamin},${bbox.lomin},${bbox.lamax},${bbox.lomax}` : 'world'],
    queryFn: () => getFlights(bbox, 400),
    enabled: layerOn,
    staleTime: 60 * 1000,
    refetchInterval: layerOn ? 60 * 1000 : false,
    // İlk yükleme yavaş; kullanıcıya eski veriyi göster.
    placeholderData: (previous) => previous,
  })
}
