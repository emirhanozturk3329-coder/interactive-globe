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
 */

const ACTIVE_COLOR = '#ef4444' // kırmızı
const ENDED_COLOR = '#64748b' // gri

/** Entity id öneki — tıklama işleyicisi bu önekle ayırt eder. */
export const OUTAGE_ID_PREFIX = 'outage-'

function sizeForType(type: string): number {
  switch (type) {
    case 'NATIONWIDE':
      return 11
    case 'REGIONAL':
      return 9
    default:
      return 7
  }
}

export type OutageLayer = {
  update: (items: OutageEvent[]) => void
  setVisible: (visible: boolean) => void
  /** Seçili kesintiyi görsel olarak öne çıkarır (büyütür + beyaz halka). */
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
        const color = Color.fromCssColorString(outage.active ? ACTIVE_COLOR : ENDED_COLOR)

        dataSource.entities.add({
          id: `${OUTAGE_ID_PREFIX}${outage.id}`,
          name: outage.locationName,
          position: Cartesian3.fromDegrees(outage.lon, outage.lat, 0),
          properties: new PropertyBag({
            outageType: outage.type,
            active: outage.active,
          }),
          point: {
            pixelSize: sizeForType(outage.type),
            // Bitmiş kesintiler de net görünsün: 30 günlük pencerede olayların
            // çoğu sonlanmış oluyor, 0.4 alfa ile katman "boş" sanılıyordu.
            color: color.withAlpha(outage.active ? 0.95 : 0.6),
            outlineColor: color.withAlpha(0.45),
            outlineWidth: 1.5,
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
        const props = entity.properties
        const type = props?.outageType?.getValue(JulianDate.now())
        const isActive = props?.active?.getValue(JulianDate.now()) === true
        const baseSize = sizeForType(typeof type === 'string' ? type : '')
        const baseColor = Color.fromCssColorString(isActive ? ACTIVE_COLOR : ENDED_COLOR)
        const isSelected = entityId !== null && entity.id === entityId

        if (entity.point) {
          entity.point.pixelSize = new ConstantProperty(
            isSelected ? Math.max(16, baseSize * 1.8) : baseSize,
          )
          entity.point.outlineWidth = new ConstantProperty(isSelected ? 3 : 1.5)
          entity.point.outlineColor = new ConstantProperty(
            isSelected ? Color.WHITE.withAlpha(0.9) : baseColor.withAlpha(0.35),
          )
        }
      }
    },

    destroy() {
      void viewer.dataSources.remove(dataSource, true)
    },
  }
}
