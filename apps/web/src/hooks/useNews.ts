import { useQuery } from '@tanstack/react-query'

import { getNews, type NewsTopic } from '../services/api'

/** Haber akışı. 30 dakikada bir tazelenir. */
export function useNews(topic: NewsTopic = 'world') {
  return useQuery({
    queryKey: ['news', topic],
    queryFn: () => getNews(topic),
    staleTime: 30 * 60 * 1000,
    refetchInterval: 30 * 60 * 1000,
  })
}
