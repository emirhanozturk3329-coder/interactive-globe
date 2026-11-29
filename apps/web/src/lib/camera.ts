import * as Cesium from 'cesium'

/**
 * Cesium viewer'a panellerden erişmek için küçük bir köprü (bridge).
 *
 * Neden: Harita nesnesi GlobeView içinde yaşıyor, ama "en büyük depreme uç"
 * gibi eylemler sol panelden tetikleniyor. Store'a viewer koymak yerine
 * modül seviyesinde tek bir referans tutulur — viewer tek olduğu için yeterli.
 */

let viewer: Cesium.Viewer | null = null

export function registerCamera(v: Cesium.Viewer | null): void {
  viewer = v
}

export function flyToPoint(lon: number, lat: number, height = 2_500_000, duration = 1.8): void {
  if (!viewer || viewer.isDestroyed()) return
  viewer.camera.flyTo({
    destination: Cesium.Cartesian3.fromDegrees(lon, lat, height),
    duration,
  })
}
