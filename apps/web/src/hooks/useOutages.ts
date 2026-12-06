import { useQuery } from '@tanstack/react-query'

import { getOutages } from '../services/api'
import { useAppStore } from '../stores/appStore'

/**
 * İnternet kesintileri (Cloudflare Radar). Yalnızca katman açıkken istek atılır.
 * Son 30 günün kesintileri gelir; veri yavaş değişir (60 dk sunucu cache'i).
 */
export function useOutages() {
  const layerOn = useAppStore((s) => s.layers.outages)

  return useQuery({
    queryKey: ['outages'],
    queryFn: () => getOutages(),
    enabled: layerOn,
    staleTime: 15 * 60 * 1000,
    refetchInterval: 15 * 60 * 1000,
  })
}
