import 'cesium/Build/Cesium/Widgets/widgets.css'

import * as Cesium from 'cesium'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { useEarthquakes } from '../hooks/useEarthquakes'
import { useFires } from '../hooks/useFires'
import { useTle } from '../hooks/useTle'
import { useWeather } from '../hooks/useWeather'
import { createEarthquakeLayer, QUAKE_ID_PREFIX, type EarthquakeLayer } from '../layers/earthquakes'
import { createFireLayer, type FireLayer } from '../layers/fires'
import { createSatelliteLayer, type SatelliteLayer } from '../layers/satellites'
import { createWeatherLayer, type WeatherLayer } from '../layers/weather'
import { flyToPoint, registerCamera } from '../lib/camera'
import type { Earthquake } from '../services/api'
import { useAppStore, type BasemapId } from '../stores/appStore'
import { QuakeDetailCard } from './QuakeDetailCard'

/**
 * Harita altlıkları (base maps).
 *
 * Üçü de anahtarsız (keyless) çalışır — API anahtarı veya üyelik gerekmez:
 *  - satellite : Esri World Imagery (gerçek uydu görüntüsü)
 *  - dark      : Esri World Dark Gray (koyu tema, anahtarsız)
 *  - street    : OpenStreetMap standart
 *
 * Not 1: MapTiler kullanılmıyor çünkü anahtar olmadan 403 döndürüyor.
 * Not 2: CARTO kullanılmıyor — tile'lar artık "API KEY REQUIRED" placeholder döndürüyor.
 */
