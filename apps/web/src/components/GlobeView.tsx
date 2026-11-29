import 'cesium/Build/Cesium/Widgets/widgets.css'

import * as Cesium from 'cesium'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { useAppStore, type BasemapId } from '../stores/appStore'

const MAPTILER_KEY = import.meta.env.VITE_MAPTILER_KEY as string | undefined

export const hasMaptilerKey = Boolean(MAPTILER_KEY)

function createImageryProvider(basemap: BasemapId): Cesium.ImageryProvider {
  if (basemap === 'maptiler' && MAPTILER_KEY) {
    return new Cesium.UrlTemplateImageryProvider({
      url: `https://api.maptiler.com/maps/satellite/{z}/{x}/{y}.jpg?key=${MAPTILER_KEY}`,
      credit: new Cesium.Credit('© MapTiler © OpenStreetMap contributors'),
      maximumLevel: 18,
    })
  }

  // Yedek (fallback): OpenStreetMap raster karoları.
  return new Cesium.UrlTemplateImageryProvider({
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    credit: new Cesium.Credit('© OpenStreetMap contributors'),
    maximumLevel: 19,
  })
}

type Cursor = { lat: number; lon: number } | null

export function GlobeView() {
  const { t } = useTranslation()
  const containerRef = useRef<HTMLDivElement>(null)
  const viewerRef = useRef<Cesium.Viewer | null>(null)
  const [cursor, setCursor] = useState<Cursor>(null)

  const basemap = useAppStore((s) => s.basemap)

  // Viewer yalnızca bir kez oluşturulur.
  useEffect(() => {
    if (!containerRef.current) return

    const viewer = new Cesium.Viewer(containerRef.current, {
      baseLayer: false,
      baseLayerPicker: false,
      geocoder: false,
      homeButton: false,
      sceneModePicker: false,
      navigationHelpButton: false,
      animation: false,
      timeline: false,
      fullscreenButton: false,
      infoBox: false,
      selectionIndicator: false,
      creditContainer: document.createElement('div'),
    })

    viewer.scene.globe.enableLighting = true
    viewer.scene.globe.showGroundAtmosphere = true
    viewer.scene.backgroundColor = Cesium.Color.fromCssColorString('#070d17')

    // Başlangıç kamerası: Avrupa/Asya üzerinden genel bakış.
    viewer.camera.setView({
      destination: Cesium.Cartesian3.fromDegrees(28, 39, 14_000_000),
    })

    // İmleç koordinatları (imleç hareket ettikçe sol altta gösterilir).
    const handler = new Cesium.ScreenSpaceEventHandler(viewer.scene.canvas)
    handler.setInputAction((movement: Cesium.ScreenSpaceEventHandler.MotionEvent) => {
      const cartesian = viewer.camera.pickEllipsoid(movement.endPosition, viewer.scene.globe.ellipsoid)
      if (!cartesian) {
        setCursor(null)
        return
      }
      const carto = Cesium.Cartographic.fromCartesian(cartesian)
      setCursor({
        lat: Cesium.Math.toDegrees(carto.latitude),
        lon: Cesium.Math.toDegrees(carto.longitude),
      })
    }, Cesium.ScreenSpaceEventType.MOUSE_MOVE)

    viewerRef.current = viewer

    return () => {
      handler.destroy()
      if (!viewer.isDestroyed()) viewer.destroy()
      viewerRef.current = null
    }
  }, [])

  // Harita altlığı (basemap) değişince katmanları yenile.
  useEffect(() => {
    const viewer = viewerRef.current
    if (!viewer) return
    viewer.imageryLayers.removeAll()
    viewer.imageryLayers.addImageryProvider(createImageryProvider(basemap))
  }, [basemap])

  return (
    <div className="absolute inset-0">
      <div ref={containerRef} className="h-full w-full" />

      {/* İmleç koordinatları — referans arayüzdeki sol alt köşe */}
      <div className="pointer-events-none absolute bottom-3 left-3 z-10 rounded border border-border bg-surface/80 px-2 py-1 font-mono text-[11px] text-text-dim backdrop-blur">
        {cursor ? (
          <>
            {cursor.lat.toFixed(2)}° N · {cursor.lon.toFixed(2)}° E
          </>
        ) : (
          <span className="opacity-70">{t('cursor.lat')} / {t('cursor.lon')}</span>
        )}
      </div>

      {!hasMaptilerKey && basemap === 'maptiler' && (
        <div className="pointer-events-none absolute bottom-3 right-3 z-10 rounded border border-warn/40 bg-surface/85 px-2 py-1 text-[11px] text-warn backdrop-blur">
          {t('basemap.fallback')}
        </div>
      )}
    </div>
  )
}
