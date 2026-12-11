# OTURUM DEVRANI — 11 Aralık 2026

> **Yeni oturumda ilk okunacak dosya budur.**
> Tam teknik kayıt: `PROJE_DOKUMANI.md` (18 bölüm).
> Bu dosya hızlı bağlam içindir: durum, kararlar, tuzaklar, sıradaki iş.

---

## ⚡ 30 SANİYELİK ÖZET

**Proje:** Interactive Globe — 3D dünya üzerinde canlı veri katmanları
(deprem, uydu, yangın, hava, internet kesintisi, piyasa, haber) + AI brifing +
izleme listesi + arka plan bildirimi + erişilebilir tablo görünümü.

**Durum:** Canlıda, çalışıyor. **Tüm planlı fazlar (0–6) bitti.**
**Maliyet: 0 TL.** API sürümü `0.6.0`.

**Sıradaki iş:** Kod tarafında **yok**. Kalan:
1. **Tez metni** — iskelet hazır (`TEZ.md`), yazım kullanıcı onayı bekliyor
2. Gerçek cihazda push bildirimi testi (kullanıcı yapar)

---

## 🔗 ADRESLER

| Ne | Adres |
|---|---|
| **Site** | https://emirhanozturk3329-coder.github.io/interactive-globe/ |
| **API** | https://globe-api.globe-api.workers.dev |
| Repo | https://github.com/emirhanozturk3329-coder/interactive-globe |
| Yerel | `C:\Users\Emirhan\Desktop\interactive-globe` |

**GitHub:** `emirhanozturk3329-coder` · **Cloudflare:** `emirhanozturk3329@gmail.com`
**KV namespace id:** `1aac1d70d4b043fea695d1005d3d316e`

> **KULLANICI TERCİHİ:** Her işlemden sonra site linki verilir.

---

## ✅ ÇALIŞAN ÖZELLİKLER (hepsi canlıda doğrulandı)

| Özellik | Not |
|---|---|
| 3D dünya (Cesium) | **4 altlık: Uydu (Esri) / Sentinel-2 / Koyu / Sokak** |
| Deprem katmanı | USGS, 1970→bugün zaman yolculuğu, detay kartı |
| Uydular | ISS (+ Tiangong aralıklı — CelesTrak 522 verince yok) |
| Yangınlar | NASA EONET, turuncu/gri ayrımı, detay kartı |
| Hava durumu | Open-Meteo, 22 şehir |
| İnternet kesintileri | Cloudflare Radar, son 30 gün |
| AI brifing | Workers AI (llama-3.3-70b), gerçek veriden 4 madde, TR/EN |
| İzleme listesi | Bölge + eşik kuralı, toast + masaüstü bildirimi |
| **Arka plan bildirimi** | **Web Push + 10 dk cron — tarayıcı kapalıyken de çalışır** |
| Erişilebilir tablo | Ekran okuyucu için HTML tabloları, "Haritada göster" |
| PWA | Kurulabilir, service worker, /api önbelleklenmez |
| TR/EN | localStorage'da saklanır |

### Çalışmayanlar (bilinçli, gerekçeli)

| Özellik | Sebep |
|---|---|
| **Uçuşlar** | OpenSky/adsb.fi/adsb.lol/airplanes.live **hepsi** Cloudflare'den engelli. Kod hazır, `FLIGHTS_ENABLED = true` ile açılır |
| **`/api/query`** | Serbest soruda uydurma riski → **410 + gerekçe** döner (kapsam dışı) |
| **Google Earth görüntüsü** | ToS ihlali olurdu (ücretli Maps Platform + Maxar lisansı gerekir) |

---

## 📊 ÖLÇÜLEN KALİTE (iddia değil, ölçüm)

### Lighthouse

| Kategori | Masaüstü | **Mobil** |
|---|---|---|
| Performans | 68–85 (varyans) | **100** |
| Erişilebilirlik | 100 | **100** |
| Best practices | 100 | **100** |
| SEO | 100 | **100** |

Mobil: FCP 1.0 s · **LCP 1.0 s** · TBT 0 ms · CLS 0
Masaüstü: FCP 0.5 s · LCP 2.1 s · TBT 250–430 ms · CLS 0.016

> Masaüstü perf ölçümden ölçüme 68/78/85 çıkıyor (Cesium chunk ayrıştırma).
> Tezde **aralık** verilmeli, tek sayı iddia edilmemeli.

