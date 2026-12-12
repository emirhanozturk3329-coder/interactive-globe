import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import { flyToPoint } from '../lib/camera'
import { formatRelative } from '../lib/time'
import { useAppStore } from '../stores/appStore'

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-1">
      <span className="shrink-0 text-[10px] text-text-dim">{label}</span>
      <span className="text-right text-[11px] text-text">{children}</span>
    </div>
  )
}

/**
 * Seçili internet kesintisinin ayrıntıları — haritanın sağ üstünde yüzen kart.
 * Noktaya tıklanınca açılır, boş alana tıklanınca veya ✕ ile kapanır.
 */
export function OutageDetailCard() {
  const { t, i18n } = useTranslation()
  const outage = useAppStore((s) => s.selectedOutage)
  const setSelectedOutage = useAppStore((s) => s.setSelectedOutage)

  if (!outage) return null

  const accent = outage.active ? 'var(--color-data-alert)' : 'var(--color-data-muted)'

  const dateFmt = new Intl.DateTimeFormat(i18n.language, {
    dateStyle: 'medium',
    timeStyle: 'short',
  })

  const cause = t(`outage.causes.${outage.cause}`, { defaultValue: outage.cause })
  const type = t(`outage.types.${outage.type}`, { defaultValue: outage.type })

  return (
    <div className="pointer-events-auto absolute right-3 top-3 z-30 w-72 overflow-hidden rounded border border-border-strong bg-surface/95 shadow-lg backdrop-blur">
      {/* Başlık */}
      <div className="flex items-start gap-2 border-b border-border px-3 py-2">
        <span
          className="grid h-9 w-9 shrink-0 place-items-center rounded text-[15px]"
          style={{ background: `${accent}22`, color: accent, border: `1px solid ${accent}55` }}
        >
          {outage.active ? '⚠️' : '📡'}
        </span>

        <div className="min-w-0 flex-1">
          <div className="text-[9px] uppercase tracking-wide" style={{ color: accent }}>
            {outage.active ? t('outage.statusActive') : t('outage.statusEnded')}
          </div>
          <div className="text-[12px] leading-tight text-text-strong" title={outage.locationName}>
            {outage.locationName}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setSelectedOutage(null)}
          aria-label={t('common.close')}
          className="-mr-1 shrink-0 rounded px-1 text-[13px] leading-none text-text-dim hover:bg-surface-2 hover:text-text"
        >
          ✕
        </button>
      </div>

      {/* Ayrıntılar */}
      <div className="divide-y divide-border/50 px-3 py-1">
        <Row label={t('outage.cause')}>
          <span className="text-[10px]">{cause}</span>
        </Row>

        <Row label={t('outage.type')}>
          <span className="text-[10px]">{type}</span>
        </Row>

        <Row label={t('outage.started')}>
          <span className="font-mono text-[10px]">{dateFmt.format(new Date(outage.startDate))}</span>
          <span className="ml-1 text-[9px] text-text-dim">
            ({formatRelative(Date.parse(outage.startDate), i18n.language)})
          </span>
        </Row>

        {outage.endDate && (
          <Row label={t('outage.ended')}>
            <span className="font-mono text-[10px]">{dateFmt.format(new Date(outage.endDate))}</span>
          </Row>
        )}

        {outage.scope && (
          <Row label={t('outage.scope')}>
            <span className="text-[10px]">{outage.scope}</span>
          </Row>
        )}
      </div>

      {/* Konum notu — marker ülke merkezinde */}
      <div className="border-t border-border px-3 py-1.5 text-[9px] leading-snug text-text-dim">
        {t('outage.countryCenter')}
      </div>

      {/* Eylemler */}
      <div className="flex gap-1.5 border-t border-border px-3 py-2">
        <button
          type="button"
          onClick={() => flyToPoint(outage.lon, outage.lat, 2_500_000, 1.2)}
          className="flex-1 rounded border border-border bg-surface-2 px-2 py-1 text-[10px] text-text transition-colors hover:border-accent-dim hover:text-accent"
        >
          {t('quake.zoomCloser')}
        </button>

        {outage.linkedUrl && (
          <a
            href={outage.linkedUrl}
            target="_blank"
            rel="noreferrer"
            className="flex-1 rounded border border-accent/40 bg-accent-soft/50 px-2 py-1 text-center text-[10px] text-accent transition-colors hover:bg-accent-soft"
          >
            {t('outage.sourceLink')} ↗
          </a>
        )}
      </div>
    </div>
  )
}
