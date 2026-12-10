/**
 * Arka plan bildirimi denetimi (Web Push, Faz 5b).
 *
 * Mevcut "yalnızca uygulama açıkken" kontrolüne EK olarak çalışır:
 * abone olunduğunda sunucu 10 dakikada bir depremleri kontrol eder ve
 * tarayıcı kapalıyken bile bildirim gönderir.
 */
import { useTranslation } from 'react-i18next'

import { usePushSubscription } from '../../hooks/usePushSubscription'

export function PushSettings() {
  const { t } = useTranslation()
  const { status, error, enable, disable, activeRules } = usePushSubscription()

  if (status === 'unsupported') {
    return <p className="text-[9px] leading-snug text-text-dim">{t('push.unsupported')}</p>
  }

  if (status === 'denied') {
    return <p className="text-[9px] leading-snug text-warn">{t('push.denied')}</p>
  }

  const working = status === 'working'
  const subscribed = status === 'subscribed'

  return (
    <div className="space-y-1 border-t border-border/60 pt-1.5">
      <div className="flex items-center gap-1.5">
        <span className="text-[9px] uppercase tracking-wide text-text-dim">
          {t('push.title')}
        </span>
        <span
          className={`ml-auto rounded px-1 py-0.5 text-[8px] uppercase tracking-wide ${
            subscribed ? 'bg-ok/20 text-ok' : 'bg-surface-2 text-text-dim'
          }`}
        >
          {subscribed ? t('push.on') : t('push.off')}
        </span>
      </div>

      {subscribed ? (
        <button
          type="button"
          onClick={() => void disable()}
          disabled={working}
          className="w-full rounded border border-border bg-surface-2 px-2 py-1 text-[10px] text-text transition-colors hover:border-danger/50 hover:text-danger disabled:opacity-50"
        >
          {working ? t('push.working') : t('push.disable')}
        </button>
      ) : (
        <button
          type="button"
          onClick={() => void enable()}
          disabled={working || activeRules.length === 0}
          className="w-full rounded border border-accent/40 bg-accent-soft/50 px-2 py-1 text-[10px] text-accent transition-colors hover:bg-accent-soft disabled:opacity-50"
        >
          {working ? t('push.working') : t('push.enable')}
        </button>
      )}

      {error === 'noRules' && (
        <p className="text-[9px] leading-snug text-warn">{t('push.needRules')}</p>
      )}
      {error && error !== 'noRules' && error !== 'denied' && (
        <p className="break-words text-[9px] leading-snug text-warn">{error}</p>
      )}

      <p className="text-[9px] leading-snug text-text-dim">
        {subscribed ? t('push.hintOn') : t('push.hintOff')}
      </p>
    </div>
  )
}
