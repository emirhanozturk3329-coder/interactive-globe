import {
  Cartesian3,
  Color,
  CustomDataSource,
  Math as CesiumMath,
  NearFarScalar,
  Viewer,
} from 'cesium'

import type { Flight } from '../services/api'

/**
 * Uçuş katmanı (OpenSky).
 *
 * Her uçak için yön gösteren ok + hız/irtifa bilgisi.
 * Ok yönü uçağın `true_track` açısından gelir.
 */

/** Entity id öneki — tıklama işleyicisi bu önekle ayırt eder. */
export const FLIGHT_ID_PREFIX = 'flight-'

/** Basit uçak silueti (SVG, yukarı bakan). Cesium `color` ile renklendirir. */
const PLANE_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24">' +
  '<path fill="#ffffff" d="M12 2 L14 9 L22 13 L22 15 L14 13 L13.5 19 L16 21 L16 22 L12 21 L8 22 L8 21 L10.5 19 L10 13 L2 15 L2 13 L10 9 Z"/>' +
  '</svg>'

let planeDataUrl: string | null = null

function planeImage(): string {
  if (planeDataUrl) return planeDataUrl
  // Tarayıcıda güvenli base64 (Türkçe karakter yok, ASCII SVG).
  planeDataUrl = `data:image/svg+xml;base64,${window.btoa(PLANE_SVG)}`
  return planeDataUrl
}

export type FlightLayer = {
  update: (items: Flight[]) => void
  setVisible: (visible: boolean) => void
  destroy: () => void
}

/** İrtifaya göre renk: alçak (siyan) → yüksek (mor). */
function colorForAltitude(altitude: number | null): Color {
  if (altitude == null) return Color.fromCssColorString('#94a3b8')
  const km = altitude / 1000
  if (km < 2) return Color.fromCssColorString('#22d3ee')
  if (km < 6) return Color.fromCssColorString('#34d399')
  if (km < 9) return Color.fromCssColorString('#a3e635')
  if (km < 11) return Color.fromCssColorString('#facc15')
  return Color.fromCssColorString('#a78bfa')
}

export function createFlightLayer(viewer: Viewer): FlightLayer {
  const dataSource = new CustomDataSource('flights')
  void viewer.dataSources.add(dataSource)

  return {
    update(items) {
      dataSource.entities.removeAll()
      const image = planeImage()

      for (const f of items) {
        const color = colorForAltitude(f.altitude)
        const heading = f.heading ?? 0

        dataSource.entities.add({
          id: `${FLIGHT_ID_PREFIX}${f.icao24}`,
          name: f.callsign ?? f.icao24,
          // Uçağı gerçek irtifasında göster.
          position: Cartesian3.fromDegrees(f.lon, f.lat, f.altitude ?? 8000),
          billboard: {
            image,
            width: 18,
            height: 18,
            color,
            rotation: CesiumMath.toRadians(heading),
            alignedAxis: Cartesian3.UNIT_Z,
            scaleByDistance: new NearFarScalar(500_000, 1.2, 15_000_000, 0.35),
            disableDepthTestDistance: 0,
          },
          description: `
            <div style="font-family:system-ui;font-size:12px;line-height:1.5">
              <b>${f.callsign ?? f.icao24}</b><br/>
              ${f.country ?? ''}<br/>
              İrtifa: ${f.altitude != null ? Math.round(f.altitude).toLocaleString() + ' m' : '—'}<br/>
              Hız: ${f.velocity != null ? Math.round(f.velocity * 3.6) + ' km/s' : '—'}<br/>
              Yön: ${f.heading != null ? Math.round(f.heading) + '°' : '—'}
              ${f.onGround ? '<br/><i>Yerde</i>' : ''}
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
