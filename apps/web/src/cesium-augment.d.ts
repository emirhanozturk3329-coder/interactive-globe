/**
 * Cesium tip tanımı (d.ts) `ApproximateTerrainHeights`'i yayınlamıyor ama
 * runtime'da export ediyor. Bu modül genişletmesi (module augmentation) yalnızca
 * tipi ekler — mevcut Cesium tiplerini EZMEZ.
 *
 * Kullanım amacı: `approximateTerrainHeights.json` (98 KB) indirimini kapatmak.
 */

import 'cesium'

declare module 'cesium' {
  export const ApproximateTerrainHeights: {
    initialize: () => Promise<void>
    _initPromise?: Promise<void>
    _terrainHeights?: unknown
  }
}
