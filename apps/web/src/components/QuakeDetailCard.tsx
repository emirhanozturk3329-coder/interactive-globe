import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import { flyToPoint } from '../lib/camera'
import { formatRelative } from '../lib/time'
import { useAppStore } from '../stores/appStore'

/** Magnitüd rozetinin rengi (harita paletiyle aynı eşikler). */
function magColor(mag: number): string {
  if (mag >= 6) return '#ef5f6b'
  if (mag >= 5) return '#f5754a'
  if (mag >= 4) return '#f5b44a'
  return '#2fd4c4'
}

/** Derinliği sınıflandırır: sığ / orta / derin. */
function depthClass(depth: number): 'shallow' | 'intermediate' | 'deep' {
  if (depth < 70) return 'shallow'
  if (depth < 300) return 'intermediate'
  return 'deep'
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-1">
      <span className="shrink-0 text-[10px] text-text-dim">{label}</span>
      <span className="text-right text-[11px] text-text">{children}</span>
    </div>
  )
}

/**
 * Seçili depremin ayrıntıları — haritanın sağ üstünde yüzen kart.
 * Noktaya tıklanınca açılır, boş alana tıklanınca veya ✕ ile kapanır.
 */
export function QuakeDetailCard() {
  const { t, i18n } = useTranslation()
  const quake = useAppStore((s) => s.selectedQuake)
  const setSelectedQuake = useAppStore((s) => s.setSelectedQuake)

  if (!quake) return null

  const color = magColor(quake.mag)
  const dc = depthClass(quake.depth)

  const dateFmt = new Intl.DateTimeFormat(i18n.language, {
    dateStyle: 'medium',
    timeStyle: 'short',
  })

  const close = () => setSelectedQuake(null)

  return (
    <div className="pointer-events-auto absolute right-3 top-3 z-30 w-72 overflow-hidden rounded border border-border-strong bg-surface/95 shadow-lg backdrop-blur">
      {/* Üst şerit: magnitüd + kapat */}
      <div className="flex items-start gap-2 border-b border-border px-3 py-2">
        <span
          className="grid h-9 w-9 shrink-0 place-items-center rounded font-mono text-[12px] font-bold text-bg"
          style={{ background: color }}
        >
          {quake.mag.toFixed(1)}
        </span>

        <div className="min-w-0 flex-1">
          <div className="text-[9px] uppercase tracking-wide text-text-dim">
            {t('quake.magnitude')}
          </div>
          <div className="truncate text-[12px] leading-tight text-text-strong" title={quake.place}>
            {quake.place}
          </div>
        </div>

        <button
          type="button"
          onClick={close}
          aria-label={t('common.close')}
          className="-mr-1 shrink-0 rounded px-1 text-[13px] leading-none text-text-dim hover:bg-surface-2 hover:text-text"
        >
          ✕
        </button>
      </div>

      {/* Ayrıntılar */}
      <div className="divide-y divide-border/50 px-3 py-1">
        <Row label={t('quake.time')}>
          <span className="font-mono">{dateFmt.format(new Date(quake.time))}</span>
          <span className="ml-1 text-[9px] text-text-dim">
            ({formatRelative(quake.time, i18n.language)})
          </span>
        </Row>

        <Row label={t('quake.depth')}>
          <span className="font-mono">{quake.depth.toFixed(0)} km</span>
          <span className="ml-1.5 rounded bg-surface-2 px-1 py-0.5 text-[9px] text-text-dim">
            {t(`quake.depth_${dc}`)}
          </span>
        </Row>

        <Row label={t('quake.coords')}>
          <span className="font-mono">
            {Math.abs(quake.lat).toFixed(2)}° {quake.lat >= 0 ? 'N' : 'S'} ·{' '}
            {Math.abs(quake.lon).toFixed(2)}° {quake.lon >= 0 ? 'E' : 'W'}
          </span>
        </Row>

        <Row label={t('quake.id')}>
          <span className="font-mono text-[10px] text-text-dim">{quake.id}</span>
        </Row>
      </div>

      {/* Eylemler */}
      <div className="flex gap-1.5 border-t border-border px-3 py-2">
        <button
          type="button"
          onClick={() => flyToPoint(quake.lon, quake.lat, 400_000, 1.2)}
          className="flex-1 rounded border border-border bg-surface-2 px-2 py-1 text-[10px] text-text transition-colors hover:border-accent-dim hover:text-accent"
        >
          {t('quake.zoomCloser')}
        </button>

        {quake.url && (
          <a
            href={quake.url}
            target="_blank"
            rel="noreferrer"
            className="flex-1 rounded border border-accent/40 bg-accent-soft/50 px-2 py-1 text-center text-[10px] text-accent transition-colors hover:bg-accent-soft"
          >
            USGS ↗
          </a>
        )}
      </div>
    </div>
  )
}
