import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import { minmagForSpan, useEarthquakes, useTimeWindow } from '../../hooks/useEarthquakes'
import { flyToPoint } from '../../lib/camera'
import { formatRelative } from '../../lib/time'
import type { Earthquake } from '../../services/api'

/** Magnitüd eşiğine göre renk (layers/earthquakes.ts ile aynı palet). */
function colorForMag(mag: number): string {
  if (mag >= 6) return '#ef5f6b'
  if (mag >= 5) return '#f5754a'
  if (mag >= 4) return '#f5b44a'
  return '#2fd4c4'
}

/** Pencere genişliğine göre dağılım kovalarını üretir. */
function buildBuckets(minmag: number) {
  const edges = [6.0, 5.0, 4.0, minmag]
    .filter((value, index, arr) => arr.indexOf(value) === index && value >= minmag)
    .sort((a, b) => b - a)

  return edges.map((lower, index) => {
    const upper = index === 0 ? Number.POSITIVE_INFINITY : edges[index - 1]
    // Son kova: [minmag, bir üst eşik) — etiket üst eşiği gösterir (ör. "< 4.0").
    const isLast = index === edges.length - 1
    const label = isLast ? `< ${upper.toFixed(1)}` : `${lower.toFixed(1)}+`
    return { lower, upper, label, color: colorForMag(isLast ? upper : lower) }
  })
}

function formatWindow(range: { from: number; to: number }, lang: string): string {
  const fmt = new Intl.DateTimeFormat(lang, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  })
  return `${fmt.format(new Date(range.from))} — ${fmt.format(new Date(range.to))}`
}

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
  const range = useTimeWindow()
  const { data, isLoading, isError, error } = useEarthquakes()
  const items: Earthquake[] = data?.data ?? []

  const minmag = minmagForSpan(range.spanDays)
  const spanKey =
    range.spanDays === 1 ? '24h' : range.spanDays === 7 ? '7d' : range.spanDays === 30 ? '30d' : '1y'

  if (isLoading) {
    return <div className="text-[11px] text-text-dim">{t('common.loading')}</div>
  }

  if (isError) {
    // Gerçek sebebi göster (upstream hatası / bozuk veri). Kullanıcı ne olduğunu bilsin.
    const detail = error instanceof Error ? error.message : String(error)
    return (
      <div className="space-y-1.5">
        <div className="rounded border border-dashed border-warn/40 px-2 py-2 text-center text-[10px] text-warn">
          {t('common.error')}
        </div>
        <div className="break-words rounded bg-surface-2/70 px-1.5 py-1 font-mono text-[9px] leading-snug text-text-dim">
          {detail.slice(0, 200)}
        </div>
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <div className="space-y-1.5">
        <div className="text-[9px] text-text-dim">
          {range.live
            ? t('timeline.windowLive', { span: t(`timeline.span${spanKey}`) })
            : formatWindow(range, i18n.language)}
        </div>
        <div className="rounded border border-dashed border-border px-2 py-2 text-center text-[10px] text-text-dim">
          {t('summary.empty')}
        </div>
      </div>
    )
  }

  const buckets = buildBuckets(minmag)
  const counts = buckets.map((bucket) => ({
    ...bucket,
    count: items.filter((q) => q.mag >= bucket.lower && q.mag < bucket.upper).length,
  }))
  const maxCount = Math.max(...counts.map((c) => c.count), 1)

  const largest = items.reduce((a, b) => (b.mag > a.mag ? b : a), items[0])
  const latest = items.reduce((a, b) => (b.time > a.time ? b : a), items[0])

  const avgDepth = items.reduce((sum, q) => sum + q.depth, 0) / items.length
  const shallow = items.filter((q) => q.depth < 70).length
  const deep = items.length - shallow

  const lang = i18n.language

  return (
    <div className="space-y-2">
      {/* Toplam + pencere etiketi */}
      <div>
        <div className="flex items-baseline gap-1.5">
          <span className="font-mono text-lg leading-none text-accent">{items.length}</span>
          <span className="text-[10px] text-text-dim">{t('summary.unit')}</span>
        </div>
        <div className="mt-0.5 text-[9px] text-text-dim">
          {range.live
            ? t('timeline.windowLive', { span: t(`timeline.span${spanKey}`) })
            : formatWindow(range, lang)}
        </div>
      </div>

      {/* Eşik bilgisi (pencere genişliğine göre otomatik yükselir) */}
      {minmag > 2.5 && (
        <div className="rounded border border-border/70 bg-surface-2/60 px-1.5 py-1 text-[9px] leading-snug text-text-dim">
          {t('summary.threshold', { mag: minmag.toFixed(1) })}
        </div>
      )}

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
            <span className="w-6 shrink-0 text-right font-mono text-[9px] text-text">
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
