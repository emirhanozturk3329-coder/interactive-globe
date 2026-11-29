import { useTranslation } from 'react-i18next'

import { useAppStore } from '../stores/appStore'

/**
 * Alt serit (Faz 2'de zaman yolculugu scrubber'i buraya gelecek).
 * Simdilik yalnizca CANLI durumunu gosterir.
 */
export function TimelineBar() {
  const { t } = useTranslation()
  const live = useAppStore((s) => s.timeWindow.live)

  const badgeClass = live
    ? 'bg-accent-soft text-accent'
    : 'bg-surface-2 text-text-dim'

  const dotClass = live
    ? 'h-1.5 w-1.5 animate-pulse rounded-full bg-accent'
    : 'h-1.5 w-1.5 rounded-full bg-text-dim'

  return (
    <footer className="relative z-10 flex h-9 shrink-0 items-center gap-3 border-t border-border bg-surface/90 px-3 backdrop-blur">
      <span
        className={
          'flex items-center gap-1.5 rounded px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-[0.14em] ' +
          badgeClass
        }
      >
        <span className={dotClass} />
        {t('timeline.live')}
      </span>

      <div className="h-1 flex-1 rounded bg-surface-2">
        <div className="h-1 w-full rounded bg-accent/30" />
      </div>

      <span className="text-[10px] text-text-dim">{t('timeline.placeholder')}</span>
    </footer>
  )
}