> **Neden mobil masaüstünden yüksek:** Zayıf cihazda Cesium (1.14 MB gzip)
> **hiç indirilmiyor**; veri tablosu açılıyor. 3D tek dokunuş uzakta (HARİTA).

### Testler — 75 toplam

```powershell
cd workers/api; npm test    # 51 test
cd apps/web;   npm test     # 24 test + 13 kontrast çifti
```

| Dosya | Test | Kapsam |
|---|---|---|
| `workers/api/tests/cache-window.test.mjs` | 13 | KV kota koruması, ay yuvarlama, regresyon |
| `workers/api/tests/briefing.test.mjs` | 13 | "Uydurma yok" — boş veride satır yazılmaz |
| `workers/api/tests/radar.test.mjs` | 9 | ASN ülke yedeği, öncelik, geçersiz kod |
| `workers/api/tests/push-crypto.test.mjs` | 6 | RFC 8291 şifreleme (bağımsız çözücü), VAPID ES256 |
| `workers/api/tests/push-cron.test.mjs` | 10 | Cron mantığı, 410 temizliği, hata → durum ilerlemez |
| `apps/web/tests/watchlist.test.mjs` | 15 | Kural değerlendirme, taban çizgisi |
| `apps/web/tests/device.test.mjs` | 9 | Zayıf cihaz tespiti |
| `apps/web/tests/contrast.mjs` | 13 çift | WCAG AA, **alfa kompozisyonlu** + regresyon |

### Varlık boyutu

**Cesium statik: 6,72 MB → 4,91 MB (−%27)**
`apps/web/scripts/copy-cesium.mjs` içindeki `EXCLUDE` listesi (kalıcı).

---

## 🏗️ MİMARİ — dosya haritası

```
apps/web/src/
  components/
    GlobeView.tsx        Cesium viewer, katmanlar, tıklama, uçuş, atıf
    TopBar.tsx           dil, altlık, HARİTA/TABLO, PANEL düğmeleri
    TablePanel.tsx       erişilebilir tablo görünümü
    TimelineBar.tsx      zaman çubuğu (1970→bugün)
    panels/              LeftPanel (katmanlar), RightPanel (brifing/izleme/piyasa/haber)
  layers/                earthquakes, fires, outages, satellites, weather, flights
  lib/
    camera.ts            kamera köprüsü (Cesium import ETMEZ) + pendingFly
    markers.ts           canvas dairesel işaretçi üreteci
    device.ts            zayıf cihaz tespiti (saf)
    watchlist.ts         kural mantığı (saf, test edilebilir)
    push-client.ts       Web Push abonelik
    pwa.ts               service worker kaydı (yalnız production)
  stores/
    appStore.ts          basemap, view, layers, timeWindow, seçimler + BASEMAP_ATTRIBUTION
    watchlistStore.ts    kurallar + seen (zustand persist)
  services/api.ts        tüm API tipleri ve çağrıları

workers/api/src/
  index.ts               rotalar + scheduled() cron handler + OUT_OF_SCOPE
  cache.ts               KV önbellek (ctx.waitUntil ile yazma)
  lib/
    cache-window.ts      KV kota koruması (aylık pencere)
    push.ts              RFC 8291/8188/8292 — SIFIR bağımlılık
    push-store.ts        abonelikler (tek KV anahtarı)
    push-cron.ts         cron mantığı (fetcher DIŞARIDAN enjekte)
    watch-rules.ts       bölge/eşik eşleştirme
    outage-country.ts    Radar ülke kodu (ASN yedeği)
  providers/             usgs, celestrak, finance, news, fires, weather, radar, briefing, flights
```

---

## ⚠️ ÖĞRENİLEN TUZAKLAR — bunları tekrar yaşamayın

### 1. Lighthouse'u SwiftShader ile ÇALIŞTIRMAYIN

`--use-angle=swiftshader` (yazılımsal WebGL) TBT'yi **9.590 ms** yapıyor;
GPU'lu Chrome'da aynı sayfa **360 ms**. Site hatası değil, **ölçüm artefaktı**.
Ayrıca CPU'yu aşırı yoruyor (kullanıcı bilgisayarı ısınıyor).

```powershell
$env:CHROME_PATH = "C:\Program Files\Google\Chrome\Application\chrome.exe"
npx lighthouse <url> --preset=desktop --chrome-flags="--headless=new --no-sandbox"
```

