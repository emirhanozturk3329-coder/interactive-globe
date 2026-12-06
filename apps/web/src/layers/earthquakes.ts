import {
  Cartesian3,
  ConstantProperty,
  CustomDataSource,
  HeightReference,
  PropertyBag,
  Viewer,
} from 'cesium'

import { circleMarker, markerSize } from '../lib/markers'
import type { Earthquake } from '../services/api'

/**
 * Deprem katmanı: Cesium CustomDataSource içinde nokta entity'leri.
 * Veri değiştiğinde entity'ler yeniden kurulur (300-800 nokta için yeterince hızlı).
 *
 * İşaretçiler `billboard` + canvas sprite kullanır: Cesium'un `point` grafiği
 * kare çizdiği için daireler pürüzlü görünüyordu (bkz. lib/markers.ts).
 */

const PALETTE: { min: number; color: string; size: number }[] = [
  { min: 6.0, color: '#ef5f6b', size: 20 },
  { min: 5.0, color: '#f5754a', size: 16 },
  { min: 4.0, color: '#f5b44a', size: 13 },
  { min: 0.0, color: '#2fd4c4', size: 10 },
]

export function magnitudeStyle(mag: number) {
  return PALETTE.find((p) => mag >= p.min) ?? PALETTE[PALETTE.length - 1]
}

/** Entity id ön eki — tıklama işleyicisi bu ön ekle deprem noktalarını ayırt eder. */
export const QUAKE_ID_PREFIX = 'eq-'

export type EarthquakeLayer = {
  update: (items: Earthquake[]) => void
  setVisible: (visible: boolean) => void
  /** Seçili depremi görsel olarak öne çıkarır (büyütür). */
  setSelected: (entityId: string | null) => void
  destroy: () => void
}

export function createEarthquakeLayer(viewer: Viewer): EarthquakeLayer {
  const dataSource = new CustomDataSource('earthquakes')
  void viewer.dataSources.add(dataSource)

  return {
    update(items) {
      dataSource.entities.removeAll()

      for (const quake of items) {
        const style = magnitudeStyle(quake.mag)
        const size = markerSize(style.size)

        dataSource.entities.add({
          id: `${QUAKE_ID_PREFIX}${quake.id}`,
          name: quake.place,
          // Yüzeye sabitle: küre yüzeyindeki nokta yakınlaşınca kaymaz.
          position: Cartesian3.fromDegrees(quake.lon, quake.lat, 0),
          billboard: {
            image: circleMarker(style.color),
            width: size,
            height: size,
            // depthTestAgainstTerrain açıkken derinlik testi noktayı doğru yere kilitler.
            // (Önceden POSITIVE_INFINITY idi: kürenin arkasındaki noktalar önden görünüp
            //  yakınlaşınca ufukta kayıyordu.)
            heightReference: HeightReference.CLAMP_TO_GROUND,
            disableDepthTestDistance: 0,
          },
          // Tıklamada kullanılmak üzere veriyi entity üzerinde taşı.
          properties: new PropertyBag({
            lon: quake.lon,
            lat: quake.lat,
            mag: quake.mag,
            depth: quake.depth,
            time: quake.time,
          }),
          description: `
            <div style="font-family:system-ui;font-size:12px;line-height:1.5">
              <b>M${quake.mag.toFixed(1)}</b> — ${quake.place}<br/>
              ${new Date(quake.time).toLocaleString()}<br/>
              Derinlik: ${quake.depth.toFixed(0)} km
              ${quake.url ? `<br/><a href="${quake.url}" target="_blank" rel="noreferrer">USGS kaydı</a>` : ''}
            </div>`,
        })
      }
    },

    setVisible(visible) {
      dataSource.show = visible
    },

    setSelected(entityId) {
      for (const entity of dataSource.entities.values) {
        // Cesium tip tanımı bu alanda Property ister; ham değer ConstantProperty ile sarılır.
        if (entity.billboard) {
          entity.billboard.scale = new ConstantProperty(
            entityId !== null && entity.id === entityId ? 1.9 : 1,
          )
        }
      }
    },

    destroy() {
      void viewer.dataSources.remove(dataSource, true)
    },
  }
}
