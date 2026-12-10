/**
 * Lighthouse performans olcum notlari — OLcum KURULUMU ONEMLI.
 *
 * ⚠️ `--disable-gpu --use-angle=swiftshader` KULLANMAYIN.
 *
 * Olculdu (10 Ara 2026, ayni site, ayni ayarlar, tek fark WebGL):
 *   SwiftShader (yazilimsal WebGL) → performance 56, TBT 9.590 ms
 *   GPU acik                        → performance 74, TBT   360 ms
 *
 * Cesium WebGL tabanli oldugu icin yazilimsal render TBT'yi ~26 kat sisiriyor.
 * Bu, sitenin hatasi degil olcum ortaminin artifakti. Tezde performans iddiasi
 * verirken hangi ortamda olculdugu belirtilmeli.
 *
 * Not: Lighthouse desktop preset'i cpuSlowdownMultiplier=1 kullanir
 * (CPU kisitlamasi YOK). Sonuc "gercek donanim" performansina yakindir,
 * mobil/3G senaryosunu temsil ETMEZ.
 *
 * Calistirma (GOSTERILEN sekilde):
 *   $env:CHROME_PATH="C:\Program Files\Google\Chrome\Application\chrome.exe"
 *   npx lighthouse <url> --output=json --preset=desktop --chrome-flags="--headless=new --no-sandbox"
 */

export const LIGHTHOUSE_RESULTS = {
  measuredAt: '2026-12-10',
  url: 'https://emirhanozturk3329-coder.github.io/interactive-globe/',
  desktopGpu: { performance: 74, tbtMs: 360, lcpSec: 1.9, fcpSec: 0.5, cls: 0.024 },
  desktopSwiftShader: { performance: 56, tbtMs: 9590, lcpSec: 2.0, fcpSec: 0.5 },
  accessibility: 100,
  bestPractices: 100,
  seo: 100,
}
