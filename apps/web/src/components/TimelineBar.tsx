import { useTranslation } from 'react-i18next'

import { HISTORY_START, SPAN_PRESETS, useAppStore } from '../stores/appStore'

function formatDate(ms: number, lang: string): string {
  return new Intl.DateTimeFormat(lang, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(ms))
}

/**
 * Zaman yolculuğu çubuğu.
 *
 * Menzil: 1970-01-01 → bugün. Kaydırıcı bir *an* seçer; o anın çevresinde
 * `spanDays` genişliğinde bir pencere gösterilir. "CANLI" düğmesi bugüne döner.
 */
export function TimelineBar() {
  const { t, i18n } = useTranslation()
  const { live, center, spanDays } = useAppStore((s) => s.timeWindow)
  const travelTo = useAppStore((s) => s.travelTo)
  const goLive = useAppStore((s) => s.goLive)
  const setSpan = useAppStore((s) => s.setSpan)

  const now = Date.now()
  // Canlı modda kaydırıcı her zaman en sağda durur.
  const sliderValue = live ? now : center

  const badgeClass = live
    ? 'bg-accent-soft text-accent'
    : 'bg-surface-2 text-text-dim hover:text-text'

  const dotClass = live
    ? 'h-1.5 w-1.5 animate-pulse rounded-full bg-accent'
    : 'h-1.5 w-1.5 rounded-full bg-text-dim'

  const startYear = new Date(HISTORY_START).getUTCFullYear()
  const endYear = new Date(now).getUTCFullYear()

  return (
    <footer className="relative z-10 flex h-11 shrink-0 items-center gap-3 border-t border-border bg-surface/90 px-3 backdrop-blur">
      {/* CANLI / geçmiş rozeti */}
      <button
        type="button"
        onClick={goLive}
        title={t('timeline.backToLive')}
        className={
          'flex shrink-0 items-center gap-1.5 rounded px-1.5 py-1 text-[10px] font-medium uppercase tracking-[0.14em] transition-colors ' +
          badgeClass
        }
      >
        <span className={dotClass} />
        {live ? t('timeline.live') : t('timeline.history')}
      </button>

      {/* Kaydırıcı */}
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <span className="shrink-0 font-mono text-[9px] text-text-dim">{startYear}</span>

        <div className="relative min-w-0 flex-1">
          <input
            type="range"
            min={HISTORY_START}
            max={now}
            step={86_400_000}
            value={sliderValue}
            onChange={(e) => travelTo(Number(e.target.value))}
            aria-label={t('timeline.scrubberLabel')}
            className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-surface-2 accent-accent
                       [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:w-3
                       [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full
                       [&::-webkit-slider-thumb]:bg-accent [&::-webkit-slider-thumb]:shadow-[0_0_0_3px_rgba(47,212,196,0.18)]
                       [&::-moz-range-thumb]:h-3 [&::-moz-range-thumb]:w-3 [&::-moz-range-thumb]:rounded-full
                       [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-accent"
          />
        </div>

        <span className="shrink-0 font-mono text-[9px] text-text-dim">{endYear}</span>
      </div>

      {/* Seçili tarih */}
      <span
        className={
          'shrink-0 rounded border px-1.5 py-0.5 font-mono text-[10px] ' +
          (live
            ? 'border-border text-text-dim'
            : 'border-accent/40 bg-accent-soft/50 text-accent')
        }
      >
        {live ? t('timeline.now') : formatDate(center, i18n.language)}
      </span>

      {/* Pencere genişliği */}
      <div className="flex shrink-0 overflow-hidden rounded border border-border">
        {SPAN_PRESETS.map((preset) => (
          <button
            key={preset.days}
            type="button"
            onClick={() => setSpan(preset.days)}
            className={
              // py-1 → py-2: dokunma hedefi 24px'in altında kalıyordu (WCAG 2.5.8 target-size)
              'min-h-6 px-2 py-1.5 text-[10px] transition-colors ' +
              (spanDays === preset.days
                ? 'bg-accent-soft text-accent'
                : 'text-text-dim hover:text-text')
            }
          >
            {t(`timeline.${preset.key}`)}
          </button>
        ))}
      </div>
    </footer>
  )
}
