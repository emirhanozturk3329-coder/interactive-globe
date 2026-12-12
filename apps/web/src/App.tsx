import { lazy, Suspense, useEffect } from 'react'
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
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-bg px-6 text-center">
      <span className="h-9 w-9 animate-spin rounded-full border-2 border-accent/25 border-t-accent" />
      <span className="text-[11px] text-text-dim">{t('globe.loadingMap')}</span>
      {/* 3D motor ~1.1 MB: yavas baglantida bunu soylemek gerekir. */}
      <span className="max-w-64 text-[10px] leading-snug text-text-dim">
        {t('globe.loadingHint')}
      </span>
    </div>
  )
}

export default function App() {
  const view = useAppStore((s) => s.view)
  const isTable = view === 'table'
  const theme = useAppStore((s) => s.theme)

  // Tema → DOM. Tek doğruluk kaynağı store; DOM onun yansıması.
  // (İlk boyamadan önce index.html'deki küçük betik uygular — FOUC önlemi.)
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', theme === 'day' ? '#ede8dd' : '#0b0b0b')
  }, [theme])

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-bg">
      <TopBar />

      <main className="relative flex min-h-0 flex-1">
        <LeftPanel />

        <div className="relative min-w-0 flex-1">
          {/*
            Harita KOŞULLU yüklenir: yalnızca harita görünümü açıkken.

            Neden (ölçüldü): Cesium paketi 1.107 KB gzip ve mobilde ana iş
            parçacığını ~20 sn meşgul ediyor (CPU 4×). Önceden tablo görünümünde
            bile bağlı tutuluyordu; kullanıcı hiç 3D istemese de bu maliyeti
            ödüyordu. Artık zayıf cihazda tablo ile başlanır ve Cesium HİÇ
            indirilmez (LCP ≈ FCP).

            Önceden koşullu render "Haritada göster çalışmıyor" hatasına yol
            açmıştı; o sorun lib/camera.ts'teki `pendingFly` mekanizmasıyla
            çözüldü: harita hazır değilken gelen uçuş isteği saklanır ve harita
            kurulunca uygulanır. Yani geçiş artık güvenli.
          */}
          {!isTable && (
            <div className="absolute inset-0">
              <Suspense fallback={<MapPlaceholder />}>
                <GlobeView />
              </Suspense>
              {/* İzleme listesi uyarıları — haritanın üstünde, harita alanına bağlı */}
              <WatchlistAlerts />
            </div>
          )}

          {/* Erişilebilir tablo görünümü: Cesium canvas'ı ekran okuyucuya görünmez */}
          {isTable && (
            <div className="absolute inset-0">
              <TablePanel />
            </div>
          )}
        </div>

        <RightPanel />
      </main>

      <TimelineBar />
    </div>
  )
}
