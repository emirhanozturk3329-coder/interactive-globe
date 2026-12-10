import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

import {
  getExistingSubscription,
  pushSupported,
  subscribe,
  unsubscribe,
  updateSubscription,
  type PushStatus,
} from '../lib/push-client'
import { useWatchlistStore } from '../stores/watchlistStore'

/**
 * Arka plan bildirimi (Web Push) durumu ve eylemleri.
 *
 * Panelde gösterilen durum:
 *  - unsupported : tarayıcı push desteklemiyor
 *  - denied      : bildirim izni reddedilmiş
 *  - not-subscribed : destekleniyor, henüz abone değil
 *  - subscribed  : abone (arka planda bildirim gelir)
 */
export function usePushSubscription() {
  const { i18n } = useTranslation()
  const rules = useWatchlistStore((s) => s.rules)

  const [status, setStatus] = useState<PushStatus>('not-subscribed')
  const [error, setError] = useState<string | null>(null)

  const lang = i18n.language.startsWith('en') ? 'en' : 'tr'

  // Etkin kurallar (server yalnızca bunları değerlendirir).
  const activeRules = rules
    .filter((r) => r.enabled)
    .map((r) => ({ region: r.region as string, minMag: r.minMag }))

  useEffect(() => {
    let cancelled = false
    void (async () => {
      if (!pushSupported()) {
        if (!cancelled) setStatus('unsupported')
        return
      }
      if (Notification.permission === 'denied') {
        if (!cancelled) setStatus('denied')
        return
      }
      const sub = await getExistingSubscription()
      if (!cancelled) setStatus(sub ? 'subscribed' : 'not-subscribed')
    })()
    return () => {
      cancelled = true
    }
  }, [])

  // Abonelik varsa ve kurallar değiştiyse sunucudaki kopyayı güncelle.
  useEffect(() => {
    if (status !== 'subscribed') return
    if (activeRules.length === 0) return
    void updateSubscription({ rules: activeRules, lang }).catch(() => {
      /* sessiz: bir sonraki değişiklikte tekrar denenir */
    })
  }, [status, lang, JSON.stringify(activeRules)])

  const enable = useCallback(async () => {
    setError(null)
    if (activeRules.length === 0) {
      setError('noRules')
      return
    }
    setStatus('working')
    try {
      await subscribe({ rules: activeRules, lang })
      setStatus('subscribed')
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e)
      setStatus(msg === 'denied' ? 'denied' : 'error')
      setError(msg)
    }
  }, [JSON.stringify(activeRules), lang])

  const disable = useCallback(async () => {
    setStatus('working')
    try {
      await unsubscribe()
      setStatus('not-subscribed')
    } catch {
      setStatus('error')
    }
  }, [])

  return { status, error, enable, disable, activeRules }
}
