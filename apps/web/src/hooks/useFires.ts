import { useQuery } from '@tanstack/react-query'

import { getFires } from '../services/api'
import { useAppStore } from '../stores/appStore'

/**
 * Yangın olayları (NASA EONET). Yalnızca katman açıkken istek atılır.
 * 30 dakikalık önbellek — EONET verisi bu sıklıkta değişir.
 */
export function useFires() {
  const layerOn = useAppStore((s) => s.layers.fires)

  return useQuery({
    queryKey: ['fires'],
    queryFn: () => getFires({ days: 30, status: 'open' }),
    enabled: layerOn,
    staleTime: 30 * 60 * 1000,
    refetchInterval: 30 * 60 * 1000,
  })
}
