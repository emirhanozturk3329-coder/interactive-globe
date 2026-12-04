import * as Cesium from 'cesium'

import type { FireEvent } from '../services/api'

/**
 * Yangın katmanı (NASA EONET).
 *
 * Görsel ayrım:
 *  - Gerçek yangın (isWildfire) → turuncu-kırmızı, dolu nokta
 *  - Kontrollü yakma (prescribed) → soluk gri, küçük nokta
 * Boyut, büyüklüğe (acre) göre ölçeklenir (logaritmik, 500 acre taban).
 */

const WILDFIRE_COLOR = '#f97316' // turuncu
const PRESCRIBED_COLOR = '#94a3b8' // gri

/** Entity id öneki — tıklama işleyicisi bu önekle ayırt eder. */
export const FIRE_ID_PREFIX = 'fire-'

function sizeForAcres(acres: number | null): number {
  if (!acres || acres <= 0) return 7
  // log ölçek: 500 acre ≈ 9px, 50.000 acre ≈ 20px
  const scaled = Math.log10(Math.max(1, acres)) * 2.6
  return Math.min(22, Math.max(6, scaled))
}

export type FireLayer = {
  update: (items: FireEvent[]) => void
  setVisible: (visible: boolean) => void
  destroy: () => void
}

export function createFireLayer(viewer: Cesium.Viewer): FireLayer {
  const dataSource = new Cesium.CustomDataSource('fires')
  void viewer.dataSources.add(dataSource)

  return {
    update(items) {
      dataSource.entities.removeAll()

      for (const fire of items) {
        const color = Cesium.Color.fromCssColorString(
          fire.isWildfire ? WILDFIRE_COLOR : PRESCRIBED_COLOR,
        )
        const size = fire.isWildfire ? sizeForAcres(fire.magnitude) : 5
        const acres =
          fire.magnitude != null
            ? ` · ${Math.round(fire.magnitude).toLocaleString()} ${fire.magnitudeUnit ?? ''}`
            : ''

        dataSource.entities.add({
          id: `${FIRE_ID_PREFIX}${fire.id}`,
          name: fire.title,
          position: Cesium.Cartesian3.fromDegrees(fire.lon, fire.lat, 0),
          point: {
            pixelSize: size,
            color: color.withAlpha(fire.isWildfire ? 0.9 : 0.45),
            outlineColor: color.withAlpha(0.35),
            outlineWidth: 1.5,
            heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
            disableDepthTestDistance: 0,
          },
          description: `
            <div style="font-family:system-ui;font-size:12px;line-height:1.5">
              <b>${fire.title}</b><br/>
              ${new Date(fire.date).toLocaleString()}${acres}<br/>
              Kaynak: ${fire.source}
              ${fire.sourceUrl ? `<br/><a href="${fire.sourceUrl}" target="_blank" rel="noreferrer">Olay kaydı</a>` : ''}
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
