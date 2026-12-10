import 'cesium/Build/Cesium/Widgets/widgets.css'

import {
  ApproximateTerrainHeights,
  Cartesian2,
  Cartesian3,
  Cartographic,
  Color,
  Credit,
  EllipsoidTerrainProvider,
  EllipsoidalOccluder,
  Entity,
  type ImageryProvider,
  Math as CesiumMath,
  SceneTransforms,
  ScreenSpaceEventHandler,
  ScreenSpaceEventType,
  UrlTemplateImageryProvider,
  Viewer,
} from 'cesium'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { useEarthquakes } from '../hooks/useEarthquakes'
import { useFires } from '../hooks/useFires'
import { useFlights } from '../hooks/useFlights'
import { useOutages } from '../hooks/useOutages'
import { useTle } from '../hooks/useTle'
import { useWeather } from '../hooks/useWeather'
import { createEarthquakeLayer, QUAKE_ID_PREFIX, type EarthquakeLayer } from '../layers/earthquakes'
import { createFireLayer, FIRE_ID_PREFIX, type FireLayer } from '../layers/fires'
import { createFlightLayer, FLIGHT_ID_PREFIX, type FlightLayer } from '../layers/flights'
import { createOutageLayer, OUTAGE_ID_PREFIX, type OutageLayer } from '../layers/outages'
import { createSatelliteLayer, type SatelliteLayer } from '../layers/satellites'
import { createWeatherLayer, WEATHER_ID_PREFIX, type WeatherLayer } from '../layers/weather'
import { clearPendingFly, flyToPoint, peekPendingFly, registerCamera } from '../lib/camera'
import type { Earthquake, FireEvent, Flight, OutageEvent, WeatherPoint } from '../services/api'
import { useAppStore, type BasemapId } from '../stores/appStore'
import { FireDetailCard } from './FireDetailCard'
import { OutageDetailCard } from './OutageDetailCard'
import { QuakeDetailCard } from './QuakeDetailCard'

/**
 * Harita altlıkları (base maps).
 *
 * Hepsi anahtarsız (keyless) çalışır — API anahtarı veya üyelik gerekmez:
 *  - satellite : Esri World Imagery (z19'a kadar detay, yakınlaşmada en iyi)
 *  - sentinel  : Sentinel-2 cloudless 2024 (bulutsuz, parlak; z13'te biter)
 *  - dark      : Esri World Dark Gray (koyu tema, anahtarsız)
 *  - street    : OpenStreetMap standart
 *
 * Neden iki uydu seçeneği: Sentinel-2 küresel görünümde çok daha temiz
 * (bulutsuz mozaik, tarla dokusu görünür) ama yalnızca z13'e kadar veri var.
 * Esri ise yakınlaşmada z19'a kadar detay verir. Kullanıcı seçer.
 *
 * Not 1: MapTiler kullanılmıyor çünkü anahtar olmadan 403 döndürüyor.
 * Not 2: CARTO kullanılmıyor — tile'lar "API KEY REQUIRED" placeholder döndürüyor.
 * Not 3: Google Earth görüntüleri KULLANILMIYOR — Google ToS ihlali olur
 *        (resmi yol ücretli Maps Platform + Maxar/Airbus lisansı gerektirir).
 */
function createImageryProvider(basemap: BasemapId): ImageryProvider {
  if (basemap === 'dark') {
    return new UrlTemplateImageryProvider({
      url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
      credit: new Credit('Esri, HERE, Garmin, © OpenStreetMap contributors'),
      maximumLevel: 16,
    })
  }
  if (basemap === 'street') {
    return new UrlTemplateImageryProvider({
      url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
      credit: new Credit('© OpenStreetMap contributors'),
      maximumLevel: 19,
    })
  }
  if (basemap === 'sentinel') {
    // EOX Sentinel-2 cloudless 2024 mozaiği (CC BY-NC-SA 4.0).
    // Şablon sırası {z}/{y}/{x} — EOX WMTS TileMatrix satır/kolon sırası.
    return new UrlTemplateImageryProvider({
      url: 'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2024_3857/default/g/{z}/{y}/{x}.jpg',
      credit: new Credit('Sentinel-2 cloudless 2024 · EOX IT Services (CC BY-NC-SA 4.0)'),
      // Mozaik z13'te bitiyor; üstünde Cesium otomatik olarak z13'ü büyütür.
      maximumLevel: 13,
    })
  }

  // Dikkat: Esri şablonunda sıra {z}/{y}/{x} — Cesium {x}{y}{z} yer tutucularını destekler.
  return new UrlTemplateImageryProvider({
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    credit: new Credit('Esri, Maxar, Earthstar Geographics'),
    maximumLevel: 19,
  })
}

