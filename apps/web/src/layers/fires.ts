import {
  Cartesian3,
  ConstantProperty,
  CustomDataSource,
  HeightReference,
  Viewer,
} from 'cesium'

import { circleMarker, markerSize } from '../lib/markers'
import type { FireEvent } from '../services/api'

/**
 * Yangın katmanı (NASA EONET).
 *
 * Görsel ayrım:
 *  - Gerçek yangın (isWildfire) → turuncu, dolu nokta
 *  - Kontrollü yakma (prescribed) → soluk gri, küçük nokta
 * Boyut, büyüklüğe (acre) göre ölçeklenir (logaritmik, 500 acre taban).
 *
 * İşaretçiler `billboard` + canvas sprite kullanır: Cesium'un `point` grafiği
 * kare çizdiği için daireler pürüzlü görünüyordu (bkz. lib/markers.ts).
 */

const WILDFIRE_COLOR = '#f97316' // turuncu
const PRESCRIBED_COLOR = '#94a3b8' // gri

/** Entity id öneki — tıklama işleyicisi bu önekle ayırt eder. */
export const FIRE_ID_PREFIX = 'fire-'

function sizeForAcres(acres: number | null): number {
  if (!acres || acres <= 0) return 9
  // log ölçek: 500 acre ≈ 12px, 50.000 acre ≈ 24px
  const scaled = Math.log10(Math.max(1, acres)) * 3.1
  return Math.min(26, Math.max(8, scaled))
}

export type FireLayer = {
  update: (items: FireEvent[]) => void
  setVisible: (visible: boolean) => void
  /** Seçili yangını görsel olarak öne çıkarır (büyütür). */
  setSelected: (entityId: string | null) => void
  destroy: () => void
}

export function createFireLayer(viewer: Viewer): FireLayer {
  const dataSource = new CustomDataSource('fires')
  void viewer.dataSources.add(dataSource)

  return {
    update(items) {
      dataSource.entities.removeAll()

      for (const fire of items) {
        const color = fire.isWildfire ? WILDFIRE_COLOR : PRESCRIBED_COLOR
        const size = markerSize(fire.isWildfire ? sizeForAcres(fire.magnitude) : 9)
        const acres =
          fire.magnitude != null
            ? ` · ${Math.round(fire.magnitude).toLocaleString()} ${fire.magnitudeUnit ?? ''}`
            : ''

        dataSource.entities.add({
          id: `${FIRE_ID_PREFIX}${fire.id}`,
          name: fire.title,
          position: Cartesian3.fromDegrees(fire.lon, fire.lat, 0),
          billboard: {
            image: circleMarker(color),
            width: size,
            height: size,
            heightReference: HeightReference.CLAMP_TO_GROUND,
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

    setSelected(entityId) {
      for (const entity of dataSource.entities.values) {
        // Billboard ölçeği Property ister; ham değer ConstantProperty ile sarılır.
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
