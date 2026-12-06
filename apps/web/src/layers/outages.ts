import {
  Cartesian3,
  ConstantProperty,
  CustomDataSource,
  HeightReference,
  Viewer,
} from 'cesium'

import { circleMarker, markerSize } from '../lib/markers'
import type { OutageEvent } from '../services/api'

/**
 * İnternet kesintisi katmanı (Cloudflare Radar).
 *
 * Görsel ayrım:
 *  - Sürmekte olan kesinti (active) → parlak kırmızı
 *  - Bitmiş kesinti                  → soluk gri
 *
 * DİKKAT: Radar olayın tam koordinatını vermiyor; işaretçiler ÜLKE MERKEZİNE
 * düşer. Bu yüzden kapsam bilgisi (scope) balonda ayrıca gösterilir.
 *
 * İşaretçiler `billboard` + canvas sprite kullanır: Cesium'un `point` grafiği
 * kare çizdiği için daireler pürüzlü görünüyordu (bkz. lib/markers.ts).
 */

const ACTIVE_COLOR = '#ef4444' // kırmızı
const ENDED_COLOR = '#94a3b8' // gri

/** Entity id öneki — tıklama işleyicisi bu önekle ayırt eder. */
export const OUTAGE_ID_PREFIX = 'outage-'

function sizeForType(type: string): number {
  switch (type) {
    case 'NATIONWIDE':
      return 17
    case 'REGIONAL':
      return 14
    default:
      return 11
  }
}

export type OutageLayer = {
  update: (items: OutageEvent[]) => void
  setVisible: (visible: boolean) => void
  /** Seçili kesintiyi görsel olarak öne çıkarır (büyütür). */
  setSelected: (entityId: string | null) => void
  destroy: () => void
}

export function createOutageLayer(viewer: Viewer): OutageLayer {
  const dataSource = new CustomDataSource('outages')
  void viewer.dataSources.add(dataSource)

  return {
    update(items) {
      dataSource.entities.removeAll()

      for (const outage of items) {
        const color = outage.active ? ACTIVE_COLOR : ENDED_COLOR
        const size = markerSize(sizeForType(outage.type))

        dataSource.entities.add({
          id: `${OUTAGE_ID_PREFIX}${outage.id}`,
          name: outage.locationName,
          position: Cartesian3.fromDegrees(outage.lon, outage.lat, 0),
          billboard: {
            image: circleMarker(color),
            width: size,
            height: size,
            heightReference: HeightReference.CLAMP_TO_GROUND,
            disableDepthTestDistance: 0,
          },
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
