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

console.log(`[cesium] Statik dosyalar kopyalandi -> public/cesiumStatic`)