### 2. `requestRenderMode: true` iken `camera.flyTo` İLERLEMEZ

Ölçüm: rr=true → kamera yerinde; rr=false → hedefe gidiyor.
`GlobeView.tsx`'te uçuş boyunca kapatılıp bitince geri açılıyor.

### 3. Sahne ilk karesini çizmeden `flyTo` → uçuş dakikalarca sürer

1,2 sn'lik uçuş 30 sn+ sürüyor. Çözüm: ilk render bekle, varmadıysa `setView`.

### 4. Gizli panel `-translate-x-full` ile DÜZENDEN ÇIKMAZ

CSS transform yalnızca görsel; flex'te yer kaplamaya devam eder.
Bu yüzden `-ml-52` / `-mr-64` kullanılıyor. **Yoksa canvas 40 px kalır ve
Cesium hiç render etmez** (bu, "Haritada göster çalışmıyor" hatasının gerçek
sebebiydi).

### 5. Cesium kredi metnini kendi döngüsünde TEMİZLER

`creditContainer.textContent` boşalıyor → DOM'dan okumak imkânsız.
Çözüm: `BASEMAP_ATTRIBUTION` sabiti (appStore.ts). Atıf **yasal zorunluluk**
(Sentinel-2 = CC BY-NC-SA 4.0).

### 6. `wrangler secret put` PowerShell pipe'ı ile BOŞ değer yükleyebilir

Kullan: `npx wrangler secret bulk <json-dosyasi>`.

### 7. `vite preview` bu projede SPA fallback yüzünden siyah ekran verir

Doğrulama için `npm run dev` kullan veya kendi statik sunucunu yaz.
**Bu bilinen bir sorun, budama/proje hatası değil.**

### 8. `cmd /c "set VAR=x && ..."` KULLANMA

cmd boşluğu değere katar, `CESIUM_BASE_URL` bozulur. PowerShell `$env:` kullan.

---

## 🛠️ ÇALIŞTIRMA

```powershell
# Terminal 1 — API (port 8787)
cd C:\Users\Emirhan\Desktop\interactive-globe\workers\api
npm run dev

# Terminal 2 — Arayüz (port 5173)
cd C:\Users\Emirhan\Desktop\interactive-globe\apps\web
npm run dev
```