type Cursor = { lat: number; lon: number } | null

/**
 * Cesium kredi/atıf kutusunu oluşturur.
 *
 * Neden gerekli: Sentinel-2 cloudless mozaiği **CC BY-NC-SA 4.0** lisanslıdır ve
 * kaynak belirtmek zorunludur. Esri görüntüleri de atıf ister.
 *
 * NEDEN AYRI KUTU: Cesium, verdiğimiz elemanın içine kendi yapısını kurup
 * hem `className`'i hem `style`'ı eziyor — ölçüldü: eleman 0×0 kalıyordu,
 * yani atıf görünmüyordu (lisans ihlali). Bu yüzden Cesium'a görünmez bir kap
 * veriyoruz; atıf metnini kendimiz okuyup SABİT bir kutuda gösteriyoruz.
 */
export const CREDIT_HOST_ID = 'globe-credit-host'

function createCreditContainer(): HTMLElement {
  const el = document.createElement('div')
  // Cesium bu elemanı kullanır ama görünmez kalır.
  el.id = CREDIT_HOST_ID
  el.style.display = 'none'
  return el
}

export function GlobeView() {
  const { t } = useTranslation()
  const containerRef = useRef<HTMLDivElement>(null)
  const viewerRef = useRef<Viewer | null>(null)
  const quakeLayerRef = useRef<EarthquakeLayer | null>(null)
  const satLayerRef = useRef<SatelliteLayer | null>(null)
  const fireLayerRef = useRef<FireLayer | null>(null)
  const weatherLayerRef = useRef<WeatherLayer | null>(null)
  const flightLayerRef = useRef<FlightLayer | null>(null)
  const outageLayerRef = useRef<OutageLayer | null>(null)
  // Tıklama işleyicisi useEffect([]) içinde kurulduğu için güncel veriyi ref'ten okur.
  const quakesRef = useRef<Earthquake[]>([])
  const firesRef = useRef<FireEvent[]>([])
  const weatherRef = useRef<WeatherPoint[]>([])
  const flightsRef = useRef<Flight[]>([])
  const outagesRef = useRef<OutageEvent[]>([])
  const [cursor, setCursor] = useState<Cursor>(null)
  /** Görünür atıf metni (Cesium'un kredisini okuyup burada gösteriyoruz). */
  const [credit, setCredit] = useState('')
  /** Harita karolari yukleniyor mu? (ilk yuklemede kullaniciya bilgi vermek icin) */
  const [tilesLoading, setTilesLoading] = useState(true)
  /**
   * Yukleme ilerlemesi (0-100). Kuyruktaki karo sayisinin gorulen en yuksek degere
   * oranindan hesaplanir; tam biter bilinmedigi icin %95'te durur, `tilesLoading`
   * false olunca %100'e cikar.
   */
  const [progress, setProgress] = useState(0)
  const peakQueueRef = useRef(1)

  const basemap = useAppStore((s) => s.basemap)
  const quakeVisible = useAppStore((s) => s.layers.earthquakes)
  const satLayerOn = useAppStore((s) => s.layers.satellites)
  const fireVisible = useAppStore((s) => s.layers.fires)
  const weatherVisible = useAppStore((s) => s.layers.weather)
  const flightVisible = useAppStore((s) => s.layers.flights)
  const outageVisible = useAppStore((s) => s.layers.outages)
  const isLive = useAppStore((s) => s.timeWindow.live)

  // Uydular yalnızca canlı modda gösterilir: TLE epoch'u bugüne aittir, SGP4 ile
  // geçmiş tarihe gitmek konumu ve yörünge izini anlamsızlaştırır.
  const satVisible = satLayerOn && isLive

  const earthquakes = useEarthquakes()
  const tle = useTle()
  const fires = useFires()
  const weather = useWeather()
  const flights = useFlights()
  const outages = useOutages()

  // Viewer ve katmanlar yalnızca bir kez oluşturulur.
  useEffect(() => {
    if (!containerRef.current) return

    // `Assets/approximateTerrainHeights.json` (98 KB) indirimini engelle.
    // Bu dosya yalnızca arazi yüksekliği tahmini için kullanılıyor; düz elipsoid +
    // 2D karolarla çalıştığımız için gerekmiyor.
    // NOT: Viewer oluşmadan ÖNCE yapılmalı — Cesium ilk çağrıda promise'i önbelleğe alıyor.
    try {
      ApproximateTerrainHeights._initPromise = Promise.resolve()
      ApproximateTerrainHeights.initialize = () => Promise.resolve()
      ApproximateTerrainHeights._terrainHeights = {}
    } catch {
      /* iç API değişirse sessizce geç: sadece 98 KB'lık bir optimizasyon */
    }

    const viewer = new Viewer(containerRef.current, {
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
      // Kredi (atıf) metni GÖRÜNÜR olmalı: Sentinel-2 mozaiği CC BY-NC-SA 4.0
      // ve Esri görüntüleri atıf ister. Cesium kredileri bu elemana yazar.
      // Sol alta, imleç koordinatlarının hemen üstüne yerleştiriyoruz.
      creditContainer: createCreditContainer(),

      // YILDIZ ARKA PLANI KAPALI.
      // SkyBox 6 yüz + 6 doku dosyası (≈850 KB) indiriyor ve sadece süs.
      // Onun yerine düz koyu zemin rengi kullanılıyor (aşağıda backgroundColor).
      skyBox: false,
      skyAtmosphere: false,

      // ARAZİ (terrain) KAPALI — düz elipsoid.
      // Varsayılan terrain, `approximateTerrainHeights.json` (98 KB) indirir ve
      // bu proje yükseklik verisi kullanmıyor. Elipsoid hem daha hızlı hem yeterli.
      terrainProvider: new EllipsoidTerrainProvider(),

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
    viewer.scene.backgroundColor = Color.fromCssColorString('#070d17')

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
      destination: Cartesian3.fromDegrees(28, 39, 14_000_000),
    })
    viewer.scene.requestRender()

    // Atıf metnini Cesium'un görünmez kabından okuyup kendi kutumuzda göster.
    // (Cesium'un kendi kutusu 0×0 kalıyordu — ölçüldü. Sentinel-2 CC BY-NC-SA
    // olduğu için atıf görünür olmak ZORUNDA.)
    // Cesium metni asenkron yazdığı için effect sırasına güvenmiyoruz:
    // ilk birkaç saniye periyodik oku, değişince state'i güncelle.
    let creditTimer: ReturnType<typeof setInterval> | null = null
    const readCredits = (): void => {
      const host = document.getElementById(CREDIT_HOST_ID)
      const next = (host?.textContent ?? '')
        .replace(/\s+/g, ' ')
        .replace('Data provided by:', '')
        .replace(/^×/, '')
        .trim()
      if (next) {
        setCredit((prev) => (prev === next ? prev : next))
        if (creditTimer) {
          clearInterval(creditTimer)
          creditTimer = null
        }
      }
    }
    readCredits()
    creditTimer = setInterval(readCredits, 400)
    // 8 sn sonra durdur (kredi değişmez).
    window.setTimeout(() => {
      if (creditTimer) {
        clearInterval(creditTimer)
        creditTimer = null
      }
    }, 8000)

    quakeLayerRef.current = createEarthquakeLayer(viewer)
    satLayerRef.current = createSatelliteLayer(viewer)
    fireLayerRef.current = createFireLayer(viewer)
    weatherLayerRef.current = createWeatherLayer(viewer)
    flightLayerRef.current = createFlightLayer(viewer)
    outageLayerRef.current = createOutageLayer(viewer)

    // İlk render işareti: sahne hazır olmadan flyTo çağrılırsa uçuş dakikalar
    // sürebiliyor (ölçüldü). postRender her çizimde tetiklenir.
    let hasRendered = false
    const removeFirstRender = viewer.scene.postRender.addEventListener(() => {
      hasRendered = true
    })

    // Panellerin haritaya erişebilmesi için köprüye uygulama kaydet.
    // (Paneller Cesium'u import etmez — bkz. lib/camera.ts)
    //
    // Uçuş, ÖLÇÜLMÜŞ üç tuzak nedeniyle katmanlı çalışır:
    //  1) `requestRenderMode: true` iken `camera.flyTo` tween'i ilerlemiyor.
    //  2) Sahne ilk karesini çizmeden flyTo çağrılırsa uçuş dakikalarca sürüyor
    //     (ölçüm: 1,2 sn'lik uçuş 30 sn+; sahne hazırken aynı uçuş 1 sn).
    //  3) Mobilde GlobeView ilk kez indirilir; sahne saniyelerce hazır olmaz.
    // Strateji: sahne hazır olana kadar bekle (render isteyerek), sonra yumuşak
    // uçuş başlat; uçuş hedefe ulaşmadıysa anında setView ile tamamla.
    const doFly = (lon: number, lat: number, height: number, duration: number): void => {
      if (viewer.isDestroyed()) return
      const target = Cartesian3.fromDegrees(lon, lat, height)

      const applyInstantly = (): void => {
        if (viewer.isDestroyed()) return
        clearPendingFly()
        viewer.camera.setView({ destination: target })
        viewer.scene.requestRenderMode = false
        viewer.scene.requestRender()
        window.setTimeout(() => {
          if (!viewer.isDestroyed()) viewer.scene.requestRenderMode = true
        }, 400)
      }

      // Sahne hazır olana kadar bekle (en fazla ~10 sn), her turda render iste.
      let tries = 0
      const waitReady = (): void => {
        if (viewer.isDestroyed()) return
        viewer.scene.requestRender()

        if (!hasRendered && tries < 100) {
          tries++
          window.setTimeout(waitReady, 100)
          return
        }

        // Hazır: yumuşak uçuş.
        clearPendingFly()
        viewer.scene.requestRenderMode = false
        viewer.scene.requestRender()

        const restore = () => {
          if (!viewer.isDestroyed()) viewer.scene.requestRenderMode = true
        }

        viewer.camera.flyTo({
          destination: target,
          duration,
          complete: restore,
          cancel: restore,
        })

        // GARANTİ: uçuş hedefe varmadıysa (tween ilerlemediyse) anında tamamla.
        // 1 km'den uzaksa "varmadı" sayılır.
        window.setTimeout(() => {
          if (viewer.isDestroyed()) return
          const d = Cartesian3.distance(viewer.camera.position, target)
          if (d > 1000) applyInstantly()
        }, duration * 1000 + 1200)
      }

      waitReady()
    }

    registerCamera({
      flyTo: doFly,
      requestRender: () => {
        if (!viewer.isDestroyed()) viewer.scene.requestRender()
      },
    })

    // Harita açılmadan ÖNCE bir uçuş istendi mi? (tablo → "Haritada göster")
    // Handler kaydedildi; bekleyen isteği oku ve uygula (silmeden: StrictMode
    // ikinci mount'unda da uygulanabilsin; doFly başlayınca temizler).
    const pendingFlight = peekPendingFly()
    if (pendingFlight) {
      doFly(pendingFlight.lon, pendingFlight.lat, pendingFlight.height, pendingFlight.duration)
    }

    const handler = new ScreenSpaceEventHandler(viewer.scene.canvas)

    // İmleç koordinatları (sol altta) + deprem noktası üzerindeyken "el" imleci.
    handler.setInputAction((movement: ScreenSpaceEventHandler.MotionEvent) => {
      const cartesian = viewer.camera.pickEllipsoid(movement.endPosition, viewer.scene.globe.ellipsoid)
      if (!cartesian) {
        setCursor(null)
      } else {
        const carto = Cartographic.fromCartesian(cartesian)
        setCursor({
          lat: CesiumMath.toDegrees(carto.latitude),
          lon: CesiumMath.toDegrees(carto.longitude),
        })
      }

      // Tıklanabilir bir nesne (deprem, yangın, hava) üzerinde miyiz?
      const picked = viewer.scene.pick(movement.endPosition) as
        | { id?: Entity }
        | undefined
      const pickedId = picked?.id?.id
      const clickable =
        typeof pickedId === 'string' &&
        (pickedId.startsWith(QUAKE_ID_PREFIX) ||
          pickedId.startsWith(FIRE_ID_PREFIX) ||
          pickedId.startsWith(WEATHER_ID_PREFIX) ||
          pickedId.startsWith(OUTAGE_ID_PREFIX) ||
          pickedId.startsWith(FLIGHT_ID_PREFIX))
      viewer.scene.canvas.style.cursor = clickable ? 'pointer' : ''
    }, ScreenSpaceEventType.MOUSE_MOVE)

    // Deprem noktasına tıkla -> detay panelini aç + kamerayı oraya uçur.
    handler.setInputAction((click: ScreenSpaceEventHandler.PositionedEvent) => {
      const picked = viewer.scene.pick(click.position) as { id?: Entity } | undefined
      const entity = picked?.id
      const id = entity?.id
      const store = useAppStore.getState()

      // Boş alana tıklama: tüm seçimleri temizle.
      if (!entity || typeof id !== 'string') {
        store.setSelectedQuake(null)
        store.setSelectedFire(null)
        store.setSelectedOutage(null)
        return
      }

      // --- Deprem ---
      if (id.startsWith(QUAKE_ID_PREFIX)) {
        const quakeId = id.slice(QUAKE_ID_PREFIX.length)
        const quake = quakesRef.current.find((q) => q.id === quakeId)
        if (!quake) return

        store.setSelectedQuake(quake)
        flyToPoint(quake.lon, quake.lat, 900_000, 1.4)
        return
      }

      // --- Yangın ---
      if (id.startsWith(FIRE_ID_PREFIX)) {
        const fireId = id.slice(FIRE_ID_PREFIX.length)
        const fire = firesRef.current.find((f) => f.id === fireId)
        if (!fire) return

        store.setSelectedFire(fire)
        flyToPoint(fire.lon, fire.lat, 700_000, 1.4)
        return
      }

      // --- İnternet kesintisi ---
      if (id.startsWith(OUTAGE_ID_PREFIX)) {
        const outageId = id.slice(OUTAGE_ID_PREFIX.length)
        const outage = outagesRef.current.find((o) => o.id === outageId)
        if (!outage) return

        store.setSelectedOutage(outage)
        flyToPoint(outage.lon, outage.lat, 2_500_000, 1.4)
        return
      }

      // --- Hava durumu ---
      if (id.startsWith(WEATHER_ID_PREFIX)) {
        const weatherId = id.slice(WEATHER_ID_PREFIX.length)
        const point = weatherRef.current.find((w) => w.id === weatherId)
        if (!point) return

        // Hava noktasının kendi detay kartı yok; kamera yaklaşıp bilgi balonu açılır.
        flyToPoint(point.lon, point.lat, 400_000, 1.2)
        return
      }

      // --- Uçuş ---
      if (id.startsWith(FLIGHT_ID_PREFIX)) {
        const icao = id.slice(FLIGHT_ID_PREFIX.length)
        const flight = flightsRef.current.find((f) => f.icao24 === icao)
        if (!flight) return

        flyToPoint(flight.lon, flight.lat, 300_000, 1.2)
        return
      }
    }, ScreenSpaceEventType.LEFT_CLICK)

    viewerRef.current = viewer

    // Teshis kancasi: canli sitede de viewer'a erisilebilsin.
    // (Yalnizca referans tutar, veri sizintisi yok; hata ayiklama ve otomatik test icin.)
    ;(window as unknown as Record<string, unknown>).__globeViewer = viewer
    ;(window as unknown as Record<string, unknown>).Cesium = {
      Cartesian2,
      Cartesian3,
      Cartographic,
      EllipsoidalOccluder,
      SceneTransforms,
      Math: CesiumMath,
    }

    return () => {
      handler.destroy()
      removeFirstRender()
      registerCamera(null)
      quakeLayerRef.current?.destroy()
      satLayerRef.current?.destroy()
      fireLayerRef.current?.destroy()
      weatherLayerRef.current?.destroy()
      flightLayerRef.current?.destroy()
      outageLayerRef.current?.destroy()
      quakeLayerRef.current = null
      satLayerRef.current = null
      fireLayerRef.current = null
      weatherLayerRef.current = null
      flightLayerRef.current = null
      outageLayerRef.current = null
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

    // Atıf metni altlık değişince değişir; yeniden oku.
    const host = document.getElementById('globe-credit-host')
    setCredit(
      (host?.textContent ?? '')
        .replace(/\s+/g, ' ')
        .replace('Data provided by:', '')
        .replace(/^×/, '')
        .trim(),
    )

    // Koyu temada zemin Esri Dark Gray; ülke/şehir adları için Esri etiket katmanı eklenir.
    if (basemap === 'dark') {
      viewer.imageryLayers.addImageryProvider(
        new UrlTemplateImageryProvider({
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

    // Başlangıç anı: ilerleme hem geçen süreye hem kuyruk durumuna göre hesaplanır.
    const startedAt = Date.now()
    // Tipik bir ilk yükleme ~25-35 sn. Süre tabanlı tahmin bu aralığı kapsar,
    // gerçek bitiş (queued === 0) her zaman %100 yapar.
    const EXPECTED_MS = 30_000
    // Karo kuyruğu bu süreden sonra boşalırsa harita yüklendi sayılır.
    let done = false

    const tick = setInterval(() => {
      if (done) return
      const elapsed = Date.now() - startedAt
      // %2 ile %95 arasında yavaşça ilerleyen bir tahmin (hiç donuk görünmesin).
      const byTime = Math.min(95, 2 + Math.round((elapsed / EXPECTED_MS) * 90))
      setProgress((prev) => (prev > byTime ? prev : byTime))
    }, 500)

    const remove = viewer.scene.globe.tileLoadProgressEvent.addEventListener((queued) => {
      // ÖNEMLİ: `queued === 0` tek başına "bitti" demek DEĞİL. Cesium ilk kareyi
      // çizmeden önce de kuyruk 0 olabilir. En az bir karo çizilmiş olmalı.
      // (`_surface` Cesium iç API'si; tip tanımında yok ama runtime'da var.)
      const surface = (viewer.scene.globe as unknown as {
        _surface?: { _tilesToRender?: unknown[] }
      })._surface
      const tilesRendered = surface?._tilesToRender?.length ?? 0
      const finished = queued === 0 && tilesRendered > 0

      if (finished) {
        done = true
        setProgress(100)
        // %100'ü kısa süre gösterip kapat (ani kaybolmasın).
        window.setTimeout(() => setTilesLoading(false), 400)
      } else if (queued > 0) {
        setTilesLoading(true)
        if (queued > peakQueueRef.current) peakQueueRef.current = queued
        const byQueue = Math.round((1 - queued / peakQueueRef.current) * 90)
        setProgress((prev) => Math.max(prev, Math.min(95, byQueue)))
      }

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
      done = true
      clearInterval(tick)
      remove()
    }
  }, [])

  // Seçim değişince vurgu (boyut/halka) güncellensin.
  useEffect(() => {
    const unsubscribe = useAppStore.subscribe((state, prev) => {
      if (state.selectedQuake?.id !== prev.selectedQuake?.id) {
        quakeLayerRef.current?.setSelected(
          state.selectedQuake ? `${QUAKE_ID_PREFIX}${state.selectedQuake.id}` : null,
        )
        viewerRef.current?.scene.requestRender()
      }

      if (state.selectedFire?.id !== prev.selectedFire?.id) {
        fireLayerRef.current?.setSelected(
          state.selectedFire ? `${FIRE_ID_PREFIX}${state.selectedFire.id}` : null,
        )
        viewerRef.current?.scene.requestRender()
      }

      if (state.selectedOutage?.id !== prev.selectedOutage?.id) {
        outageLayerRef.current?.setSelected(
          state.selectedOutage ? `${OUTAGE_ID_PREFIX}${state.selectedOutage.id}` : null,
        )
        viewerRef.current?.scene.requestRender()
      }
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
    const items = fires.data.data
    firesRef.current = items
    fireLayerRef.current.update(items)

    // Seçili yangın listede kaldıysa koru, düştüyse temizle.
    const selected = useAppStore.getState().selectedFire
    if (selected && !items.some((f) => f.id === selected.id)) {
      useAppStore.getState().setSelectedFire(null)
    }

    viewerRef.current?.scene.requestRender()
  }, [fires.data])

  // Hava durumu verisi değişince entity'leri güncelle.
  useEffect(() => {
    if (!weatherLayerRef.current || !weather.data) return
    weatherRef.current = weather.data.data
    weatherLayerRef.current.update(weather.data.data)
    viewerRef.current?.scene.requestRender()
  }, [weather.data])

  // Uçuş verisi değişince entity'leri güncelle.
  useEffect(() => {
    if (!flightLayerRef.current || !flights.data) return
    flightsRef.current = flights.data.data
    flightLayerRef.current.update(flights.data.data)
    viewerRef.current?.scene.requestRender()
  }, [flights.data])

  // Kesinti verisi değişince entity'leri güncelle.
  useEffect(() => {
    if (!outageLayerRef.current || !outages.data) return
    const items = outages.data.data
    outagesRef.current = items
    outageLayerRef.current.update(items)

    // Seçili kesinti listede kaldıysa koru, düştüyse temizle.
    const selected = useAppStore.getState().selectedOutage
    if (selected && !items.some((o) => o.id === selected.id)) {
      useAppStore.getState().setSelectedOutage(null)
    }

    viewerRef.current?.scene.requestRender()
  }, [outages.data])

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

  useEffect(() => {
    flightLayerRef.current?.setVisible(flightVisible)
    viewerRef.current?.scene.requestRender()
  }, [flightVisible])

  useEffect(() => {
    outageLayerRef.current?.setVisible(outageVisible)
    viewerRef.current?.scene.requestRender()
  }, [outageVisible])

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
      {/* relative: Cesium'un kredi kutusu (atıf) absolute konumlanıyor. */}
      <div ref={containerRef} className="relative h-full w-full" />

      {/* Harita yukleme ilerlemesi — kullanici ne kadar bekleyecegini bilsin */}
      {tilesLoading && (
        <div className="pointer-events-none absolute left-1/2 top-3 z-10 w-56 -translate-x-1/2 rounded border border-border bg-surface/95 px-3 py-2 shadow-lg backdrop-blur">
          <div className="mb-1.5 flex items-baseline justify-between text-[10px]">
            <span className="text-text-dim">{t('globe.loadingTiles')}</span>
            <span className="font-mono text-accent">{progress}%</span>
          </div>
          <div className="h-1 overflow-hidden rounded-full bg-surface-2">
            <div
              className="h-full rounded-full bg-accent transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="mt-1.5 text-[9px] leading-snug text-text-dim">
            {t('globe.loadingHint')}
          </div>
        </div>
      )}

      {/* Atıf (lisans şartı) — Sentinel-2 CC BY-NC-SA 4.0 */}
      {credit && (
        <div className="pointer-events-none absolute bottom-9 left-3 z-10 max-w-[52%] text-[9px] leading-tight text-text-dim/85">
          {credit}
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

      {/* Seçili nesnenin ayrıntıları */}
      <QuakeDetailCard />
      <FireDetailCard />
      <OutageDetailCard />
    </div>
  )
}
