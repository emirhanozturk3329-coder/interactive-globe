# OTURUM DEVRANI — 11 Aralık 2026 (gece)

> **Yeni oturumda okunacak İLK dosya budur.** Sıfır bağlamla açılan bir oturumun
> ihtiyaç duyduğu her şey burada. Daha derin teknik kayıt: `PROJE_DOKUMANI.md` (18 bölüm).
> **Gerekçeler ve hikâye:** `OTURUM_KAYDI.md` (bu oturumda ne oldu, neden öyle karar verildi).
>
> **Son commit:** `git log -1` ile bak (sabit hash yazılmaz — her doküman commit'inde değişir).
> **Ölçek (11 Aralık 2026 itibarıyla):** 66 commit · 6.935 satır TS/TSX · 65 kaynak dosya · 13 rota
> (Commit sayısı doküman commit'leriyle artar; **kod satırı ve dosya sayısı** kalıcı ölçüdür.)

---

## ⚡ 30 SANİYELİK ÖZET

**Proje:** Interactive Globe — 3D dünya üzerinde canlı veri katmanları
(deprem, uydu, yangın, hava, internet kesintisi, piyasa, haber) + AI brifing +
izleme listesi + arka plan bildirimi + erişilebilir tablo görünümü
+ **gece/gündüz teması**.

**Durum:** Canlıda, çalışıyor. **Tüm planlı fazlar (0–6) bitti. Maliyet 0 TL.** API `0.6.0`.
Tema işi (12 Aralık) canlıya alındı: 34 kontrast çifti, axe 0 ihlal.

**Sıradaki iş:** **Kod tarafında zorunlu iş yok** (platform tamam ve canlı).
Kalan işler:
1. **Tez metni yazımı** — iskelet hazır (`TEZ.md`), yazım **kullanıcı açık talimat verene kadar başlamaz**
2. Gerçek cihazda push bildirimi testi (kullanıcı yapar)

> İsteğe bağlı kod işleri (kimse istemedi, sadece kayıtlı): uçuş katmanını açmak
> (`FLIGHTS_ENABLED`), Lighthouse figürünü tazelemek. Bunlar **talep olmadan yapılmaz**.

---

## 🔗 ADRESLER

| Ne | Adres |
|---|---|
| **Site** | https://emirhanozturk3329-coder.github.io/interactive-globe/ |
| **API** | https://globe-api.globe-api.workers.dev |
| Repo | https://github.com/emirhanozturk3329-coder/interactive-globe |
| **Yerel** | `C:\Users\Emirhan\Desktop\interactive-globe` |

**GitHub:** `emirhanozturk3329-coder` · **Cloudflare:** `emirhanozturk3329@gmail.com`
**KV namespace id:** `1aac1d70d4b043fea695d1005d3d316e`

---

## 🙋 KULLANICI ÇALIŞMA TARZI — bunlara uyulur

| Kural | Ayrıntı |
|---|---|
| **Site linki** | Her işlemden sonra site linki verilir |
| **Kod değişikliğinden önce sor** | Arayüz/kod isteği gelirse önce plan + onay, sonra uygula |
| **Tez yazımı** | Metin yazımı **açık talimat olmadan başlamaz** ("başla", "tez yaz", "devam et" hepsi geçerli). Talimat gelince **hangi bölümden** başlanacağı sorulur |
| **Uydurma metrik yok** | Ölçülmemiş hiçbir sayı yazılmaz (FPS, GPU %, mm²). Ölçüm dalgalıysa **aralık** verilir |
| **Türkçe** | Arayüz TR varsayılan; tez Türkçe. Kullanıcıya Türkçe yanıt |
| **Sadelik** | İstenmeyen özellik/soyutlama eklenmez; gereksiz refactor yapılmaz |

> Bu proje **PCB_Projem ile karıştırılmamalı** — o ayrı depo (YOLO eğitimi).
> Yoruma açık bir istek gelirse kod yazmadan önce sorulur.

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
| **Gece/gündüz teması** | Üst çubukta ☾/☀ şalteri; seçim kalıcı, ilk kare doğru (FOUC yok) |
| PWA | Kurulabilir, service worker, /api önbelleklenmez |
| TR/EN | localStorage'da saklanır |

### Çalışmayanlar (bilinçli, gerekçeli)

| Özellik | Sebep |
|---|---|
| **Uçuşlar** | OpenSky/adsb.fi/adsb.lol/airplanes.live **hepsi** Cloudflare'den engelli. Kod hazır: `workers/api/src/index.ts:526` → `const FLIGHTS_ENABLED = false` → `true` yapılır |
| **`/api/query`** | Serbest soruda uydurma riski → **410 + gerekçe** döner (kapsam dışı) |
| **Google Earth görüntüsü** | ToS ihlali olurdu (ücretli Maps Platform + Maxar lisansı) |

---

## 📊 ÖLÇÜLEN KALİTE (iddia değil, ölçüm)

### Lighthouse — 11 Aralık, GPU'lu Chrome, canlı site

| Kategori | Masaüstü | **Mobil** |
|---|---|---|
| Performans | **68–85 (varyans)** | **100** |
| Erişilebilirlik | 100 | **100** |
| Best practices | 100 | **100** |
| SEO | 100 | **100** |

Mobil: FCP 1,0 s · **LCP 1,0 s** · TBT 0 ms · CLS 0
Masaüstü: FCP 0,5 s · LCP 2,1 s · TBT 250–430 ms · CLS 0,016

> **Masaüstü perf tek sayı değildir:** art arda 68 / 78 / 85 ölçüldü
> (Cesium 4,2 MB chunk ayrıştırma, main-thread 2,2 s → CPU'ya duyarlı).
> Tezde **aralık** yazılır. Görseller: `figs/fig-10/11-lighthouse-*.png`

> **Neden mobil masaüstünden yüksek:** Zayıf cihazda Cesium (1,14 MB gzip)
> **hiç indirilmiyor**; veri tablosu açılıyor. 3D tek dokunuş uzakta (HARİTA düğmesi).

### Testler — 75 toplam (+34 kontrast çifti, +2 saf yardımcı testi)

```powershell
cd workers/api; npm test    # 51 test   (+ npm run typecheck VAR)
cd apps/web;   npm test     # 28 test + 34 kontrast çifti (17 × 2 tema)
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
| `apps/web/tests/contrast-text.test.mjs` | 4 | Rozet metin rengi türetimi (14 veri rengi) |
| `apps/web/tests/quake-color.test.mjs` | 4 | Deprem ölçeği, eşik sınırları, iki palet |
| `apps/web/tests/data-contrast.test.mjs` | 5 | Veri token'ları + rozet, iki tema |
| `apps/web/tests/color-scheme.test.mjs` | 1 | `color-scheme` cascade (özgüllük + sıra) |
| `apps/web/tests/contrast.mjs` | **34 çift** | WCAG AA, **alfa kompozisyonlu**, 17 çift × 2 tema + regresyon |

### Varlık boyutu

**Cesium statik: 6,72 MB → 4,91 MB (−%27)** — `apps/web/scripts/copy-cesium.mjs` içindeki `EXCLUDE`.

> ⚠️ **`Assets/IAU2006_XYS` EXCLUDE listesine GERİ EKLENMEZ** (28 dosya, 1,76 MB).
> (`EXCLUDE` = kopyalanmayacaklar listesi; şu an **listeden çıkarılmış** durumda,
> yani dosyalar kopyalanıyor.) Budandığında Cesium çalışma anında
> `IAU2006_XYS_18.json` istiyor → 404 → konsol hatası → Lighthouse best-practices 96.
> Dosyada bu uyarı yorumla yazılı.

### Build çıktısı (11 Aralık)

| Dosya | Ham | gzip |
|---|---|---|
| `index-*.js` (iskelet) | 378 KB | **116 KB** |
| `GlobeView-*.js` (Cesium) | 4228 KB | 1137 KB |
| `index-*.css` | 28 KB | 6 KB |
| `cesiumStatic/` | 4,91 MB | — |
| `.map` dosyaları | 18,8 MB | (yalnızca DevTools açıkken iner) |

---

## 📄 TEZ DURUMU — en önemli devir kalemi

| Dosya | İçerik | Durum |
|---|---|---|
| **`TEZ.md`** | 6 ana bölüm + ön bölümler; **42 alt başlık**, **11 şekil + 9 tablo** dizini, **23 `[[...]]` alanı**. Madde notları doğrulanmış kaynaklardan; **paragraf metni YOK** | İskelet hazır |
| **`TEZ.docx`** | Aynı içerik, tez biçimi: TNR 12, 1,5 satır, A4, sol 3 cm. **244 paragraf, 2 gerçek tablo** (şekil/tablo *dizinleri* henüz Word tablosu değil, madde listesi) | Üretildi |
| **`tools/md2docx.py`** | Markdown → docx (python-docx). `**kalın**` + `` `kod` `` iç içe destekli | Çalışıyor |
| **`figs/`** | **11 şekil**: 10 PNG (canlı siteden) + `fig-01-mimari.md` şeması + `README.md` (kaynak/tarih/yeniden üretim) | Tam |

**Tez yapısı (kullanıcı kararı: standart bitirme tezi, tam kapsam ~35–45 sayfa):**
Özet → Abstract → İçindekiler → Giriş → Kuramsal/İlgili Çalışmalar → Yöntem →
Gerçekleme → Bulgular/Tartışma → Sonuç → Kaynaklar → Ekler

**Yazım komutu geldiğinde izlenecek yol:**
1. `TEZ.md`'yi bölüm bölüm doldur, **her bölüm sonunda durup kullanıcıya göster**
2. Bitince `python tools/md2docx.py TEZ.md TEZ.docx`
3. Aşağıdaki `[[...]]` alanları kullanıcı girdisi bekliyor

**Kullanıcıdan istenecek alanlar (21 benzersiz, `TEZ.md` içinde `[[...]]`):**

| Grup | Alanlar |
|---|---|
| **Künye** | Üniversite/fakülte/bölüm · Tez başlığı · Öğrenci adı + numara · Danışman · Teslim tarihi · Jüri üyeleri |
| **Kaynakça** (en çok eksik) | CesiumJS/WGS84-ECEF · Cloudflare Workers/KV · cache-aside deseni · LLM halüsinasyon literatürü (2 kaynak) · RFC 8291/8188/8292 · WCAG 2.1 · literatürdeki boşluk (2-3 kaynak) |
| **İçerik üretimi** | Karşılaştırma tablosu (platform × katman × zaman × erişilebilirlik × maliyet) · ADR gerekçeleri · Şekil 1 çizimi · test çıktısı görüntüsü · hata vakaları paragrafları |
| **İsteğe bağlı** | Kullanıcı testi (SUS/UEQ) — şu an yok, jüri isterse eklenir |

---

## 🏗️ MİMARİ — dosya haritası

```
apps/web/src/
  components/
    GlobeView.tsx        Cesium viewer, katmanlar, tıklama, uçuş, atıf (EN BÜYÜK)
    TopBar.tsx           dil, altlık, HARİTA/TABLO, PANEL düğmeleri
    TablePanel.tsx       erişilebilir tablo görünümü
    TimelineBar.tsx      zaman çubuğu (1970→bugün)
    QuakeDetailCard / FireDetailCard / OutageDetailCard / WatchlistAlerts
    panels/              LeftPanel, EarthquakeSummary, RightPanel,
                         BriefingPanel, WatchlistPanel, PushSettings,
                         FinancePanel, NewsPanel
  layers/                earthquakes, fires, outages, satellites, weather, flights
  lib/
    camera.ts            kamera köprüsü (Cesium import ETMEZ) + pendingFly
    markers.ts           canvas dairesel işaretçi üreteci
    device.ts            zayıf cihaz tespiti (saf, testli)
    watchlist.ts         kural mantığı (saf, testli)
    push-client.ts       Web Push abonelik
    pwa.ts               service worker kaydı (yalnız production)
    time.ts              göreli zaman biçimleme
  stores/
    appStore.ts          basemap, view, layers, timeWindow, seçim + BASEMAP_ATTRIBUTION
    watchlistStore.ts    kurallar + seen (zustand persist)
  services/api.ts        tüm API tipleri ve çağrıları

workers/api/src/
  index.ts               13 rota + scheduled() cron + OUT_OF_SCOPE (410)
  cache.ts               KV önbellek (ctx.waitUntil ile yazma, bozuk kayıt kurtarma)
  http.ts                JSON zarfı + CORS
  lib/
    cache-window.ts      KV kota koruması (aylık pencere)
    push.ts              RFC 8291/8188/8292 — SIFIR bağımlılık
    push-store.ts        abonelikler (tek KV anahtarı)
    push-cron.ts         cron mantığı (fetcher DIŞARIDAN enjekte)
    watch-rules.ts       bölge/eşik eşleştirme
    outage-country.ts    Radar ülke kodu (ASN yedeği)
  providers/             usgs, celestrak, finance, news, fires, weather,
                         radar, briefing, flights

kök: TEZ.md, TEZ.docx, tools/md2docx.py, figs/, PROJE_DOKUMANI.md,
     PLAN.md (tarihsel), DEPLOY.md, README.md, LICENSE (MIT)
```

---

## ⚠️ ÖĞRENİLEN TUZAKLAR — tekrar yaşamayın

### 1. Lighthouse'u SwiftShader ile ÇALIŞTIRMAYIN
`--use-angle=swiftshader` TBT'yi **9.590 ms** yapıyor; GPU'lu Chrome'da **250–430 ms**.
Site hatası değil, **ölçüm artefaktı**. CPU'yu da aşırı yorar.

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
Cesium hiç render etmez** ("Haritada göster çalışmıyor" hatasının gerçek sebebi).

### 5. Cesium kredi metnini kendi döngüsünde TEMİZLER
`creditContainer.textContent` boşalıyor → DOM'dan okumak imkânsız.
Çözüm: `BASEMAP_ATTRIBUTION` sabiti (appStore.ts). Atıf **yasal zorunluluk**
(Sentinel-2 = CC BY-NC-SA 4.0).

### 6. `wrangler secret put` PowerShell pipe'ı ile BOŞ değer yükleyebilir
Kullan: `npx wrangler secret bulk <json-dosyasi>`.

### 7. `vite preview` bu projede SPA fallback yüzünden siyah ekran verir
Doğrulama için `npm run dev` kullan. **Bilinen sorun, proje hatası değil.**

### 8. `cmd /c "set VAR=x && ..."` KULLANMA
cmd boşluğu değere katar, `CESIUM_BASE_URL` bozulur. PowerShell `$env:` kullan.

### 9. `apps/web`'de `npm run typecheck` YOK
Komut `Missing script` hatası verir. Tip kontrolü **`npm run build`** içindeki
`node scripts/copy-cesium.mjs && tsc -b && vite build` zincirinde yapılır.
`workers/api`'de ise **var** (`npm run typecheck`).

### 10. Cesium `EXCLUDE`'ya dosya eklerken konsoldan doğrula
"Bu dosyayı kullanmıyoruz" gerekçesi yetmez — Cesium çalışma anında isteyebilir.
IAU2006_XYS budaması aylarca sessiz **404** üretti ve Lighthouse BP'yi 96'ya düşürdü.
Doğrulama: canlı sitede DevTools konsolunda 4xx var mı + Lighthouse `errors-in-console`.

### 11. Puppeteer ekran görüntüsünde viewport'u sayfa yüklenmeden ayarla
`setViewport` geç kalırsa `innerWidth` masaüstü kalır ve zayıf-cihaz tespiti
yanlış sonuç verir (mobilde harita açılır sanılır). **Doğrulama:** `canvas: false`
ve `Tablo` düğmesi `aria-pressed="true"` olmalı.

### 12. Tailwind `@theme` değişkenlerini geçersiz kılmak için blok KATMANsız olmalı
`@theme` çıktısı `@layer theme { :root,:host{…} }` içine düşer. İkinci palet
(`[data-theme='day'] { --color-*: … }`) bu bloğun **dışında** yazılmalı; CSS katman
kuralı gereği katmansız kural katmanlıyı her zaman yener. `@layer` içine yazılırsa
tema değişmez. (Derlenmiş CSS'te doğrulandı.)

### 13. `:root` ile `[data-theme='day']` AYNI özgüllükte — sıra belirler
`color-scheme` gibi **özel olmayan** özelliklerde bu tuzağa düşülür: ikisi de (0,1,0),
`@theme` dışı, katmansız → sonra yazan kazanır. `:root { color-scheme: dark }` gündüz
bloğundan sonra gelirse gündüzde **koyu** kalır (select açılır listesi koyu açılır).
Çözüm: `html { color-scheme: dark }` (0,0,1). Kilit: `tests/color-scheme.test.mjs`.

### 14. React'te ÇOCUK efektleri EBEVEYNDEN ÖNCE çalışır
`<html data-theme>` yazan efekt `App.tsx`'teyse, alt bileşenlerin (ör. `GlobeView`)
efektleri **ondan önce** koşar ve `getComputedStyle` ile **eski** değeri okur →
renk bir adım geriden gelir (gündüzden geceye geçince eski renk kalır).
Çözüm: temaya bağlı değeri efekt içinde CSS'ten okumak yerine sabit tut, ya da
`useLayoutEffect` + üst bileşende yaz.

### 15. Palette sabit renk, tema yüzeyinde METİN olarak kullanılıyorsa ayrı sınanmalı
`text-bg` (tema zemin rengi) rozet zemini olarak renkli bir tonun üstünde kullanılırsa
gündüz temasında okunmaz (ölçüldü: 1,49:1). Aynı şekilde `bg-x/20 text-x` deseni
(rozet/toast) düz kontrast listesine girmez. Çözüm: rozet metnini zeminden türet
(`contrastText`), tint desenlerini test çiftlerine ekle.

### 16. Uzay zeminini temaya bağlama
Cesium `scene.backgroundColor` "kürenin arkası"dır = **uzay**. Gündüz temasında krem
yapılınca bozuk görünür. Arayüz kabuğu tema ile değişir, **veri yüzeyi (küre + uzay)
her iki temada koyu** kalır.

### 17. Üst çubuk 390 px'te zaten taşıyor (ÖNCEDEN VAR OLAN kusur)
`header.scrollWidth` 653 px / `clientWidth` 390 px — mevcut ölçüm, tema işinden önce de
böyleydi. Sağdaki dil grubu ve HARİTA/TABLO kesik görünüyor. Yeni öğe eklerken
`shrink-0` verilmezse 2 px'e sıkışır. **Düzeltilmedi** (kapsam dışı, mevcut davranış):
üst çubuk yeniden düzenlenirse ele alınmalı.

---

## 🛠️ ÇALIŞTIRMA

### Ortam (bu makinede doğrulandı)

| Araç | Sürüm / not |
|---|---|
| Node.js | **v26.13.0** |
| npm | **11.20.0** |
| Chrome | `C:\Program Files\Google\Chrome\Application\chrome.exe` |
| Python | 3.13 · **`python-docx` kurulu** (TEZ.docx üretimi için) |
| pandoc | **YOK** (kullanılmıyor, gerekmiyor) |

### Geliştirme (iki terminal)

```powershell
# Terminal 1 — API (port 8787)
cd C:\Users\Emirhan\Desktop\interactive-globe\workers\api
npm run dev

# Terminal 2 — Arayüz (port 5173)
cd C:\Users\Emirhan\Desktop\interactive-globe\apps\web
npm run dev
```

**Yerel API için `workers/api/.dev.vars` gerekir** (gitignore'da: `.dev.vars`, `.dev.vars.*`):
```
CLOUDFLARE_RADAR_TOKEN=...   # yoksa kesinti katmanı 503, diğerleri çalışır
VAPID_PUBLIC_KEY=...          # yoksa arka plan bildirimi 503
VAPID_PRIVATE_KEY=...
VAPID_SUBJECT=mailto:...
```
AI brifingi anahtar istemez (`wrangler.toml` içindeki `[ai]` binding).

### Build + doğrulama

```powershell
cd apps/web
$env:VITE_BASE_PATH = "/interactive-globe/"
$env:VITE_API_BASE  = "https://globe-api.globe-api.workers.dev"
npm run build          # copy-cesium + tsc -b + vite build (tip kontrolü BURADA)
npm test               # 24 test + 13 kontrast
```

```powershell
cd workers/api
npm run typecheck      # BURADA var
npm test               # 51 test
```

### Yayın

- Arayüz: `git push` → GitHub Actions (~30-40 sn), sonra canlıda doğrula
- API: `cd workers/api; npx wrangler deploy` (~10 sn)

> **Kural:** Deploy sonrası **canlıda** doğrula. Commit'in push edildiğini
> varsayma — `git status --branch` + canlı istek ile teyit et.

### Figürleri yeniden üretmek

Şekiller canlı siteden Puppeteer ile alındı. Script'ler geçici klasörde tutuldu
(`%TEMP%\opencode\shots\`), repoda **yok**. Yeniden üretmek için:

```powershell
# 1) puppeteer-core kur (Chrome zaten kurulu, tam Chromium indirmeye gerek yok)
$dir = "$env:TEMP\opencode\shots"; New-Item -ItemType Directory -Force $dir | Out-Null
Set-Content "$dir\package.json" '{"name":"shots","private":true,"type":"module"}'
npm --prefix $dir install puppeteer-core

# 2) Hedef: 1600x1000 masaüstü · 390x844 mobil (viewport SAYFA YÜKLENMEDEN ayarlanır)
#    Chrome yolu: C:\Program Files\Google\Chrome\Application\chrome.exe
# 3) Çıktı: figs/fig-XX-ad.png  (isimlendirme figs/README.md'deki tabloya uyar)
```

> Lighthouse figürleri: raporu HTML olarak üret (`--output=html`), tarayıcıda aç,
> **konfeti animasyonunu durdur** (yoksa mobil figür bozuk çıkar), skor bölümünü kırp.

---

## 🐛 BİLİNEN SORUNLAR / SINIRLAR

| # | Not |
|---|---|
| 1 | **Küre hazır olması masaüstünde yavaş** — ölçüm (Fast 3G): iskelet FCP **2,2 sn**, "harita hazır" **~35 sn**. Gerçek hızlı bağlantıda daha kısa. Lighthouse metrikleri (FCP 0,5 s / LCP 2,1 s) farklı şeyi ölçer; ikisi karıştırılmamalı. Mobilde bu bekleme yok (tablo açılır). |
| 2 | **TLE ilk isteği 60-70 sn** — CelesTrak timeout + yedek zinciri. Sonrakiler cache. |
| 3 | **Tiangong aralıklı** — CelesTrak 522 döndüğünde yok. ISS'in yedeği var, Tiangong'un yok. |
| 4 | **Kesinti işaretçileri ülke merkezinde** — Radar koordinat vermiyor, sadece ülke kodu. |
| 5 | **Radar verisi seyrek** — 30 günde ~10 olay. Katman açıkken boş görünmesi normal. |
| 6 | KV ücretsiz planı günde 1.000 yazma. Cron 10 dk = ~144 yazma (%14). **5 dk yapmayın** |
| 7 | Sentinel-2 mozaiği **z13'te bitiyor** — yakınlaşınca Esri'ye geçin. |
| 8 | Brifing ilk istekte **502** dönebilir (Workers AI cold start); React Query yeniden dener, panel hata durumunu doğru gösterir |
| 9 | Masaüstü Lighthouse perf **ölçümden ölçüme 68–85** — tekrar edilebilir değil |
| 10 | **Üst çubuk 390 px'te taşıyor** (653 px içerik / 390 px ekran) — **önceden var olan kusur**, tema işinden önce de vardı. Sağdaki dil grubu ve HARİTA/TABLO kesik görünür. Tema şalteri bu yüzden sol tarafa (panel düğmelerinin yanına) alındı. Üst çubuk yeniden düzenlenmeden çözülmez. |
| 11 | **PWA açılış ekranı gece renginde** — `manifest.webmanifest` çalışma anında değişmez; gündüz kullanıcısı da koyu splash görür. Kabul edilen sınır. |
| 12 | **8 haneli hex** `contrastText`'te yanlış okunur (`#ff0000ff` → mavi kanal alfa sanılır). Bugün hiçbir çağıran 8 hane geçmiyor; sözleşme `#rgb`/`#rrggbb`. Düzeltmesi: `full.slice(0,6)`. |

---

## 🎯 SIRADAKİ İŞLER

| # | İş | Tür | Not |
|---|---|---|---|
| **1** | **Tez metni yazımı** | **Zorunlu sıradaki iş** | İskelet `TEZ.md`'de hazır. **Kullanıcı açık talimat verene kadar başlama.** Bölüm bölüm yaz, her bölümde dur |
| **2** | `TEZ.md` içindeki `[[...]]` alanları | Kullanıcı girdisi | Üniversite, danışman, öğrenci no, **kaynakça** |
| 3 | Gerçek cihazda push testi | Kullanıcı yapar | Sağ panel → izleme listesi → kural → ARKA PLAN BİLDİRİMİ → izin ver |
| 4 | Lighthouse figürünü tazele | **İsteğe bağlı** | Talep olmadan yapılmaz. Rapor `figs/fig-10/11`; perf dalgalı olduğu için tezde aralık kullan |
| 5 | Uçuş katmanı | **İsteğe bağlı** | Talep olmadan yapılmaz. Kaynaklar açılırsa `FLIGHTS_ENABLED = true` |

---

## ✅ BU OTURUMDA YAPILANLAR (12 Aralık — arayüz kimliği + tema)

| İş | Sonuç |
|---|---|
| **Arayüz yeniden tasarımı (tema)** | Kullanıcı "jenerik AI arayüzü" itirazı → 3 yön + 6 palet denendi, mockup'larla karar verildi. Seçim: **Gece = Grafit+Kemik**, **Gündüz = Kâğıt** |
| **İki palet, tek dil** | `index.css`: `@theme` gece, katmansız `[data-theme='day']` gündüz. 17 renk token'ı, tek kaynak |
| **Şalter + kalıcılık** | Üst çubukta ☾/☀; `localStorage`, `index.html`'de FOUC önleyici ~10 satırlık ön-betik |
| **34 kontrast çifti** | `contrast.mjs` artık CSS'i okuyor, her iki temayı sınar. **Palet 3 turda ölçümle düzeltildi** — ilk taslakta 8 çift AA altındaydı, hiçbiri gözle değil hesapla bulundu |
| **3 gerçek hata düzeltildi** | `color-scheme` cascade kaybı (gündüzde select koyu açılıyordu), `danger` 3 yerde AA altı (biri **regresyon**), uzay zemini temaya bağlıydı (bir adım geriden renk) |
| **Rozet kontrastı** | `text-bg` rozet metni gündüzde 1,49:1 → `contrastText` ile zeminden türetiliyor (14 renkte ≥4,5) |
| **Atıf çipi** | Harita üstü atıf zeminsizken gece+sokak'ta 2,54:1 → zemin çipi, 4 altlık × 2 tema okunur |
| **Yeni test dosyaları** | `contrast-text`, `quake-color`, `data-contrast`, `color-scheme` (+14 test) |
| **axe-core denetimi** | Canlı, gündüz teması, WCAG 2.1 A/AA → **0 ihlal** |
| **Lighthouse** | Gece: a11y **100**, BP **100**. Gündüz: axe 0 ihlal |
| **Figürler** | 4 yeni (fig-12/13/14/15) + `fig-02` gece paletiyle yenilendi |
| **Mobil taşma belgelendi** | Üst çubuk 390 px'te taşıyor — **önceden var olan kusur**, tema işinden önce de vardı; şalter bu yüzden sol tarafa alındı |

**Commit'ler (bu oturum):** `5058546` → `102f626` → `e1c3576` → `4d16062` → `af2b53c` →
`d1a1a1b` → `bd0dc1f` → `4ec0c8b` → `9744381` → `478fec5` → `cb123b6` →
`4b32991` (color-scheme fix) → `9bc8cdd` (danger/ok tonları) → `0b1c90e` (gitignore) →
`ccfb018` (şalter mobil + figürler)

---

## ✅ ÖNCEKİ OTURUM (11 Aralık — 2. oturum)

| İş | Sonuç |
|---|---|
| **Doküman senkronu** | Künye 31→**63 commit**, 3.672→**6.935 satır**; faz 3–6 "⏳"→✅; API tablosuna 4 push rotası; §5 dosya haritası gerçek ağaç; `PLAN.md` tarihsel kayda dönüştürüldü |
| **`TEZ.md` iskeleti** | 6 ana bölüm + ön bölümler, 42 alt başlık, 11 şekil + 9 tablo dizini, 23 `[[...]]` alanı. Metin yazılmadı, doğrulanmış madde notları |
| **`tools/md2docx.py`** | Markdown→docx, TNR 12 / 1,5 satır / A4. `**kalın**`+`` `kod` `` iç içe. 244 paragraf, kirli satır 0 |
| **`figs/` 11 şekil** | Canlı siteden 10 PNG: harita (4 katman açık), detay kartı, zaman çubuğu, brifing, izleme+push, tablo, mobil tablo+harita, 2 Lighthouse raporu + mimari şeması (md) |
| **🐛 404 regresyonu düzeltildi** | `Assets/IAU2006_XYS` budanmıştı ama Cesium çalışma anında istiyor → konsolda 404 → BP 96. Geri eklendi (+1,76 MB), yorumla kilitlendi |
| **Source map açıldı** | `build.sourcemap: true` → `valid-source-maps` geçti; BP 96→**100** |
| **Lighthouse yeniden ölçüldü** | Mobil **100/100/100/100** (LCP 1,0 s). Masaüstü perf 68–85 dalgalı → tezde aralık |
| **Boyut iddiaları düzeltildi** | "3,19 MB" → **4,91 MB** (IAU geri geldiği için). 4 dosyada güncellendi |
| **`typecheck` tuzağı belgelendi** | `apps/web`'de script yok; tip kontrolü `build` içinde. Devran dosyası yanlış yönlendiriyordu |

**Commit'ler (bu oturum):** `7ec2575` (tez iskeleti + figürler) → `e738b47` (IAU + sourcemap fix) → `eb1c902` (Lighthouse figürleri + ölçüm tabloları) → `1535384` (devran + AGENTS.md) → `4302110` (sabit hash kaldırıldı)

---

## ✅ ÖNCEKİ OTURUM (11 Aralık — 1. oturum)

| İş | Sonuç |
|---|---|
| Sentinel-2 cloudless 2024 altlığı | 4. seçenek, 52 karo doğrulandı |
| **Atıf sorunu çözümü** | Cesium temizliyordu → sabitten yazıyoruz, 4 altlıkta doğrulandı |
| **Panel erişim hatası** | Düğme panel içindeydi → üst çubuka taşındı; dar ekranda akordeon |
| Doc tutarlılığı | Test sayıları (71 → **75**: 51 Worker + 24 web), eskimiş notlar, README kalite tablosu |

Daha önce: KV kota koruması, 35 Worker testi, Cesium budaması,
mobil "veri önce" mimarisi (Lighthouse 56→100), Web Push arka plan bildirimi.

---

## 📌 YENİ OTURUM BAŞLANGICI

Proje klasöründe **`AGENTS.md`** var; OpenCode onu her oturumda otomatik okur ve
beni bu dosyaya yönlendirir. Yani aşağıdaki mesajı yazmak **zorunlu değil**,
ama yine de en net başlangıç:

```
interactive-globe projesine devam. OTURUM_DEVRAN.md oku.
```

**Yeni oturumun ilk 5 dakikası (sırayla):**

```powershell
cd C:\Users\Emirhan\Desktop\interactive-globe
git log --oneline -3
git status --short --branch      # dal: main · temiz ve origin/main ile senkron olmalı
```

1. `OTURUM_DEVRAN.md` oku (bu dosya) → durum, tuzaklar, sıradaki iş
2. `TEZ.md` oku → tez iskeleti nerede kaldı
3. Canlı sağlık: `https://globe-api.globe-api.workers.dev/api/health` → `0.6.0`
4. Kullanıcıya **tek soru**: tez yazımına mı devam, kod/arayüz isteği mi?
5. Tez yazımı ise: **"hangi bölümden başlayalım?"** diye sor, metni bölüm bölüm yaz

**"Neden böyle yapılmış?" sorusu doğduğunda** → `OTURUM_KAYDI.md`. Tahmin etme, oku.

> **Yapma:** İsteksizin kod değiştirme, refactor etme, metin yazmaya başlama,
> ölçülmemiş sayı üretme.

---

*Bu dosya her oturum sonunda güncellenir. Son güncelleme: 11 Aralık 2026, 2. oturum sonu.*
