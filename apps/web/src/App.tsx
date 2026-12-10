import { lazy, Suspense } from 'react'
import { useTranslation } from 'react-i18next'

import { LeftPanel } from './components/panels/LeftPanel'
import { RightPanel } from './components/panels/RightPanel'
import { TablePanel } from './components/TablePanel'
import { TimelineBar } from './components/TimelineBar'
import { TopBar } from './components/TopBar'
import { WatchlistAlerts } from './components/WatchlistAlerts'
import { useAppStore } from './stores/appStore'

/**
 * GlobeView TEMBEL yuklenir (lazy).
 *
 * Neden: CesiumJS ~4.7 MB (gzip ~1.4 MB). Statik import edilirse tarayici bu paketi
 * indirmeden arayuzu cizmez -> kullanici uzun sure bos siyah ekran gorur.
 * Tembel yuklemede iskelet (ust bar, paneller, zaman cubugu) aninda gorunur;
 * harita arka planda yuklenir ve hazir olunca yerine oturur.
 */
const GlobeView = lazy(() =>
  import('./components/GlobeView').then((m) => ({ default: m.GlobeView })),
)

/** Harita yuklenirken gosterilen yer tutucu. */
function MapPlaceholder() {
  const { t } = useTranslation()

  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-bg">
      <span className="h-9 w-9 animate-spin rounded-full border-2 border-accent/25 border-t-accent" />
      <span className="text-[11px] text-text-dim">{t('globe.loadingMap')}</span>
    </div>
  )
}

export default function App() {
  const view = useAppStore((s) => s.view)

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-bg">
      <TopBar />

      <main className="relative flex min-h-0 flex-1">
        <LeftPanel />
        <div className="relative min-w-0 flex-1">
          {view === 'table' ? (
            // Erişilebilir tablo görünümü: Cesium canvas'ı ekran okuyucuya görünmez.
            <TablePanel />
          ) : (
            <>
              <Suspense fallback={<MapPlaceholder />}>
                <GlobeView />
              </Suspense>
              {/* İzleme listesi uyarıları — haritanın üstünde, harita alanına bağlı */}
              <WatchlistAlerts />
            </>
          )}
        </div>
        <RightPanel />
      </main>

      <TimelineBar />
    </div>
  )
}
