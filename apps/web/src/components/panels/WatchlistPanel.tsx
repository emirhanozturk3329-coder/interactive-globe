import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { REGIONS, type RegionId } from '../../lib/watchlist'
import { useWatchlistStore } from '../../stores/watchlistStore'
import { PushSettings } from './PushSettings'

const REGION_ORDER: RegionId[] = [
  'turkey',
  'europe',
  'middleEast',
  'americas',
  'asiaPacific',
  'world',
]

const MAG_OPTIONS = [3, 4, 4.5, 5, 6]

/** Tarayıcı bildirim izni durumu; izin değişince arayüz güncellensin. */
function useNotificationPermission() {
  const [permission, setPermission] = useState<NotificationPermission | 'unsupported'>(
    typeof Notification === 'undefined' ? 'unsupported' : Notification.permission,
  )

  const request = async () => {
    if (typeof Notification === 'undefined') return
    const result = await Notification.requestPermission()
    setPermission(result)
  }

  return { permission, request }
}

/**
 * İzleme listesi: "şu bölgede şu magnitüdün üstünde deprem olursa haber ver".
 * Uyarılar yalnızca uygulama açıkken kontrol edilir (bkz. WatchlistAlerts).
 */
export function WatchlistPanel() {
  const { t } = useTranslation()
  const rules = useWatchlistStore((s) => s.rules)
  const addRule = useWatchlistStore((s) => s.addRule)
  const removeRule = useWatchlistStore((s) => s.removeRule)
  const toggleRule = useWatchlistStore((s) => s.toggleRule)

  const [region, setRegion] = useState<RegionId>('turkey')
  const [minMag, setMinMag] = useState(4)
  const { permission, request } = useNotificationPermission()

  return (
    <div className="space-y-2">
      {/* Yeni kural */}
      <div className="flex items-center gap-1.5">
        <select
          value={region}
          onChange={(e) => setRegion(e.target.value as RegionId)}
          aria-label={t('watch.region')}
          className="min-w-0 flex-1 rounded border border-border bg-surface-2 px-1.5 py-1 text-[10px] text-text outline-none focus:border-accent-dim"
        >
          {REGION_ORDER.map((id) => (
            <option key={id} value={id}>
              {t(`watch.regions.${id}`)}
            </option>
          ))}
        </select>

        <select
          value={minMag}
          onChange={(e) => setMinMag(Number(e.target.value))}
          aria-label={t('watch.minMag')}
          className="rounded border border-border bg-surface-2 px-1.5 py-1 text-[10px] text-text outline-none focus:border-accent-dim"
        >
          {MAG_OPTIONS.map((m) => (
            <option key={m} value={m}>
              M{m}+
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={() => addRule(region, minMag)}
          className="shrink-0 rounded border border-accent/40 bg-accent-soft/50 px-2 py-1 text-[10px] text-accent transition-colors hover:bg-accent-soft"
        >
          {t('watch.add')}
        </button>
      </div>

      {/* Kurallar */}
      {rules.length === 0 ? (
        <p className="text-[10px] leading-relaxed text-text-dim">{t('watch.empty')}</p>
      ) : (
        <ul className="space-y-1">
          {rules.map((rule) => (
            <li key={rule.id} className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => toggleRule(rule.id)}
                aria-pressed={rule.enabled}
                aria-label={rule.enabled ? t('watch.disable') : t('watch.enable')}
                className={`grid h-3.5 w-3.5 shrink-0 place-items-center rounded-sm border ${
                  rule.enabled
                    ? 'border-accent bg-accent/20 text-accent'
                    : 'border-border-strong text-transparent'
                }`}
              >
                <svg viewBox="0 0 12 12" className="h-2 w-2" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M2 6.5 4.5 9 10 3.5" />
                </svg>
              </button>

              <span
                className={`flex-1 truncate text-[10px] ${
                  rule.enabled ? 'text-text' : 'text-text-dim line-through'
                }`}
              >
                {t(`watch.regions.${rule.region}`)} · M{rule.minMag}+
              </span>

              <button
                type="button"
                onClick={() => removeRule(rule.id)}
                aria-label={t('watch.remove')}
                className="shrink-0 rounded px-1 text-[11px] leading-none text-text-dim hover:text-danger"
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}

      {/* Bildirim izni */}
      {permission === 'default' && (
        <button
          type="button"
          onClick={() => void request()}
          className="w-full rounded border border-border bg-surface-2 px-2 py-1 text-[10px] text-text transition-colors hover:border-accent-dim hover:text-accent"
        >
          {t('watch.enableNotifications')}
        </button>
      )}
      {permission === 'granted' && (
        <p className="text-[9px] text-ok">{t('watch.notificationsOn')}</p>
      )}
      {permission === 'denied' && (
        <p className="text-[9px] leading-snug text-warn">{t('watch.notificationsBlocked')}</p>
      )}

      <p className="border-t border-border/60 pt-1.5 text-[9px] leading-snug text-text-dim">
        {t('watch.onlyWhileOpen')}
      </p>

      {/* Arka plan bildirimi (Web Push) */}
      <PushSettings />

      {/* Seçili bölgenin yaklaşık sınırı — kutu gerçek sınır değil, tezde belirtilmeli.
          Not: opacity kullanmıyoruz; text-dim/80 kontrastı 4.0:1'e düşürüyordu. */}
      <p className="text-[9px] leading-snug text-text-dim">
        {t('watch.bboxNote')}{' '}
        <span className="font-mono">
          {REGIONS[region].minLat}–{REGIONS[region].maxLat}°N, {REGIONS[region].minLon}–
          {REGIONS[region].maxLon}°E
        </span>
      </p>
    </div>
  )
}