**Yerel API için `.dev.vars` gerekir** (gitignore'da):
```
CLOUDFLARE_RADAR_TOKEN=...   # yoksa kesinti katmanı 503, diğerleri çalışır
VAPID_PUBLIC_KEY=...          # yoksa arka plan bildirimi 503
VAPID_PRIVATE_KEY=...
VAPID_SUBJECT=mailto:...
```
AI brifingi anahtar istemez (`wrangler.toml` içindeki `[ai]` binding).

**Build:**
```powershell
cd apps/web
$env:VITE_BASE_PATH = "/interactive-globe/"
$env:VITE_API_BASE = "https://globe-api.globe-api.workers.dev"
npm run build
```

**Yayın:**
- Arayüz: `git push` → GitHub Actions (~30-40 sn)
- API: `cd workers/api; npx wrangler deploy` (~10 sn)

> **Kural:** Deploy'dan önce `npm run typecheck` **exit kodunu** kontrol et.
> Bir kez bozuk kod canlıya gitti (typecheck 0 olmayınca deploy yine çalışıyor).

---

## 🐛 BİLİNEN SORUNLAR / SINIRLAR

| # | Not |
|---|---|
| 1 | **İlk yükleme masaüstünde ~30 sn** — Cesium 1.14 MB gzip. Mobilde bu yük yok (tablo). |
| 2 | **TLE ilk isteği 60-70 sn** — CelesTrak timeout + yedek zinciri. Sonrakiler cache. |
| 3 | **Tiangong aralıklı** — CelesTrak 522 döndüğünde yok. ISS'in yedeği var, Tiangong'un yok. |
| 4 | **Kesinti işaretçileri ülke merkezinde** — Radar koordinat vermiyor, sadece ülke kodu. |
| 5 | **Radar verisi seyrek** — 30 günde ~10 olay. Katman açıkken boş görünmesi normal. |
| 6 | KV ücretsiz planı günde 1.000 yazma. Cron 10 dk = ~144 yazma (%14). **5 dk yapmayın (%)** |
| 7 | Sentinel-2 mozaiği **z13'te bitiyor** — yakınlaşınca Esri'ye geçin. |
| 8 | `apps/web/README.md` silindi (Vite şablonuydu) — doğru. |

---

## 🎯 SIRADAKİ İŞLER

| # | İş | Süre | Not |
|---|---|---|---|
| **1** | **Tez metni yazımı** | — | **İskelet hazır: `TEZ.md`** (6 bölüm, 44 alt başlık). Kullanıcı "başla" dediğinde bölüm bölüm doldurulur. Sonra `python tools/md2docx.py` ile `TEZ.docx` üretilir |
| **2** | Gerçek cihazda push testi | 30 dk | Kullanıcı yapar: sağ panel → izleme listesi → kural → ARKA PLAN BİLDİRİMİ → izin ver |
| 3 | `TEZ.md` içindeki `[[...]]` alanları | — | Üniversite, danışman, öğrenci no, kaynakça |
| 4 | Uçuş katmanı | — | Kaynaklar açılırsa `FLIGHTS_ENABLED = true` |

---

## ✅ BU OTURUMDA YAPILANLAR (11 Aralık — 2. oturum)

| İş | Sonuç |
|---|---|
| **Doküman senkronu** | Künye 31→**60 commit**, 3.672→**6.935 satır**; faz 3–6 "⏳"→✅; API tablosuna 4 push rotası; §5 dosya haritası gerçek 65 dosya; `PLAN.md` tarihsel kayda dönüştürüldü |
| **`TEZ.md` iskeleti** | 6 bölüm, 44 alt başlık, 11 şekil + 9 tablo dizini. Metin yazılmadı, doğrulanmış madde notları |
| **`tools/md2docx.py`** | Markdown→docx, python-docx, TNR 12 / 1,5 satır / A4 / tez kenar boşlukları. `**kalın**` + `` `kod` `` iç içe destekli. 243 paragraf, kirli satır 0 |
| **`figs/` 11 figür** | Canlı siteden: harita (4 katman açık), detay kartı, zaman çubuğu, brifing, izleme+push, tablo, mobil tablo+harita, 2 Lighthouse raporu. + mimari şeması (`fig-01-mimari.md`) |
| **🐛 404 regresyonu bulundu ve düzeltildi** | `Assets/IAU2006_XYS` budanmıştı ama Cesium çalışma anında istiyor → konsolda 404 → Lighthouse BP 96. Geri eklendi (+1,76 MB), yorumla kilitlendi |
| **Source map açıldı** | `build.sourcemap: true` → `valid-source-maps` geçti |
| **Lighthouse yeniden ölçüldü** | Mobil **100/100/100/100** (LCP 1,0 s). Masaüstü perf **68–85 arası dalgalı** (Cesium chunk ayrıştırma) → tezde aralık verilecek |
| **Boyut iddiaları düzeltildi** | "3,19 MB" → **4,91 MB** (IAU geri geldiği için). 4 dosyada güncellendi |

> **Öğrenilen tuzak (#9):** Cesium `EXCLUDE` listesine dosya eklerken "kullanmıyoruz"
> gerekçesi yetmiyor — **çalışma anında gerçekten istenmiyor mu** diye konsoldan
> doğrulanmalı. IAU2006_XYS budaması aylarca sessiz 404 üretmiş.

---

## ✅ ÖNCEKİ OTURUM (11 Aralık — 1. oturum)

| İş | Sonuç |
|---|---|
| Sentinel-2 cloudless 2024 altlığı | 4. seçenek, 52 karo doğrulandı |
| **Atıf sorunu çözümü** | Cesium temizliyordu → sabitten yazıyoruz, 4 altlıkta doğrulandı |
| **Panel erişim hatası** | Düğme panel içindeydi → üst çubuka taşındı; dar ekranda akordeon |
| Doc tutarlılığı | Test sayıları (71→51+24), eskimiş notlar, README kalite tablosu |

Önceki oturumda: KV kota koruması, 35 Worker testi, Cesium budaması,
mobil "veri önce" mimarisi (Lighthouse 56→100), Web Push arka plan bildirimi.

---

## 📌 YENİ OTURUM BAŞLANGICI

```
interactive-globe projesine devam. OTURUM_DEVRAN.md oku.
```

Yeni oturumda **ilk iş**: `git log --oneline -3` + `git status` ile senkron
kontrol, sonra kullanıcının ne istediğini sor.
