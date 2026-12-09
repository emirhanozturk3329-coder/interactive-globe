import { useEffect, useMemo, useRef, useState } from 'react'

import { useEarthquakes } from '../hooks/useEarthquakes'
import i18n from '../i18n'
import { flyToPoint } from '../lib/camera'
import { evaluateRules, type QuakeAlert } from '../lib/watchlist'
import { useAppStore } from '../stores/appStore'
import { useWatchlistStore } from '../stores/watchlistStore'

/**
 * İzleme listesi uyarı motoru.
 *
 * Deprem verisi her yenilendiğinde kurallar değerlendirilir; yeni eşleşme varsa
 * uygulama içi bildirim gösterilir ve (izin verilmişse) masaüstü bildirimi atılır.
 *
 * SINIR (dürüstçe): Bu kontrol yalnızca uygulama açıkken çalışır. Sekme kapalıyken
 * bildirim gelmez; bunun için Cloudflare Cron + Web Push gerekir (Faz 5b).
 */

/** Uyarı kartı ekranda ne kadar kalır. */
const TOAST_TTL_MS = 15_000

export function WatchlistAlerts() {
  const rules = useWatchlistStore((s) => s.rules)
  const hasEnabledRule = rules.some((r) => r.enabled)

  // Kural yoksa gereksiz istek atma. Katman kapalı olsa bile izleme çalışır.
  const { data } = useEarthquakes({ enabled: hasEnabledRule })

  // Uyarı, gelen veriden TÜRETİLİR (render sırasında). setState ile kurulmaz.
  //
  // Neden useMemo: değerlendirme saf bir fonksiyon (kurallar + olaylar + seen).
  // `seen` her değerlendirmede ilerlediği için memo anahtarına veri kimliğini
  // koyuyoruz; aynı veri için tekrar hesaplanmaz.
  const derived = useMemo(() => {
    if (!data) return null
    const state = useWatchlistStore.getState()
    const result = evaluateRules(state.rules, data.data, state.seen)
    return { alerts: result.alerts, seen: result.seen }
  }, [data])

  // Türetilen uyarının kimliği: aynı uyarıyı iki kez göstermemek için.
  const alertKey = useMemo(() => {
    const first = derived?.alerts[0]
    if (!first) return null
    return `${first.ruleId}:${first.fresh.map((q) => q.id).sort().join(',')}`
  }, [derived])

  // "görüldü" işaretlerini kalıcılaştır (harici depolar: localStorage + bildirim).
  useEffect(() => {
    if (!derived) return
    useWatchlistStore.getState().setSeen(derived.seen)
  }, [derived])

  const [closedKey, setClosedKey] = useState<string | null>(null)

  // Masaüstü bildiriminin tekrarını engelleyen ref (UI'ı etkilemez, render gerekmez).
  const notifiedKey = useRef<string | null>(null)

  // Yeni uyarı geldiyse masaüstü bildirimi at (yalnızca bir kez).
  useEffect(() => {
    if (!alertKey || notifiedKey.current === alertKey) return
    notifiedKey.current = alertKey

    const first = derived?.alerts[0]
    if (first) sendDesktopNotification(first)
  }, [alertKey, derived])

  // Uyarı 15 sn sonra kendiliğinden kapansın.
  useEffect(() => {
    if (!alertKey || closedKey === alertKey) return
    const id = window.setTimeout(() => setClosedKey(alertKey), TOAST_TTL_MS)
    return () => window.clearTimeout(id)
  }, [alertKey, closedKey])

  const alert: QuakeAlert | null =
    alertKey && alertKey !== closedKey ? (derived?.alerts[0] ?? null) : null

  if (!alert) return null

  const regionLabel = i18n.t(`watch.regions.${alert.region}`)
  const title =
    alert.count === 1
      ? i18n.t('watch.toastTitleOne', { region: regionLabel, mag: alert.strongest.mag.toFixed(1) })
      : i18n.t('watch.toastTitleMany', {
          region: regionLabel,
          count: alert.count,
          mag: alert.strongest.mag.toFixed(1),
        })

  const close = () => setClosedKey(alertKey)

  return (
    <div className="pointer-events-auto absolute bottom-16 left-1/2 z-40 w-80 -translate-x-1/2 overflow-hidden rounded border border-danger/50 bg-surface/95 shadow-lg backdrop-blur">
      <div className="flex items-start gap-2 px-3 py-2">
        <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded bg-danger/20 text-[11px] text-danger">
          !
        </span>
        <div className="min-w-0 flex-1">
          <div className="text-[11px] font-medium leading-snug text-text-strong">{title}</div>
          <div className="mt-0.5 truncate text-[10px] text-text-dim">{alert.strongest.place}</div>
        </div>
        <button
          type="button"
          onClick={close}
          aria-label={i18n.t('common.close')}
          className="-mr-1 shrink-0 rounded px-1 text-[12px] leading-none text-text-dim hover:text-text"
        >
          ✕
        </button>
      </div>

      <div className="border-t border-border px-3 py-1.5">
        <button
          type="button"
          onClick={() => {
            // Ölçüt: uydurma alan üretmemek. Kaydın tamamını listeden bul;
            // bulunamazsa (veri yenilendi, olay düştü) hiçbir şey seçme.
            const full = data?.data.find((q) => q.id === alert.strongest.id)
            if (!full) return

            // Deprem katmanı kapalıysa detay kartı boş görünmesin: katmanı aç.
            const app = useAppStore.getState()
            if (!app.layers.earthquakes) app.toggleLayer('earthquakes')
            app.setSelectedQuake(full)
            flyToPoint(full.lon, full.lat, 900_000, 1.4)
            close()
          }}
          className="w-full rounded border border-border bg-surface-2 px-2 py-1 text-[10px] text-text transition-colors hover:border-accent-dim hover:text-accent"
        >
          {i18n.t('watch.showOnMap')}
        </button>
      </div>
    </div>
  )
}

function sendDesktopNotification(alert: QuakeAlert) {
  if (typeof Notification === 'undefined') return
  if (Notification.permission !== 'granted') return

  const regionLabel = i18n.t(`watch.regions.${alert.region}`)
  const body =
    alert.count === 1
      ? `${alert.strongest.place} · M${alert.strongest.mag.toFixed(1)}`
      : `${alert.count} ${i18n.t('watch.events', { region: regionLabel })} · M${alert.strongest.mag.toFixed(1)} ${alert.strongest.place}`

  try {
    new Notification(i18n.t('watch.notifyTitle'), {
      body,
      icon: `${import.meta.env.BASE_URL}favicon.svg`,
      tag: 'globe-watch',
    })
  } catch {
    /* Bildirim bazı tarayıcılarda (ör. mobil) constructor ile çalışmaz; yut. */
  }
}