function createImageryProvider(basemap: BasemapId): Cesium.ImageryProvider {
  if (basemap === 'dark') {
    return new Cesium.UrlTemplateImageryProvider({
      url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
      credit: new Cesium.Credit('Esri, HERE, Garmin, © OpenStreetMap contributors'),
      maximumLevel: 16,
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
  const fireLayerRef = useRef<FireLayer | null>(null)
  const weatherLayerRef = useRef<WeatherLayer | null>(null)
  // Tıklama işleyicisi useEffect([]) içinde kurulduğu için güncel veriyi ref'ten okur.
  const quakesRef = useRef<Earthquake[]>([])
  const [cursor, setCursor] = useState<Cursor>(null)
  /** Harita karolari yukleniyor mu? (ilk yuklemede kullaniciya bilgi vermek icin) */
  const [tilesLoading, setTilesLoading] = useState(true)

  const basemap = useAppStore((s) => s.basemap)
  const quakeVisible = useAppStore((s) => s.layers.earthquakes)
  const satLayerOn = useAppStore((s) => s.layers.satellites)
  const fireVisible = useAppStore((s) => s.layers.fires)
  const weatherVisible = useAppStore((s) => s.layers.weather)
  const isLive = useAppStore((s) => s.timeWindow.live)

  // Uydular yalnızca canlı modda gösterilir: TLE epoch'u bugüne aittir, SGP4 ile
  // geçmiş tarihe gitmek konumu ve yörünge izini anlamsızlaştırır.
  const satVisible = satLayerOn && isLive

  const earthquakes = useEarthquakes()
  const tle = useTle()
  const fires = useFires()
  const weather = useWeather()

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
      // PERFORMANS: Sahne yalnızca değiştiğinde çizilir (kamera hareketi, veri güncellemesi).
      // Kapalıyken Cesium boşta bile 60 FPS çizim yapar -> CPU/GPU sürekli meşgul, fan hızlanır.
      requestRenderMode: true,
      // Saat ilerledikçe kendiliğinden çizim tetiklenmesin (varsayılan: 0.1 sn'de bir).
      maximumRenderTimeChange: Number.POSITIVE_INFINITY,
    })

    // Gece/gunduz aydinlatmasi KAPALI.
    // Acikken Dunya'nin gece tarafi tamamen karanlik oluyor; kullanici "harita yok" saniyor
    // (deprem noktalari gorunur ama zemin siyah kalir). Veri odakli bir haritada
    // her zaman aydinlik gorunum daha dogru.
    viewer.scene.globe.enableLighting = false
    viewer.scene.globe.showGroundAtmosphere = true
    viewer.scene.backgroundColor = Cesium.Color.fromCssColorString('#070d17')

    // ÖNEMLİ: derinlik testi kapalıyken kürenin *arkasındaki* noktalar önden görünür;
    // yakınlaştıkça ufukta kayıyor gibi görünürler. Açınca noktalar gerçek yerlerine kilitlenir.
    viewer.scene.globe.depthTestAgainstTerrain = true

    // KRİTİK: Cesium bir karo/asset hatasında TÜM çizim döngüsünü durdurur
    // ("Rendering has stopped") ve küre tamamen siyah kalır. renderError'a bir
    // dinleyici eklemek döngüyü canlı tutar; hatalı karo atlanır, gerisi çizilir.
    viewer.scene.renderError.addEventListener((_scene, error) => {
      console.warn('[cesium] render hatasi (dongu devam ediyor):', String(error))
      // Bir sonraki karede tekrar dene.
      window.requestAnimationFrame(() => {
        if (!viewer.isDestroyed()) viewer.scene.requestRender()
      })
    })

    // Başlangıç kamerası: Avrupa/Asya üzerinden genel bakış.
    viewer.camera.setView({
      destination: Cesium.Cartesian3.fromDegrees(28, 39, 14_000_000),
    })
    viewer.scene.requestRender()

    quakeLayerRef.current = createEarthquakeLayer(viewer)
    satLayerRef.current = createSatelliteLayer(viewer)
    fireLayerRef.current = createFireLayer(viewer)
    weatherLayerRef.current = createWeatherLayer(viewer)
    registerCamera(viewer)

    const handler = new Cesium.ScreenSpaceEventHandler(viewer.scene.canvas)

    // İmleç koordinatları (sol altta) + deprem noktası üzerindeyken "el" imleci.
    handler.setInputAction((movement: Cesium.ScreenSpaceEventHandler.MotionEvent) => {
      const cartesian = viewer.camera.pickEllipsoid(movement.endPosition, viewer.scene.globe.ellipsoid)
      if (!cartesian) {
        setCursor(null)
      } else {
        const carto = Cesium.Cartographic.fromCartesian(cartesian)
        setCursor({
          lat: Cesium.Math.toDegrees(carto.latitude),
          lon: Cesium.Math.toDegrees(carto.longitude),
        })
      }

      // Tıklanabilir bir deprem noktası üzerinde miyiz?
      const picked = viewer.scene.pick(movement.endPosition) as
        | { id?: Cesium.Entity }
        | undefined
      const pickedId = picked?.id?.id
      viewer.scene.canvas.style.cursor =
        typeof pickedId === 'string' && pickedId.startsWith(QUAKE_ID_PREFIX) ? 'pointer' : ''
    }, Cesium.ScreenSpaceEventType.MOUSE_MOVE)

    // Deprem noktasına tıkla -> detay panelini aç + kamerayı oraya uçur.
    handler.setInputAction((click: Cesium.ScreenSpaceEventHandler.PositionedEvent) => {
      const picked = viewer.scene.pick(click.position) as { id?: Cesium.Entity } | undefined
      const entity = picked?.id
      const id = entity?.id

      // Boş alana tıklama: seçimi temizle (vurgu abonelikten otomatik temizlenir).
      if (!entity || typeof id !== 'string' || !id.startsWith(QUAKE_ID_PREFIX)) {
        useAppStore.getState().setSelectedQuake(null)
        return
      }

      // Entity'de yalnızca konum/magnitüd var; tam kayıt (yer adı, USGS linki) veri
      // listesinde durur. id -> kayıt eşleşmesi oradan yapılır.
      const quakeId = id.slice(QUAKE_ID_PREFIX.length)
      const quake = quakesRef.current.find((q) => q.id === quakeId)
      if (!quake) return

      // Vurgu, store aboneliği üzerinden uygulanır (tek kaynak).
      useAppStore.getState().setSelectedQuake(quake)
      flyToPoint(quake.lon, quake.lat, 900_000, 1.4)
    }, Cesium.ScreenSpaceEventType.LEFT_CLICK)

    viewerRef.current = viewer

    // Teshis kancasi: canli sitede de viewer'a erisilebilsin.
    // (Yalnizca referans tutar, veri sizintisi yok; hata ayiklama ve otomatik test icin.)
    ;(window as unknown as Record<string, unknown>).__globeViewer = viewer
    ;(window as unknown as Record<string, unknown>).Cesium = Cesium

    return () => {
      handler.destroy()
      registerCamera(null)
      quakeLayerRef.current?.destroy()
      satLayerRef.current?.destroy()
      fireLayerRef.current?.destroy()
      weatherLayerRef.current?.destroy()
      quakeLayerRef.current = null
      satLayerRef.current = null
      fireLayerRef.current = null
      weatherLayerRef.current = null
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

    // Koyu temada zemin Esri Dark Gray; ülke/şehir adları için Esri etiket katmanı eklenir.
    if (basemap === 'dark') {
      viewer.imageryLayers.addImageryProvider(
        new Cesium.UrlTemplateImageryProvider({
          url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}',
          maximumLevel: 16,
        }),
      )
    }

    viewer.scene.requestRender()
  }, [basemap])

  // requestRenderMode açıkken harita karoları yüklendiğinde otomatik çizim garanti değil.
  // Karo yükleme ilerlemesini dinleyip her değişimde tek kare çizdir.
  useEffect(() => {
    const viewer = viewerRef.current
    if (!viewer) return

    const remove = viewer.scene.globe.tileLoadProgressEvent.addEventListener((queued) => {
      // Kuyrukta karo varsa harita hala yukleniyor demektir.
      setTilesLoading(queued > 0)
      if (document.hidden) return
      // Kuyruk azalırken de çiz: ilerlemeyi kullanıcı görsün.
      viewer.scene.requestRender()
      if (queued === 0) {
        // Son karo geldiğinde birkaç kare daha çiz (gecikmeli karo yüklemeleri için).
        window.setTimeout(() => {
          if (!viewer.isDestroyed()) viewer.scene.requestRender()
        }, 250)
      }
    })

    return () => {
      remove()
    }
  }, [])

  // Seçim değişince vurgu (boyut/halka) güncellensin.
  useEffect(() => {
    const unsubscribe = useAppStore.subscribe((state, prev) => {
      if (state.selectedQuake?.id === prev.selectedQuake?.id) return
      quakeLayerRef.current?.setSelected(
        state.selectedQuake ? `${QUAKE_ID_PREFIX}${state.selectedQuake.id}` : null,
      )
      viewerRef.current?.scene.requestRender()
    })
    return unsubscribe
  }, [])

  // Deprem verisi değişince entity'leri güncelle.
  useEffect(() => {
    if (!quakeLayerRef.current || !earthquakes.data) return
    const items = earthquakes.data.data
    quakesRef.current = items
    quakeLayerRef.current.update(items)

    // Yenileme sonrası seçimi koru; kayıt pencereden düştüyse seçimi temizle.
    const selected = useAppStore.getState().selectedQuake
    if (selected) {
      const stillThere = items.find((q) => q.id === selected.id)
      if (stillThere) {
        quakeLayerRef.current.setSelected(`${QUAKE_ID_PREFIX}${selected.id}`)
      } else {
        useAppStore.getState().setSelectedQuake(null)
      }
    }

    // requestRenderMode açık: yeni entity'ler görünsün diye tek kare çizdir.
    viewerRef.current?.scene.requestRender()
  }, [earthquakes.data])

  // TLE değişince uydu entity'lerini kur.
  useEffect(() => {
    if (!satLayerRef.current || !tle.data) return
    satLayerRef.current.update(tle.data.data)
    viewerRef.current?.scene.requestRender()
  }, [tle.data])

  // Yangın verisi değişince entity'leri güncelle.
  useEffect(() => {
    if (!fireLayerRef.current || !fires.data) return
    fireLayerRef.current.update(fires.data.data)
    viewerRef.current?.scene.requestRender()
  }, [fires.data])

  // Hava durumu verisi değişince entity'leri güncelle.
  useEffect(() => {
    if (!weatherLayerRef.current || !weather.data) return
    weatherLayerRef.current.update(weather.data.data)
    viewerRef.current?.scene.requestRender()
  }, [weather.data])

  // Katman anahtarları.
  useEffect(() => {
    quakeLayerRef.current?.setVisible(quakeVisible)
    viewerRef.current?.scene.requestRender()
  }, [quakeVisible])

  useEffect(() => {
    satLayerRef.current?.setVisible(satVisible)
    viewerRef.current?.scene.requestRender()
  }, [satVisible])

  useEffect(() => {
    fireLayerRef.current?.setVisible(fireVisible)
    viewerRef.current?.scene.requestRender()
  }, [fireVisible])

  useEffect(() => {
    weatherLayerRef.current?.setVisible(weatherVisible)
    viewerRef.current?.scene.requestRender()
  }, [weatherVisible])

  // Uydular sürekli hareket eder. requestRenderMode her kareyi çizmediği için,
  // yalnızca uydu katmanı açıkken 5 FPS'lik bir yenileme döngüsü çalıştırılır.
  // (Kapalıyken boşta hiç çizim yapılmaz -> fan sessiz.)
  useEffect(() => {
    if (!satVisible) return

    const id = window.setInterval(() => {
      const viewer = viewerRef.current
      if (!viewer || viewer.isDestroyed()) return
      // Sekme arka plandaysa çizim yapma.
      if (document.hidden) return
      viewer.scene.requestRender()
    }, 200)

    return () => window.clearInterval(id)
  }, [satVisible])

  return (
    <div className="absolute inset-0">
      <div ref={containerRef} className="h-full w-full" />

      {/* Harita karolari yuklenirken kucuk gosterge (ilk acilis yavas olabiliyor) */}
      {tilesLoading && (
        <div className="pointer-events-none absolute left-1/2 top-3 z-10 -translate-x-1/2 rounded border border-border bg-surface/90 px-2.5 py-1 text-[11px] text-text-dim shadow backdrop-blur">
          <span className="mr-1.5 inline-block h-2 w-2 animate-pulse rounded-full bg-accent" />
          {t('globe.loadingTiles')}
        </div>
      )}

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

      {/* Seçili depremin ayrıntıları */}
      <QuakeDetailCard />
    </div>
  )
}
