import 'cesium/Build/Cesium/Widgets/widgets.css'

import * as Cesium from 'cesium'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { useEarthquakes } from '../hooks/useEarthquakes'
import { useTle } from '../hooks/useTle'
import { createEarthquakeLayer, type EarthquakeLayer } from '../layers/earthquakes'
import { createSatelliteLayer, type SatelliteLayer } from '../layers/satellites'
import { registerCamera } from '../lib/camera'
import { useAppStore, type BasemapId } from '../stores/appStore'

/**
 * Harita altlıkları (base maps).
 *
 * Üçü de anahtarsız (keyless) çalışır — API anahtarı veya üyelik gerekmez:
 *  - satellite : Esri World Imagery (gerçek uydu görüntüsü)
 *  - dark      : CARTO dark matter (referans arayüzdeki koyu tema)
 *  - street    : OpenStreetMap standart
 *
 * Not: MapTiler kullanılmıyor çünkü anahtar olmadan 403 döndürüyor. İleride
 * anahtar eklenirse buraya bir seçenek olarak eklenebilir.
 */
function createImageryProvider(basemap: BasemapId): Cesium.ImageryProvider {
  if (basemap === 'dark') {
    return new Cesium.UrlTemplateImageryProvider({
      url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png',
      subdomains: ['a', 'b', 'c', 'd'],
      credit: new Cesium.Credit('© OpenStreetMap contributors, © CARTO'),
      maximumLevel: 19,
    })
  }

  if (basemap === 'street') {
    return new Cesium.UrlTemplateImageryProvider({
      url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
      credit: new Cesium.Credit('© OpenStreetMap contributors'),
      maximumLevel: 19,
    })
  }

  // Dikkat: Esri şablonunda sıra {z}/{y}/{x} — Cesium {x}{y}{z} yer tutucularını destekler.
  return new Cesium.UrlTemplateImageryProvider({
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    credit: new Cesium.Credit('Esri, Maxar, Earthstar Geographics'),
    maximumLevel: 19,
  })
}

type Cursor = { lat: number; lon: number } | null

export function GlobeView() {
  const { t } = useTranslation()
  const containerRef = useRef<HTMLDivElement>(null)
  const viewerRef = useRef<Cesium.Viewer | null>(null)
  const quakeLayerRef = useRef<EarthquakeLayer | null>(null)
  const satLayerRef = useRef<SatelliteLayer | null>(null)
  const [cursor, setCursor] = useState<Cursor>(null)

  const basemap = useAppStore((s) => s.basemap)
  const quakeVisible = useAppStore((s) => s.layers.earthquakes)
  const satLayerOn = useAppStore((s) => s.layers.satellites)
  const isLive = useAppStore((s) => s.timeWindow.live)

  // Uydular yalnızca canlı modda gösterilir: TLE epoch'u bugüne aittir, SGP4 ile
  // geçmiş tarihe gitmek konumu ve yörünge izini anlamsızlaştırır.
  const satVisible = satLayerOn && isLive

  const earthquakes = useEarthquakes()
  const tle = useTle()

  // Viewer ve katmanlar yalnızca bir kez oluşturulur.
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

    quakeLayerRef.current = createEarthquakeLayer(viewer)
    satLayerRef.current = createSatelliteLayer(viewer)
    registerCamera(viewer)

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
      registerCamera(null)
      quakeLayerRef.current?.destroy()
      satLayerRef.current?.destroy()
      quakeLayerRef.current = null
      satLayerRef.current = null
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

  // Deprem verisi değişince entity'leri güncelle.
  useEffect(() => {
    if (!quakeLayerRef.current || !earthquakes.data) return
    quakeLayerRef.current.update(earthquakes.data.data)
  }, [earthquakes.data])

  // TLE değişince uydu entity'lerini kur.
  useEffect(() => {
    if (!satLayerRef.current || !tle.data) return
    satLayerRef.current.update(tle.data.data)
  }, [tle.data])

  // Katman anahtarları.
  useEffect(() => {
    quakeLayerRef.current?.setVisible(quakeVisible)
  }, [quakeVisible])

  useEffect(() => {
    satLayerRef.current?.setVisible(satVisible)
  }, [satVisible])

  return (
    <div className="absolute inset-0">
      <div ref={containerRef} className="h-full w-full" />

      {/* İmleç koordinatları — referans arayüzdeki sol alt köşe */}
      <div className="pointer-events-none absolute bottom-3 left-3 z-10 rounded border border-border bg-surface/80 px-2 py-1 font-mono text-[11px] text-text-dim backdrop-blur">
        {cursor ? (
          <>
            {Math.abs(cursor.lat).toFixed(2)}° {cursor.lat >= 0 ? 'N' : 'S'} ·{' '}
            {Math.abs(cursor.lon).toFixed(2)}° {cursor.lon >= 0 ? 'E' : 'W'}
          </>
        ) : (
          <span className="opacity-70">
            {t('cursor.lat')} / {t('cursor.lon')}
          </span>
        )}
      </div>

      {/* Veri kaynağı bilgisi (sayı artık sol paneldeki özette) */}
      {earthquakes.isError && (
        <div className="pointer-events-none absolute bottom-3 left-1/2 z-10 -translate-x-1/2 rounded border border-warn/40 bg-surface/85 px-2 py-1 text-[11px] text-warn backdrop-blur">
          {t('common.error')}
        </div>
      )}
    </div>
  )
}
