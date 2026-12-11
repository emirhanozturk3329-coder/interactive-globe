/**
 * Cesium statik dosyalarını (Assets, Workers, Widgets, ThirdParty) `public/cesiumStatic` altına kopyalar.
 *
 * Neden: Vite dev sunucusu `vite-plugin-static-copy` çıktısını sunmuyor (SPA fallback HTML dönüyordu).
 * `public/` altındaki her şey hem dev'de hem build'de olduğu gibi servis edilir -> tek yol, iki ortam.
 *
 * `npm install` sonrası (postinstall) ve `npm run build` öncesi çalışır.
 */

import { cp, mkdir, rm, stat } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const root = join(here, '..')
const source = join(root, 'node_modules', 'cesium', 'Build', 'Cesium')
const target = join(root, 'public', 'cesiumStatic')

const DIRS = ['Assets', 'ThirdParty', 'Widgets', 'Workers']

/**
 * Kopyalanmayacak varlıklar (deploy boyutunu küçültür).
 *
 * Yalnızca KULLANILMADIĞI DOĞRULANMIŞ olanlar burada. Her ekleme tarayıcıda
 * 404/bozuk render kontrolüyle doğrulanmalı (bkz. OTURUM_DEVRAN.md).
 *
 *  - Assets/approximateTerrainHeights.json : GlobeView bu dosyayı yüklemeyi
 *    kodla iptal ediyor (_initPromise = resolved). Hiç istenmiyor.
 *  - ThirdParty : glTF/3D Tiles/KML için (Draco, basis/KTX2, Google Earth,
 *    zip). Projede 3D model veya KML yüklenmiyor.
 *
 * ⚠️ Assets/IAU2006_XYS BURADAN ÇIKARILAMAZ (28 dosya, 1,76 MB).
 *    Daha önce "ICRF hesabı yapmıyoruz" gerekçesiyle budanmıştı; sonuç:
 *    Cesium çalışma anında IAU2006_XYS_18.json istiyor, 404 alıyor ve
 *    konsola hata yazıyor → Lighthouse `errors-in-console` → best-practices 96.
 *    Harita bozulmuyor (sessiz fallback) ama konsol kirleniyor. Dosyalar
 *    yalnızca gerektiğinde (tembel) iner; ilk yüklemeye etkisi yok.
 *  - Widgets/Images (427 KB): BaseLayerPicker'ın sağlayıcı logo görselleri.
 *    BaseLayerPicker KAPALI (GlobeView `baseLayerPicker: false`). Ayrıca
 *    widgets.css yalnızca gömülü data: URI kullanıyor, bu klasöre referans YOK.
 *  - Widgets/<kapalı widget klasörleri> (~46 KB): her biri ilgili widget
 *    kapalıyken yüklenmiyor. widgets.css ve shared.css KORUNUYOR.
 */
const EXCLUDE = [
  'Assets/approximateTerrainHeights.json',
  'ThirdParty',
  'Widgets/Images',
  'Widgets/Animation',
  'Widgets/BaseLayerPicker',
  'Widgets/Cesium3DTilesInspector',
  'Widgets/CesiumInspector',
  'Widgets/CesiumWidget',
  'Widgets/FullscreenButton',
  'Widgets/Geocoder',
  'Widgets/I3SBuildingSceneLayerExplorer',
  'Widgets/InfoBox',
  'Widgets/NavigationHelpButton',
  'Widgets/PerformanceWatchdog',
  'Widgets/ProjectionPicker',
  'Widgets/SceneModePicker',
  'Widgets/SelectionIndicator',
  'Widgets/Timeline',
  'Widgets/Viewer',
  'Widgets/VoxelInspector',
  'Widgets/VRButton',
]

async function exists(path) {
  try {
    await stat(path)
    return true
  } catch {
    return false
  }
}

if (!(await exists(source))) {
  console.error(`[cesium] Kaynak bulunamadi (source not found): ${source}`)
  process.exit(1)
}

await rm(target, { recursive: true, force: true })
await mkdir(target, { recursive: true })

for (const dir of DIRS) {
  const from = join(source, dir)
  if (!(await exists(from))) {
    console.warn(`[cesium] Atlanadi (skipped, missing): ${dir}`)
    continue
  }
  await cp(from, join(target, dir), { recursive: true })
}

// Hariç tutulanları sil (önce kopyala-sonra-sil: tek yerde liste dursun).
for (const rel of EXCLUDE) {
  await rm(join(target, rel), { recursive: true, force: true })
}

const sizeOf = async (dir) => {
  let total = 0
  const walk = async (p) => {
    const { readdir } = await import('node:fs/promises')
    for (const entry of await readdir(p, { withFileTypes: true })) {
      const full = join(p, entry.name)
      if (entry.isDirectory()) await walk(full)
      else total += (await stat(full)).size
    }
  }
  await walk(dir)
  return total
}

const mb = (await sizeOf(target)) / 1024 / 1024
console.log(`[cesium] Statik dosyalar kopyalandi -> public/cesiumStatic (${mb.toFixed(2)} MB)`)
