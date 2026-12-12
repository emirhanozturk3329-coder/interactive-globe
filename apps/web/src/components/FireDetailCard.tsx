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

/** Dönüm (acre) → insan ölçeğinde karşılaştırma. */
function humanSize(acres: number, unit: string | null, lang: string): string {
  if (!Number.isFinite(acres)) return '—'

  // 1 acre ≈ 4047 m²; 1 futbol sahası ≈ 0.714 hektar ≈ 1.76 acre
  const footballFields = acres / 1.76
  const fmt = new Intl.NumberFormat(lang, { maximumFractionDigits: 0 })

  if (unit && !/acre/i.test(unit)) return `${fmt.format(acres)} ${unit}`

  if (acres >= 1_000_000) {
    return `${fmt.format(acres)} acre (~${fmt.format(acres / 640)} mil kare)`
  }
  if (footballFields >= 2) {
    return `${fmt.format(acres)} acre (~${fmt.format(footballFields)} futbol sahası)`
  }
  return `${fmt.format(acres)} acre`
}

/**
 * Seçili yangının ayrıntıları — haritanın sağ üstünde yüzen kart.
 * Noktaya tıklanınca açılır, boş alana tıklanınca veya ✕ ile kapanır.
 */
export function FireDetailCard() {
  const { t, i18n } = useTranslation()
  const fire = useAppStore((s) => s.selectedFire)
  const setSelectedFire = useAppStore((s) => s.setSelectedFire)

  if (!fire) return null

  const isWildfire = fire.isWildfire
  const accent = isWildfire ? 'var(--color-data-warm)' : 'var(--color-data-muted)'

  const dateFmt = new Intl.DateTimeFormat(i18n.language, {
    dateStyle: 'medium',
    timeStyle: 'short',
  })

  return (
    <div className="pointer-events-auto absolute right-3 top-3 z-30 w-72 overflow-hidden rounded border border-border-strong bg-surface/95 shadow-lg backdrop-blur">
      {/* Başlık */}
      <div className="flex items-start gap-2 border-b border-border px-3 py-2">
        <span
          className="grid h-9 w-9 shrink-0 place-items-center rounded text-[15px]"
          style={{ background: `${accent}22`, color: accent, border: `1px solid ${accent}55` }}
        >
          {isWildfire ? '🔥' : '🔥'}
        </span>

        <div className="min-w-0 flex-1">
          <div className="text-[9px] uppercase tracking-wide" style={{ color: accent }}>
            {isWildfire ? t('fire.typeWildfire') : t('fire.typePrescribed')}
          </div>
          <div className="text-[12px] leading-tight text-text-strong" title={fire.title}>
            {fire.title}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setSelectedFire(null)}
          aria-label={t('common.close')}
          className="-mr-1 shrink-0 rounded px-1 text-[13px] leading-none text-text-dim hover:bg-surface-2 hover:text-text"
        >
          ✕
        </button>
      </div>

      {/* Ayrıntılar */}
      <div className="divide-y divide-border/50 px-3 py-1">
        <Row label={t('fire.date')}>
          <span className="font-mono">{dateFmt.format(new Date(fire.date))}</span>
          <span className="ml-1 text-[9px] text-text-dim">
            ({formatRelative(new Date(fire.date).getTime(), i18n.language)})
          </span>
        </Row>

        {fire.magnitude != null && (
          <Row label={t('fire.size')}>
            <span className="font-mono text-[10px]">
              {humanSize(fire.magnitude, fire.magnitudeUnit, i18n.language)}
            </span>
          </Row>
        )}

        <Row label={t('quake.coords')}>
          <span className="font-mono">
            {Math.abs(fire.lat).toFixed(2)}° {fire.lat >= 0 ? 'N' : 'S'} ·{' '}
            {Math.abs(fire.lon).toFixed(2)}° {fire.lon >= 0 ? 'E' : 'W'}
          </span>
        </Row>

        <Row label={t('fire.source')}>
          <span className="text-[10px] text-text-dim">{fire.source}</span>
        </Row>
      </div>

      {/* Eylemler */}
      <div className="flex gap-1.5 border-t border-border px-3 py-2">
        <button
          type="button"
          onClick={() => flyToPoint(fire.lon, fire.lat, 500_000, 1.2)}
          className="flex-1 rounded border border-border bg-surface-2 px-2 py-1 text-[10px] text-text transition-colors hover:border-accent-dim hover:text-accent"
        >
          {t('quake.zoomCloser')}
        </button>

        {fire.sourceUrl && (
          <a
            href={fire.sourceUrl}
            target="_blank"
            rel="noreferrer"
            className="flex-1 rounded border border-accent/40 bg-accent-soft/50 px-2 py-1 text-center text-[10px] text-accent transition-colors hover:bg-accent-soft"
          >
            {t('fire.sourceLink')} ↗
          </a>
        )}
      </div>
    </div>
  )
}
