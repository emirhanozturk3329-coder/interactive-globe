import * as Cesium from 'cesium'

import type { Earthquake } from '../services/api'

/**
 * Deprem katmanı: Cesium CustomDataSource içinde nokta entity'leri.
 * Veri değiştiğinde entity'ler yeniden kurulur (300-800 nokta için yeterince hızlı).
 */

const PALETTE: { min: number; color: Cesium.Color; size: number }[] = [
  { min: 6.0, color: Cesium.Color.fromCssColorString('#ef5f6b'), size: 18 },
  { min: 5.0, color: Cesium.Color.fromCssColorString('#f5754a'), size: 14 },
  { min: 4.0, color: Cesium.Color.fromCssColorString('#f5b44a'), size: 11 },
  { min: 0.0, color: Cesium.Color.fromCssColorString('#2fd4c4'), size: 8 },
]

export function magnitudeStyle(mag: number) {
  return PALETTE.find((p) => mag >= p.min) ?? PALETTE[PALETTE.length - 1]
}

export type EarthquakeLayer = {
  update: (items: Earthquake[]) => void
  setVisible: (visible: boolean) => void
  destroy: () => void
}

export function createEarthquakeLayer(viewer: Cesium.Viewer): EarthquakeLayer {
  const dataSource = new Cesium.CustomDataSource('earthquakes')
  void viewer.dataSources.add(dataSource)

  return {
    update(items) {
      dataSource.entities.removeAll()

      for (const quake of items) {
        const style = magnitudeStyle(quake.mag)

        dataSource.entities.add({
          id: `eq-${quake.id}`,
          name: quake.place,
          position: Cesium.Cartesian3.fromDegrees(quake.lon, quake.lat),
          point: {
            pixelSize: style.size,
            color: style.color.withAlpha(0.85),
            outlineColor: style.color.withAlpha(0.35),
            outlineWidth: 1.5,
            disableDepthTestDistance: Number.POSITIVE_INFINITY,
          },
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

    destroy() {
      void viewer.dataSources.remove(dataSource, true)
    },
  }
}
