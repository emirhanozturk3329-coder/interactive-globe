import { useQuery } from '@tanstack/react-query'

import { getFinance } from '../services/api'

/** Piyasa özeti (döviz + kripto). 15 dakikada bir tazelenir. */
export function useFinance() {
  return useQuery({
    queryKey: ['finance'],
    queryFn: getFinance,
    staleTime: 15 * 60 * 1000,
    refetchInterval: 15 * 60 * 1000,
  })
}
