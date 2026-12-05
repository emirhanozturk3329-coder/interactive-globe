import {
  Cartesian3,
  Color,
  ConstantProperty,
  CustomDataSource,
  HeightReference,
  JulianDate,
  PropertyBag,
  Viewer,
} from 'cesium'

import type { Earthquake } from '../services/api'

/**
 * Deprem katmanı: Cesium CustomDataSource içinde nokta entity'leri.
 * Veri değiştiğinde entity'ler yeniden kurulur (300-800 nokta için yeterince hızlı).
 */

const PALETTE: { min: number; color: Color; size: number }[] = [
  { min: 6.0, color: Color.fromCssColorString('#ef5f6b'), size: 18 },
  { min: 5.0, color: Color.fromCssColorString('#f5754a'), size: 14 },
  { min: 4.0, color: Color.fromCssColorString('#f5b44a'), size: 11 },
  { min: 0.0, color: Color.fromCssColorString('#2fd4c4'), size: 8 },
]

export function magnitudeStyle(mag: number) {
  return PALETTE.find((p) => mag >= p.min) ?? PALETTE[PALETTE.length - 1]
}

/** Entity id ön eki — tıklama işleyicisi bu ön ekle deprem noktalarını ayırt eder. */
export const QUAKE_ID_PREFIX = 'eq-'

export type EarthquakeLayer = {
  update: (items: Earthquake[]) => void
  setVisible: (visible: boolean) => void
  /** Seçili depremi görsel olarak öne çıkarır (büyütür + halka). */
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

        dataSource.entities.add({
          id: `${QUAKE_ID_PREFIX}${quake.id}`,
          name: quake.place,
          // Yüzeye sabitle: küre yüzeyindeki nokta yakınlaşınca kaymaz.
          position: Cartesian3.fromDegrees(quake.lon, quake.lat, 0),
          point: {
            pixelSize: style.size,
            color: style.color.withAlpha(0.85),
            outlineColor: style.color.withAlpha(0.35),
            outlineWidth: 1.5,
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
        const mag = entity.properties?.mag?.getValue(JulianDate.now())
        const base = magnitudeStyle(typeof mag === 'number' ? mag : 0)
        const isSelected = entityId !== null && entity.id === entityId

        // Cesium tip tanımı bu alanlarda Property ister; ham değerler ConstantProperty ile sarılır.
        if (entity.point) {
          entity.point.pixelSize = new ConstantProperty(
            isSelected ? base.size * 1.9 : base.size,
          )
          entity.point.outlineWidth = new ConstantProperty(isSelected ? 3 : 1.5)
          entity.point.outlineColor = new ConstantProperty(
            isSelected ? Color.WHITE.withAlpha(0.9) : base.color.withAlpha(0.35),
          )
        }
      }
    },

    destroy() {
      void viewer.dataSources.remove(dataSource, true)
    },
  }
}
