import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import { useEarthquakes } from '../../hooks/useEarthquakes'
import { flyToPoint } from '../../lib/camera'
import { formatRelative } from '../../lib/time'
import type { Earthquake } from '../../services/api'

/** Katman renkleriyle aynı eşikler (layers/earthquakes.ts ile uyumlu). */
const BUCKETS = [
  { label: '6.0+', min: 6.0, color: '#ef5f6b' },
  { label: '5.0+', min: 5.0, color: '#f5754a' },
  { label: '4.0+', min: 4.0, color: '#f5b44a' },
  { label: '< 4.0', min: Number.NEGATIVE_INFINITY, color: '#2fd4c4' },
]

function StatRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-2 py-0.5">
      <span className="text-[10px] text-text-dim">{label}</span>
      <span className="text-right text-[11px] text-text">{children}</span>
    </div>
  )
}

export function EarthquakeSummary() {
  const { t, i18n } = useTranslation()
  const { data, isLoading, isError } = useEarthquakes()
  const items: Earthquake[] = data?.data ?? []

  if (isLoading) {
    return <div className="text-[11px] text-text-dim">{t('common.loading')}</div>
  }

  if (isError) {
    return (
      <div className="rounded border border-dashed border-warn/40 px-2 py-2 text-center text-[10px] text-warn">
        {t('common.error')}
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <div className="rounded border border-dashed border-border px-2 py-2 text-center text-[10px] text-text-dim">
        {t('summary.empty')}
      </div>
    )
  }

  // Dağılım: her kova, ilk eşleşen aralığa girer (6+ / 5+ / 4+ / <4).
  const counts = BUCKETS.map((bucket, index) => {
    const upper = index === 0 ? Number.POSITIVE_INFINITY : BUCKETS[index - 1].min
    const count = items.filter((q) => q.mag >= bucket.min && q.mag < upper).length
    return { ...bucket, count }
  })
  const maxCount = Math.max(...counts.map((c) => c.count), 1)

  const largest = items.reduce((a, b) => (b.mag > a.mag ? b : a), items[0])
  const latest = items.reduce((a, b) => (b.time > a.time ? b : a), items[0])

  const avgDepth = items.reduce((sum, q) => sum + q.depth, 0) / items.length
  const shallow = items.filter((q) => q.depth < 70).length
  const deep = items.length - shallow

  const lang = i18n.language

  return (
    <div className="space-y-2">
      {/* Toplam */}
      <div className="flex items-baseline gap-1.5">
        <span className="font-mono text-lg leading-none text-accent">{items.length}</span>
        <span className="text-[10px] text-text-dim">{t('summary.unit')}</span>
      </div>

      {/* Magnitüd dağılımı */}
      <div className="space-y-1">
        <div className="text-[9px] uppercase tracking-wide text-text-dim">
          {t('summary.distribution')}
        </div>
        {counts.map((bucket) => (
          <div key={bucket.label} className="flex items-center gap-1.5">
            <span className="w-9 shrink-0 font-mono text-[9px] text-text-dim">{bucket.label}</span>
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-2">
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${(bucket.count / maxCount) * 100}%`,
                  background: bucket.color,
                  opacity: bucket.count === 0 ? 0 : 0.85,
                }}
              />
            </div>
            <span className="w-5 shrink-0 text-right font-mono text-[9px] text-text">
              {bucket.count}
            </span>
          </div>
        ))}
      </div>

      {/* En büyük — tıklanınca kamerayı oraya uçurur */}
      <div className="space-y-0.5 border-t border-border/60 pt-1.5">
        <div className="text-[9px] uppercase tracking-wide text-text-dim">
          {t('summary.largest')}
        </div>
        <button
          type="button"
          onClick={() => flyToPoint(largest.lon, largest.lat)}
          className="group block w-full text-left"
          title={t('summary.flyHint')}
        >
          <div className="flex items-center gap-1 text-[11px] text-text group-hover:text-accent">
            <span className="font-mono font-semibold">M{largest.mag.toFixed(1)}</span>
            <span className="truncate">{largest.place}</span>
          </div>
          <div className="text-[9px] text-text-dim">{formatRelative(largest.time, lang)}</div>
        </button>
      </div>

      {/* En son */}
      <div className="space-y-0.5">
        <div className="text-[9px] uppercase tracking-wide text-text-dim">
          {t('summary.latest')}
        </div>
        <div className="flex items-center gap-1 text-[11px] text-text">
          <span className="font-mono">M{latest.mag.toFixed(1)}</span>
          <span className="truncate">{latest.place}</span>
        </div>
        <div className="text-[9px] text-text-dim">{formatRelative(latest.time, lang)}</div>
      </div>

      {/* Derinlik */}
      <div className="border-t border-border/60 pt-1.5">
        <StatRow label={t('summary.avgDepth')}>
          <span className="font-mono">{avgDepth.toFixed(0)} km</span>
        </StatRow>
        <StatRow label={t('summary.depthSplit')}>
          <span className="font-mono">
            {shallow} {t('summary.shallow')} · {deep} {t('summary.deep')}
          </span>
        </StatRow>
      </div>
    </div>
  )
}
