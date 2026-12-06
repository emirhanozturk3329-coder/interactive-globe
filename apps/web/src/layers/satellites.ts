import {
  CallbackPositionProperty,
  Cartesian2,
  Cartesian3,
  Color,
  CustomDataSource,
  DistanceDisplayCondition,
  PolylineGlowMaterialProperty,
  Viewer,
} from 'cesium'
import * as satellite from 'satellite.js'

import { circleMarker, markerSize } from '../lib/markers'
import type { TleBlock, TleResponse } from '../services/api'

/**
 * Uydu katmani: ISS ve Tiangong.
 *
 * Konum, `satellite.js` (SGP4) ile her karede hesaplanir — Cesium'un
 * `CallbackProperty` mekanizmasi sayesinde ek bir zamanlayiciya gerek yok.
 * Yorunge izi (path) Cesium tarafindan ayni konum fonksiyonundan orneklenir.
 */

function geodeticAt(satrec: satellite.SatRec, date: Date) {
  const pv = satellite.propagate(satrec, date)
  if (!pv) return null

  const gmst = satellite.gstime(date)
  const geo = satellite.eciToGeodetic(pv.position, gmst)
  const lat = satellite.degreesLat(geo.latitude)
  const lon = satellite.degreesLong(geo.longitude)

  if (!Number.isFinite(lat) || !Number.isFinite(lon) || !Number.isFinite(geo.height)) return null

  return { lat, lon, heightKm: geo.height }
}

export type SatelliteLayer = {
  update: (tle: TleResponse) => void
  setVisible: (visible: boolean) => void
  /** Uyduların hesaplanacağı an (ms). Zaman yolculuğunda geçmiş tarihe ayarlanır. */
  setReferenceTime: (ms: number) => void
  destroy: () => void
}

export function createSatelliteLayer(viewer: Viewer): SatelliteLayer {
  const dataSource = new CustomDataSource('satellites')
  void viewer.dataSources.add(dataSource)

  // Konum hesabında kullanılacak an. Canlı modda her karede "şimdi"ye çekilir.
  let referenceMs: number | null = null

  function addSat(block: TleBlock, key: string, label: string, css: string) {
    let satrec: satellite.SatRec
    try {
      satrec = satellite.twoline2satrec(block.line1, block.line2)
    } catch {
      return
    }

    const color = Color.fromCssColorString(css)
    const size = markerSize(13)

    const position = new CallbackPositionProperty(() => {
      const at = referenceMs ?? Date.now()
      const geo = geodeticAt(satrec, new Date(at))
      if (!geo) return undefined
      return Cartesian3.fromDegrees(geo.lon, geo.lat, geo.heightKm * 1000)
    }, false)

    dataSource.entities.add({
      id: `sat-${key}`,
      name: label,
      position,
      billboard: {
        image: circleMarker(css),
        width: size,
        height: size,
        // Derinlik testi açık: Dünya'nın arkasındaki uydu önden görünmesin.
        disableDepthTestDistance: 0,
      },
      label: {
        text: label,
        font: '600 10px Inter, system-ui, sans-serif',
        fillColor: color,
        showBackground: true,
        backgroundColor: Color.fromCssColorString('#0c1524').withAlpha(0.75),
        backgroundPadding: new Cartesian2(4, 2),
        pixelOffset: new Cartesian2(0, -16),
        distanceDisplayCondition: new DistanceDisplayCondition(0, 3.5e7),
        disableDepthTestDistance: 0,
      },
      path: {
        resolution: 60,
        leadTime: 5400,
        trailTime: 0,
        width: 1.5,
        material: new PolylineGlowMaterialProperty({
          glowPower: 0.12,
          color: color.withAlpha(0.5),
        }),
      },
    })
  }

  return {
    update(tle) {
      dataSource.entities.removeAll()
      if (tle.iss) addSat(tle.iss, 'iss', 'ISS', '#7ee3ff')
      if (tle.tiangong) {
        addSat(tle.tiangong, 'tiangong', 'TIANGONG', '#f5b44a')
      }
    },

    setVisible(visible) {
      dataSource.show = visible
    },

    setReferenceTime(ms) {
      referenceMs = ms
    },

    destroy() {
      void viewer.dataSources.remove(dataSource, true)
    },
  }
}
