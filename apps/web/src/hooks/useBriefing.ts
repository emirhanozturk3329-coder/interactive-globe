import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'

import { getBriefing } from '../services/api'

/**
 * AI brifingi (Cloudflare Workers AI).
 * Sunucu 30 dakika cache'ler; brifing de aynı sıklıkta yenilenir.
 */
export function useBriefing() {
  const { i18n } = useTranslation()
  const lang = i18n.language.startsWith('en') ? 'en' : 'tr'

  return useQuery({
    queryKey: ['briefing', lang],
    queryFn: () => getBriefing(lang),
    staleTime: 30 * 60 * 1000,
    refetchInterval: 30 * 60 * 1000,
  })
}
