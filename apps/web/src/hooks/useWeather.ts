import { useQuery } from '@tanstack/react-query'

import { getWeather } from '../services/api'
import { useAppStore } from '../stores/appStore'

/**
 * Hava durumu (Open-Meteo, 22 referans şehir). Yalnızca katman açıkken istek atılır.
 * 10 dakikalık önbellek.
 */
export function useWeather() {
  const layerOn = useAppStore((s) => s.layers.weather)

  return useQuery({
    queryKey: ['weather'],
    queryFn: getWeather,
    enabled: layerOn,
    staleTime: 10 * 60 * 1000,
    refetchInterval: 10 * 60 * 1000,
  })
}
