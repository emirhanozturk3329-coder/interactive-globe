import { useQuery } from '@tanstack/react-query'

import { getTle } from '../services/api'
import { useAppStore } from '../stores/appStore'

/** TLE verisi (yörünge parametreleri). 1 saatte bir tazelenir. */
export function useTle() {
  const layerOn = useAppStore((s) => s.layers.satellites)

  return useQuery({
    queryKey: ['tle'],
    queryFn: getTle,
    enabled: layerOn,
    staleTime: 60 * 60 * 1000,
    refetchInterval: 60 * 60 * 1000,
  })
}
