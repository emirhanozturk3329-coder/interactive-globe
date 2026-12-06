import { useTranslation } from 'react-i18next'

import { useBriefing } from '../../hooks/useBriefing'

/**
 * AI brifingi — Workers AI ile, yalnızca uygulamanın kendi verilerinden üretilir.
 * Model uydurma yapmasın diye prompt'ta açık kural var (bkz. providers/briefing.ts),
 * ayrıca panelde "AI tarafından üretildi" etiketi gösterilir.
 */
export function BriefingPanel() {
  const { t, i18n } = useTranslation()
  const { data, isLoading, isError } = useBriefing()

  if (isLoading) {
    return (
      <div className="flex items-center gap-1.5 text-[11px] text-text-dim">
        <span className="h-1 w-1 animate-pulse rounded-full bg-accent" />
        {t('panels.briefing.loading')}
      </div>
    )
  }

  if (isError || !data) {
    return (
      <div className="rounded border border-dashed border-border px-2 py-3 text-center text-[10px] leading-relaxed text-text-dim">
        {t('panels.briefing.error')}
      </div>
    )
  }

  const servedAt = data.meta.servedAt
  const time = servedAt
    ? new Date(servedAt).toLocaleTimeString(i18n.language, {
        hour: '2-digit',
        minute: '2-digit',
      })
    : null

  return (
    <div>
      <p className="whitespace-pre-line text-[11px] leading-relaxed text-text">{data.data.text}</p>

      <div className="mt-2 flex items-center gap-1.5 border-t border-border/60 pt-1.5">
        <span
          className="rounded bg-surface-2 px-1 py-0.5 text-[8px] uppercase tracking-wide text-accent"
          title={t('panels.briefing.sourceHint')}
        >
          {t('panels.briefing.badge')}
        </span>
        <span className="text-[9px] text-text-dim" title={t('panels.briefing.sourceHint')}>
          {t('panels.briefing.dataOnly')}
        </span>
        {time && <span className="ml-auto font-mono text-[9px] text-text-dim">{time}</span>}
      </div>
    </div>
  )
}
