# OTURUM DEVRANI — 6 Aralık 2026

> Bu dosya, yeni bir OpenCode oturumuna geçerken bağlamı kaybetmemek için yazıldı.
> **Yeni oturumda ilk okunacak dosya budur.** Ayrıntılı kayıt: `PROJE_DOKUMANI.md`

---

## ⚡ 30 Saniyelik Özet

**Proje:** Interactive Globe — 3D dünya üzerinde canlı veri katmanları (deprem, uydu, yangın, hava, kesinti, piyasa, haber) + AI brifing + izleme listesi + erişilebilir tablo görünümü.
**Durum:** Canlıda, çalışıyor. Tüm planlı fazlar (0–6) bitti. Maliyet 0 TL.
**Son commit:** Sentinel-2 cloudless 2024 katmanı + zorunlu atıflar
**Sıradaki iş:** Opsiyonel — gerçek cihazda push bildirimi testi

---

## ✅ TAMAMLANDI: Sentinel-2 cloudless 2024 altlığı (11 Ara 2026)

### Ne eklendi
Harita altlığı seçicisi artık **4 seçenek**:

| Altlık | Kaynak | Maks. zoom |
|---|---|---|
| Uydu (Esri) | Esri World Imagery | z19 |
| **Sentinel-2** | EOX cloudless 2024 | z13 |
| Koyu | Esri Dark Gray | z16 |
| Sokak | OpenStreetMap | z19 |

**Neden iki uydu seçeneği:** Sentinel-2 bulutsuz mozaik olduğu için küresel
görünümde belirgin şekilde daha temiz (tarla dokusu görünür, bulut yok). Ama
z13'te bitiyor — yakınlaşınca Esri gerekli. Kullanıcı seçiyor.

### Atıf sorunu — 4 deneme başarısız oldu

CC BY-NC-SA 4.0 lisansı **atıf zorunlu** kılıyor. Denenenler:

| # | Deneme | Neden olmadı |
|---|---|---|
| 1 | `creditContainer`'a Tailwind sınıfı | Cesium `className`'i eziyor |
| 2 | Satır içi `style` | Cesium `style`'ı da eziyor → 0×0 |
| 3 | Görünmez kap + `useState` | **Cesium metni kendi döngüsünde temizliyor** (ölçüldü: `textContent` boşalıyor) |
| 4 | Periyodik DOM okuma | Aynı sebeple boş dönüyor |

**Çözüm:** DOM'a hiç güvenmemek. `BASEMAP_ATTRIBUTION` sabiti
(`stores/appStore.ts`) seçili altlığa göre atıf metnini **doğrudan** verir.
Deterministik; Cesium'un temizleme döngüsünden etkilenmez.

### Doğrulama (gerçek tarayıcı, GPU'lu Chrome)

Dört altlıkta da atıf ekranda (sol alt, imleç koordinatlarının üstü):

```
satellite -> Esri, Maxar, Earthstar Geographics
sentinel  -> Sentinel-2 cloudless 2024 · EOX IT Services (CC BY-NC-SA 4.0)
dark      -> Esri, HERE, Garmin, © OpenStreetMap contributors
street    -> © OpenStreetMap contributors (ODbL)
```

Sentinel: **52 karo** başarıyla yüklendi, ekran görüntüsüyle onaylandı.
`tsc` temiz, `oxlint` yeni uyarı yok, 24/24 web testi + 13/13 kontrast.

> **Lisans notu (tezde belirtilmeli):** Sentinel-2 cloudless mozaiği
> **CC BY-NC-SA 4.0** — ticari kullanım yok, atıf zorunlu, türev aynı lisansla.
> Bu proje ticari değil. Esri görüntüleri Esri/Maxar atıfıyla kullanılıyor.
> Google Earth görüntüleri **kullanılmadı** (ToS ihlali olurdu).

---

## 🔗 Adresler

| Ne | Adres |
|---|---|
| Site | https://emirhanozturk3329-coder.github.io/interactive-globe/ |
| API | https://globe-api.globe-api.workers.dev |
| Repo | https://github.com/emirhanozturk3329-coder/interactive-globe |
| Yerel klasör | `C:\Users\Emirhan\Desktop\interactive-globe` |

**Hesaplar:** GitHub `emirhanozturk3329-coder` · Cloudflare `emirhanozturk3329@gmail.com`
**KV namespace id:** `1aac1d70d4b043fea695d1005d3d316e`

> **KULLANICI TERCİHİ:** Her işlemden sonra site linki verilir →
> https://emirhanozturk3329-coder.github.io/interactive-globe/

---

## ✅ Çalışan Özellikler (hepsi canlıda doğrulandı)

| Özellik | Durum | Not |
|---|---|---|
| 3D dünya (Cesium) | ✅ | **4 altlık: Uydu (Esri) / Sentinel-2 / Koyu / Sokak** |
| Deprem katmanı | ✅ | USGS, 1970→bugün zaman yolculuğu |
| Deprem detay kartı | ✅ | Tıkla → magnitüd/derinlik/koordinat/USGS linki + kamera uçuşu |
| Deprem özeti (sol panel) | ✅ | Dağılım, en büyük, en son, ortalama derinlik |
| ISS uydusu | ✅ | `wheretheiss.at` yedeğinden SGP4 |
| **Yangınlar** | ✅ | NASA EONET, 27 olay, turuncu/gri ayrımı, **detay kartı var** |
| **Hava durumu** | ✅ | Open-Meteo, 22 şehir, sıcaklığa göre renk |
| **İnternet kesintileri** | ✅ | Cloudflare Radar, son 30 gün, kırmızı/gri, **detay kartı var** |
| **AI brifing** | ✅ | Workers AI (llama-3.3-70b), gerçek veriden 4 madde, TR/EN |
| **İzleme listesi** | ✅ | Bölge + eşik kuralı, toast + masaüstü bildirimi, 15 birim testi |
| **Arka plan bildirimi** | ✅ | Web Push + 10 dk cron, tarayıcı kapalıyken de çalışır |
| **PWA** | ✅ | Kurulabilir (manifest + SW + ikonlar), /api önbelleklenmez |
| **Erişilebilirlik** | ✅ | Lighthouse **100** (masaüstü + mobil), tablo görünümü, `:focus-visible` |
| Piyasa paneli | ✅ | Frankfurter + CoinPaprika |
| Haber paneli | ✅ | BBC RSS |
| TR/EN geçişi | ✅ | localStorage'da saklanıyor |
| Yükleme ilerleme çubuğu | ✅ | %0→100, 13 kademe, "3D motor indirilir" ipucu |
| Zaman yolculuğu | ✅ | 24sa / 7g / 30g / 1y |

## ❌ Çalışmayanlar (bilinçli, dürüstçe işaretli)

| Özellik | Durum | Sebep |
|---|---|---|
| **Uçuşlar** | ⚠️ "ERİŞİLEMİYOR" | OpenSky/adsb.fi/adsb.lol/airplanes.live + 4 proxy **hepsi** Cloudflare ağından engelli. Kod hazır, `FLIGHTS_ENABLED = true` ile açılır |
| **Tiangong** | ❌ Yok | CelesTrak Cloudflare IP'lerinden timeout; ücretsiz yedek bulunamadı |

---

## 📊 Performans (bu oturumda yapılan iş)

| Ölçüm | Önce | Sonra |
|---|---|---|
| İlk görünen içerik (Fast 3G) | ~27 sn boş ekran | **2.2 sn** |
| İlk harita karosu | 83 sn | **33 sn** |
| Önden inen JS (gzip) | 1.47 MB | **104 KB** |
| Cesium paketi | 4985 KB | 4220 KB (gzip 1135 KB) |

**Yapılan 4 optimizasyon:**
1. `React.lazy` + `Suspense` — GlobeView tembel yüklenir, iskelet anında çizilir
2. `lib/camera.ts` Cesium'dan ayrıldı — paneller artık Cesium import etmiyor
3. Named import (`import { Viewer } from 'cesium'`) — tree-shaking çalışıyor
4. Skybox (849 KB) + `approximateTerrainHeights` (98 KB) kapatıldı

**Kalan darboğaz:** Cesium çekirdeği 1109 KB gzip — küçültülemez (3D motorun kendisi).

---

## ✅ TAMAMLANDI: İnternet Kesintileri (Cloudflare Radar)

**6 Ara 2026 — canlıda doğrulandı.** `GET /api/layers/outages` → 30 günde 10 olay.

Yazılan dosyalar:
```
workers/api/src/providers/radar.ts   → yeni (Radar istemcisi + ülke konumu çözümü)
workers/api/src/index.ts             → /api/layers/outages ucu (API 0.5.0)
apps/web/src/hooks/useOutages.ts     → yeni
apps/web/src/layers/outages.ts       → yeni (Cesium katmanı)
apps/web/src/components/OutageDetailCard.tsx → yeni
```

**Öğrenilen iki kısıt (tezde belirtilmeli):**
1. `annotations/outages` **koordinat vermiyor**, sadece ülke kodu. Konum
   `entities/locations/{code}`'dan ayrıca alınıp 7 gün cache'leniyor →
   işaretçiler **ülke merkezinde**, olayın tam yerinde değil.
2. **ASN düzeyi** kesintilerde `locations` boş; ülke `asnsDetails[].location.code`
   içinde. Bu yedek olmadan olayların ~yarısı kayboluyordu (kodda çözüldü).

**Pencere 30 gün:** 7 günde 2 olay vardı, katman boş görünüyordu.

**Token:** `wrangler secret put CLOUDFLARE_RADAR_TOKEN` ile yüklendi.
Yerel geliştirme için `workers/api/.dev.vars` (gitignore'da — bu oturumda eklendi).
Token izni: `User Details: Read` (docs'a göre; `Account Analytics` değil).

---

## ✅ TAMAMLANDI: Faz 4a — AI Brifing (Cloudflare Workers AI)

**6 Ara 2026 — canlıda doğrulandı.** `GET /api/briefing?lang=tr` → gerçek veriden
4 maddelik Türkçe/İngilizce brifing. API 0.6.0.

Yazılan dosyalar:
```
workers/api/src/providers/briefing.ts        → yeni (snapshot + prompt + Workers AI)
workers/api/src/index.ts                     → /api/briefing (API 0.6.0)
workers/api/wrangler.toml                    → [ai] binding
apps/web/src/hooks/useBriefing.ts            → yeni
apps/web/src/components/panels/BriefingPanel.tsx → yeni
```

### Neden Workers AI (Groq değil)

Groq'a giriş (`console.groq.com/authenticate`) "Something went wrong" hatası verdi;
Groq durum sayfası %100 ayaktaydı, yani sorun giriş akışında. Workers AI seçildi:

| | Groq | Workers AI |
|---|---|---|
| Kayıt/anahtar | gerekir | **gerekmez** (`env.AI` binding) |
| Ücretsiz kota | 8K token/dk | 10.000 neuron/gün |
| Kapasite | ~sınırlı | **günde ~380 brifing** (~72 neuron/brifing) |
| Model | `openai/gpt-oss-20b` | `@cf/meta/llama-3.3-70b-instruct-fp8-fast` |

### Tasarım kuralı (AGENTS.md — uydurma yasak)

- Modele **yalnızca bizim topladığımız gerçek veri özeti** verilir
  (`buildSnapshot`: deprem dağılımı, en büyük/en yeni, yangın sayısı,
  kesinti özeti, hava uçları). Tam listeler değil → ~420 karakter, token dostu.
- Prompt'ta 6 açık kural var: "verilmeyen sayı/olay/tahmin **uydurma**",
  "veri yoksa o konuda yorum yapma", "3-4 madde, madde başına 1 cümle".
- Panelde **"AI · yalnızca uygulama verisi"** etiketi gösterilir.

### Doğrulama (ölçüldü, iddia değil)

- **13/13 birim testi geçti** (boş veri → hiçbir satır uydurulmuyor;
  dolu veri → sayılar doğru: M6+ sayısı, en büyük, ortalama derinlik,
  devam eden kesinti; TR + EN; snapshot < 1200 karakter).
- Canlı çıktı snapshot ile birebir tutarlı: 45 deprem / M5.6 en büyük /
  26 yangın (8 gerçek) / 9 kesinti / Buenos Aires 29°C.
- Türkçe karakterler UTF-8 doğru (ham bayt kontrolü: `C4 B1` = `ı`).
  Konsolda `�` görünmesi PowerShell'in görüntü kodlaması, veri değil.
- Panel ekran görüntüsüyle doğrulandı (metin + etiket + saat damgası).
- İlk çağrı ~8,7 sn (model), cache'ten sonra ~13 ms. TTL 30 dk.

### Kota notu

Ücretsiz neuron günde 10.000; bir brifing ~72 neuron → ~**138 brifing/gün**
(önceki tahmin 380 fazla iyimserdi). 30 dk cache ile normal kullanımda
günde 2-4 brifing olur, kota rahat yeter.

### Kalan: Faz 4b — doğal dil sorgu (`/api/query`)

`POST /api/query` hâlâ 501 döner (`PLANNED` listesinde). Aynı snapshot
mantığıyla yapılabilir ama **kota** ve **halüsinasyon** riski daha yüksek
(serbest soru → model daha çok uydurur). Öneri: brifing oturduktan sonra
ayrı ele alınsın.

---

## ✅ TAMAMLANDI: Faz 5 — Watchlist + PWA kurulabilirlik

**6 Ara 2026 — canlıda doğrulandı.**

Yazılan dosyalar:
```
apps/web/src/lib/watchlist.ts                    → yeni (SAF mantık, birim testli)
apps/web/src/stores/watchlistStore.ts            → yeni (zustand persist)
apps/web/src/components/panels/WatchlistPanel.tsx → yeni
apps/web/src/components/WatchlistAlerts.tsx      → yeni (toast + masaüstü bildirimi)
apps/web/src/lib/pwa.ts                          → yeni (SW kaydı, yalnız production)
apps/web/public/manifest.webmanifest             → yeni
apps/web/public/sw.js                            → yeni
apps/web/public/icon-192.png / icon-512.png      → yeni (favicon'dan üretildi)
apps/web/tests/watchlist.test.mjs                → yeni (15 test)
```

### Watchlist davranışı

- Kullanıcı **bölge + minimum magnitüd** seçer ("Türkiye · M4+")
- Deprem verisi her yenilendiğinde kurallar değerlendirilir
- **İlk gözlem taban çizgisi kurar, uyarı ÜRETMEZ** — sayfa ilk açıldığında
  geçmişteki tüm olaylar için bildirim yağmaz (bu, testle sabitlendi)
- Aynı olay bir daha uyarı vermez (`seen` listesi, kural başına 300 kimlik)
- Toast + (izin varsa) masaüstü bildirimi + "Haritada göster"

**Bu bölümdeki kısıt Faz 5b ile AŞILDI:** arka plan bildirimi artık var
(Web Push + 10 dk cron, tarayıcı kapalıyken de çalışır). Uygulama içi toast
hâlâ yalnızca uygulama açıkken çalışır; o, anlık geri bildirim içindir.

**Bölge kutuları yaklaşıktır.** Türkiye kutusu (35.5–42.5N, 25.5–45E) Avrupa
kutusunun içinde kaldığı için bir Türkiye depremi iki kurala da takılabilir.
Arayüz tek toast gösterdiği için kullanıcı bunu hissetmez; testte belgelendi.

### PWA

- `display: standalone`, alt yol uyumlu (`start_url: "./"`, relative ikonlar)
- Service worker **/api'yi asla önbelleklemez** (veri taze kalmalı)
- Yalnızca hash'li `/assets/` ve `/cesiumStatic/` önbelleklenir
- Dev'de SW kaydedilmez (HMR/önbellek çakışması)

### Doğrulama (ölçüldü)

- **15/15 birim testi** (`cd apps/web; npm test`) — taban çizgisi, tekrar
  engelleme, çoklu olay toplama, devre dışı kural, seen sınırı, bbox geçerliliği
- Panel ekran görüntüsü: 3 kural, devre dışı olan üstü çizili, kutu notu doğru
- **Toast ekran görüntüsü:** `Dünya · 48 yeni deprem (en büyük M5.6)` +
  `D'Entrecasteaux Islands region` + "Haritada göster"
- Canlıda: manifest/sw/ikonlar HTTP 200, doğru MIME tipleri, TR karakterler sağlam

> Test sırasında toast'un 15 sn'lik otomatik kapanması headless Chrome'un
> *virtual time*'ı ile anında doluyordu; doğrulamak için süre geçici olarak
> uzatıldı, **sonra 15.000'e geri alındı**.

---

## ✅ TAMAMLANDI: Faz 6 — Cila

**9 Ara 2026 — canlıda doğrulandı. Tüm planlı fazlar bitti.**

| İş | Yapılan |
|---|---|
| GitHub action sürümleri | `checkout` v4→**v7**, `setup-node` v4→**v7**, `upload-pages-artifact` v3→**v5**, `deploy-pages` v4→**v5**. Hepsi `node24`; GitHub'ın "Node 20 deprecated" uyarısı **gitti** (workflow anotasyonu boş) |
| Lisans | `LICENSE` — MIT, 2026 |
| `apps/web/README.md` | Silindi (Vite şablonuydu) |
| Recharts | Kaldırıldı (38 paket) |
| Erişilebilirlik | `:focus-visible` stili, `h1` eklendi, `h3`→`h2` sıra düzeltmesi, kontrast denetimi |
| Deprecation | `mobile-web-app-capable` eklendi |
| README | Canlı adres, MIT, test bölümü, güncel faz tablosu |

### Ölçülen erişilebilirlik sonuçları

- **WCAG kontrast: 12/12 çift AA geçti** (`tests/contrast.mjs`, küçük metin eşiği 4.5:1).
  En düşük: `text-dim / surface-2` = **5.12:1**. En yüksek: `text-strong / surface` = 16.19:1.
- **Başlık hiyerarşisi canlıda:** 1× `h1`, 2× `h2`, 1× `h3` — sıra atlaması yok.
  (Önceden hiç `h1` yoktu ve `h3` doğrudan geliyordu.)
- Odak halkası yalnızca klavyede görünüyor (`:focus-visible`), fare tıklamasında çıkmıyor.

### ⚠️ Düzeltilen yanlış iddia

Dokümanda ve bu oturumda "Recharts kurulu ama kullanılmıyor (~150 KB)" yazıyordu.
**Ölçüldü: Recharts bundle'a hiç girmiyordu** (import edilmediği için tamamen
tree-shake edilmiş). Kaldırmak doğru karar ama gerekçe *performans değil*:
`node_modules` 8.5 MB küçüldü, kurulum süresi ve bağımlılık yüzeyi azaldı.
Tarayıcıya giden boyut **değişmedi**.

### WatchlistAlerts sadeleştirmesi

`alert` state'i effect içinde `setState` ile kuruluyordu (React lint uyarısı).
Uyarıyı bastırmak yerine **`useMemo` ile türetmeye** geçildi; masaüstü bildirimi
tekrarı `useRef` ile engelleniyor. Toast yeniden ekran görüntüsüyle doğrulandı.

---

## 📊 Proje durumu

| Faz | Durum |
|---|---|
| 0–2d | ✅ |
| 3 (yangın, hava, kesinti) | ✅ · uçuşlar ❌ (kaynak engelli) |
| 4a (AI brifing) | ✅ |
| 5 (watchlist + PWA) | ✅ |
| 6 (cila) | ✅ |

**Testler:** `cd apps/web; npm test` → 15 watchlist testi + 12 kontrast çifti.

## 📊 Lighthouse — gerçek ölçüm (10 Ara 2026)

**Canlı site:** https://emirhanozturk3329-coder.github.io/interactive-globe/

| Kategori | Skor |
|---|---|
| **Erişilebilirlik** | **100** |
| **Best practices** | **100** |
| **SEO** | **100** |
| Performans (GPU'lu) | **74** |

### Metrikler (masaüstü, GPU açık)

| Metrik | Değer |
|---|---|
| First Contentful Paint | 0.5 s |
| Largest Contentful Paint | 1.9 s |
| Total Blocking Time | 360 ms |
| Cumulative Layout Shift | 0.024 |

### Mobil ölçüm (CPU 4× yavaşlatma, 1.6 Mbps / 150 ms RTT)

| Kategori | Masaüstü | Mobil |
|---|---|---|
| Performans | 74 | **56** |
| Erişilebilirlik | 100 | **100** |
| Best practices | 100 | 100 |
| SEO | 100 | 100 |

| Metrik | Mobil |
|---|---|
| FCP | 1.2 s |
| LCP | 8.4 s |
| TBT | 680 ms |
| CLS | 0.071 |

**Mobil performansın düşük olması beklenen ve dürüst bir sonuç:** LCP 8.4 s,
1.6 Mbps bağlantıda **1.14 MB Cesium çekirdeğinin** inmesinden geliyor.
3D motoru indirmeden harita çizilemez; bu projenin bilinen mimari sınırı
(OTURUM_DEVRAN "Kalan darboğaz" bölümü). Mobil için gerçek çözüm 3D'yi
bırakmak olurdu — o da projenin amacına aykırı.

Mobil ölçümde erişilebilirlik **94** çıkmıştı: harita altlığı seçicisinin
etiket metni mobilde CSS ile gizlendiği için `select-name` ihlali vardı
(`htmlFor`/`id` bağı yoktu). Düzeltildi → 100.

### ⚠️ Ölçüm ortamı uyarısı (önemli)

İlk ölçümde `--disable-gpu --use-angle=swiftshader` kullandım ve performans **56**,
TBT **9.590 ms** çıktı. Sebep sitenin hatası değil: Cesium WebGL tabanlı ve
yazılımsal render (SwiftShader) tüm GPU işlerini CPU'ya yığıyor.

**Aynı site, aynı ayarlar, tek fark WebGL:**

| | SwiftShader | GPU açık |
|---|---|---|
| Performans | 56 | **74** |
| TBT | 9.590 ms | **360 ms** |

TBT'nin **~%96'sı ölçüm artifaktıydı.** Tezde performans iddiası verilirken
hangi ortamda ölçüldüğü mutlaka belirtilmeli. Notlar: `apps/web/tests/lighthouse-notes.mjs`

**Ayrıca:** Lighthouse desktop preset `cpuSlowdownMultiplier=1` kullanıyor
(CPU kısıtlaması yok). Yani 74 "gerçek donanım" performansı.

**Mobil ölçüm sonradan yapıldı** (CPU 4× + 1.6 Mbps): performans **100** oldu.
Sebep: zayıf cihazda Cesium hiç indirilmiyor (aşağıdaki "Mobil performans"
bölümü). İlk mobil ölçüm 56'ydı — o, 3D'nin her cihazda zorla yüklenmesinden
kaynaklanıyordu.

### Düzeltilen erişilebilirlik hataları (91 → 100)

Lighthouse 5 öğede kontrast ihlali ve 2 öğede dokunma hedefi sorunu buldu.
**Benim kontrast testim 12/12 "geçti" diyordu — yanlış güvence veriyordu**,
çünkü alfa kompozisyonunu hesaba katmıyordu (arayüzde `opacity-*` ve
`bg-surface/85` var; ekranda görünen renk token'ın kendisi değil).

| Hata | Ölçülen | Düzeltme |
|---|---|---|
| API sürümü `opacity-60` | 2.78:1 | opacity kaldırıldı → 5.54:1 |
| Erişilemeyen katman satırı: **tüm satıra** `opacity-60` | 2.78:1 | opacity yalnız checkbox'a |
| `text-text-dim/80` (kendi eklediğim not) | 4.00:1 | alfa kaldırıldı → 5.54:1 |
| Zaman aralığı düğmeleri | < 24 px | `min-h-6 px-2 py-1.5` |

`tests/contrast.mjs` artık **alfa bindirmesi modelliyor** ve bir **regresyon
bölümü** içeriyor: eski hataların hâlâ eşik altında olduğunu doğruluyor
(2.78 / 2.78 / 4.00), böylece test yanlış güvence veremez.

---

## ♿ Ekran okuyucu / klavye erişilebilirliği (10 Ara 2026)

**Sorun:** uygulamanın ana içeriği 3D Cesium haritası — bir WebGL canvas'ı.
Ekran okuyucu ve klavye kullanıcısı için **hiçbir bilgi taşımıyor**.
Lighthouse bunu ölçmez (teknik olarak hata değil), ama gerçek bir boşluktu.

**Çözüm:** üst çubukta **HARİTA / TABLO** geçişi (`aria-pressed`).

`apps/web/src/components/TablePanel.tsx`:
- Deprem / yangın / kesinti / hava verilerini gerçek HTML tablolarıyla sunar
- Semantik: `<table>`, `<caption>`, `th scope="col"`, `th scope="row"`,
  `role="tablist"/"tab"/"tabpanel"`, `aria-selected`, `aria-live="polite"`
- Her satırda **"Haritada göster"** → haritaya geçip noktaya uçar
- Katman kapalıysa sekme devre dışı + neden yazıyor
- Uzun aralıklarda ilk 200 satır + "kalan N kayıt" bilgisi

**DOM ile doğrulandı:** 1 `table`, 1 `caption`, 5 `scope="col"`,
**41 `scope="row"`**, 4 `role="tab"`, `aria-selected` ×4, `aria-live` ×1.
Ekran görüntüsüyle de kontrol edildi (tablo, sekmeler, geçiş düğmesi).

Harita görünümü varsayılan kalır; tercih localStorage'da saklanır.

---

## ✅ TAMAMLANDI: Faz 5b — Gerçek arka plan bildirimi

**10 Ara 2026 — canlıda.** Tarayıcı kapalıyken de bildirim gelir.

### Mimari

```
Tarayıcı: izin → pushManager.subscribe → POST /api/push/subscribe
                                              ↓ (KV'de abonelik + kurallar)
Cloudflare Cron (*/10 dk) → USGS → kuralları değerlendir → Web Push gönder
                                              ↓
Service worker 'push' olayı → bildirim göster
```

### KV kota hesabı (ölçüldü — bu yüzden 10 dk seçildi)

| Cron aralığı | Çalışma/gün | KV yazma | Kota |
|---|---|---|---|
| 1 dk | 1.440 | ~1.440 | ❌ **%144 (aşım)** |
| 5 dk | 288 | ~288 | ⚠️ %29 |
| **10 dk** | **144** | **~144** | ✅ **%14** |

Push göndermek KV'ye **yazmaz** (push servisine HTTP gider). Yazma yalnızca
"son kontrol zamanı" için. Deprem için 10 dk gecikme kabul edilebilir
(USGS'in kendi gecikmesi de dakikalar mertebesinde).

### Sıfır bağımlılık

`web-push` paketi yerine `crypto.subtle` ile elle yazıldı:
- RFC 8291 (Web Push şifreleme) + RFC 8188 (aes128gcm) + RFC 8292 (VAPID)
- ~120 satır, 0 KB bağımlılık, Worker ortamına uygun
- **Doğrulama:** testte şifrelenen mesaj **bağımsız** bir çözücüyle açılıyor

### Testler: 35 → **51** (Worker)

| Dosya | Test | Kapsam |
|---|---|---|
| `push-crypto.test.mjs` | 6 | Şifreleme turu (bağımsız çözücü), RFC 8188 başlığı, VAPID ES256 JWT |
| `push-cron.test.mjs` | 10 | Abone yokken çekmez, eşleşme → gönderim, 410 → temizlik, hata → durum ilerlemez, çoklu kural → tek push |

### Güvenlik

- `endpoint` yalnızca `https://` ve < 2000 karakter
- `p256dh`/`auth` uzunluk doğrulaması, bölge adı `REGIONS`'ta olmalı, en fazla 10 kural
- 404/410 dönen abonelik otomatik silinir

### VAPID anahtarları

`workers/api/scripts/gen-vapid.mjs` ile bir kez üretildi → `wrangler secret bulk`
ile yüklendi. **Anahtarlar değiştirilirse tüm abonelikler geçersiz olur**
(tarayıcılar eski public key ile abone olduğu için).

> Ders: `wrangler secret put` PowerShell pipe'ı ile boş değer yükledi;
> `secret bulk` + JSON dosyası güvenilir çalıştı.

---

## ✅ TAMAMLANDI: Cesium varlık budaması (ikinci tur)

**10 Ara 2026.** Toplam: **6.72 MB → 3.19 MB (−%53)**.

| Tur | Kaldırılan | Boyut |
|---|---|---|
| 1 | `approximateTerrainHeights.json`, `IAU2006_XYS`, `ThirdParty` | 6.72 → 3.65 MB |
| 2 | `Widgets/Images` (427 KB) + 18 kapalı widget klasörü (~33 KB) | 3.65 → **3.19 MB** |

**Neden güvenli:**
- `Widgets/Images` = BaseLayerPicker'ın sağlayıcı logo görselleri. BaseLayerPicker
  **kapalı** (`baseLayerPicker: false`). Üstelik `widgets.css` yalnızca gömülü
  `data:` URI kullanıyor — bu klasöre **hiç referans yok** (doğrulandı).
- 18 widget klasörü: hepsi `Viewer`'da kapatılmış (Geocoder, InfoBox, Timeline…).
- **`Widgets/*.css` KORUNDU** — `widgets.css` GlobeView CSS'ine giriyor, harita
  görünümü ona bağlı.

**Doğrulama (gerçek tarayıcı, CDP ağ izleme):**
- `viewer: true`, canvas **918×656**, **10 karo çizildi**
- **0 başarısız istek**, **0 konsol hatası**
- Canlıda: silinen dosyalar 404, kalanlar (widgets.css, Textures, Workers) 200

> **Dürüst not:** Bu budama tarayıcıya inen baytı **değiştirmez** (bu dosyalar
> zaten hiç yüklenmiyordu). Kazanç deploy/barındırma tarafında: daha az dosya,
> daha hızlı yayın, daha temiz artefakt.

---

## ✅ TAMAMLANDI: Mobil performans — "veri önce" mimarisi

**10 Ara 2026 — canlıda.** Zayıf cihazda 3D yerine veri tablosu açılır.

### Teşhis (ölçüldü)

Mobil Lighthouse: ana iş parçacığı **20,1 s** meşgul, LCP 8,4 s. Sebep **ağ değil**
(JS indirme 417 ms): Cesium'un 4,2 MB JS'ini ayrıştırıp çalıştırmak. Üstelik
**tablo görünümünde bile Cesium bağlı tutuluyordu.**

### Çözüm

`lib/device.ts` (saf fonksiyon, 9 test) → zayıf cihaz tespiti:
- ekran < 900 px · çekirdek < 4 · `saveData` · `prefers-reduced-data` · 2g/3g

Zayıf cihazda **tablo ile başlanır ve Cesium HİÇ indirilmez** (doğrulandı:
mobil emülasyonda **0 Cesium isteği**). 3D tek dokunuş uzakta (HARİTA düğmesi).

`viewUserSet` bayrağı: kullanıcı görünümü **açıkça** seçmediyse her açılışta
cihaza uygun varsayılan uygulanır (telefonda tablo, masaüstünde harita).

### Yol boyunca bulunan 3 GERÇEK hata

| # | Hata | Ölçüm | Çözüm |
|---|---|---|---|
| A | `requestRenderMode: true` iken `camera.flyTo` tween'i ilerlemiyor | rr=true → kamera yerinde; rr=false → hedefe gidiyor | uçuş boyunca kapat, bitince geri aç |
| B | Sahne ilk karesini çizmeden `flyTo` → uçuş dakikalarca sürüyor | 1,2 sn'lik uçuş 30 sn+ | ilk render'ı bekle; varmadıysa `setView` ile garantile |
| **C** | **Paneller gizliyken `-translate-x-full` yalnızca görsel kaydırıyor; flex düzeninde yer kaplamaya devam ediyor** | 504 px ekranda canvas **40 px** → sahne **hiç render etmiyor** | gizliyken `-ml-52`/`-mr-64` + dar ekranda paneller kapalı |

**C asıl kök nedendi.** "Haritada göster çalışmıyor" şikâyetinin gerçek sebebi
buydu: harita hiç çizilmiyordu, dolayısıyla kamera hareketi de görünmüyordu.

### Doğrulama

Gerçek zamanlı CDP testi, **GPU'lu Chrome** (SwiftShader yok — CPU ısınmasını
önlemek için), mobil emülasyon 390×844:
- Başlangıç: tablo, **0 Cesium isteği**
- "Haritada göster" → kamera `lat 39 → 19.16`, `lon -67.18` (Porto Riko)
- 24/24 web testi, kontrast 13/13

### Kalan

Mobil performans skoru bu değişiklikle **ölçüldü — 100**:

| Kategori | Önce | Sonra |
|---|---|---|
| **Performans** | 56 | **100** |
| LCP | 8.4 s | **1.2 s** |
| TBT | 680 ms | **10 ms** |
| Speed Index | 3.6 s | 1.8 s |
| Erişilebilirlik | 100 | 100 |
| Best practices | 100 | 100 |
| SEO | 100 | 100 |

**Neden bu kadar büyük fark:** Cesium hiç indirilmiyor. LCP artık ilk
boyamayla aynı (1.2 s), çünkü en büyük içerik 3D canvas değil, tablo.

---

## 🎯 Kalan / yapılmayacak işler

| # | İş | Durum |
|---|---|---|
| — | Faz 5b: arka plan bildirimi | ✅ yapıldı (Web Push + 10 dk cron) |
| — | Faz 4b: doğal dil sorgu | ❌ **bilinçli kapsam dışı** (`/api/query` → 410 + gerekçe) |
| — | Cesium `Widgets` budaması | ✅ yapıldı (3.65 → 3.19 MB) |
| — | Lighthouse turu | ✅ yapıldı (masaüstü 74, mobil 100) |

**Kalan tek iş:** gerçek cihazda push bildiriminin teslimini doğrulamak.
Bu, kod tarafında değil — tarayıcı izni ve gerçek push servisi gerektirir;
bu geliştirme ortamında yapılamaz.

---

## 🐛 Bilinen Sorunlar / Notlar

| # | Not |
|---|---|
| 1 | **İlk yükleme 33 sn** — Cesium 1.1 MB gzip. Daha hızlısı ancak 3D'den vazgeçmekle olur |
| 2 | **TLE ilk isteği 60-70 sn** — CelesTrak timeout + yedek zinciri. Sonrakiler 0.4 sn (cache) |
| 3 | **Yangınlar bazen yavaş** — EONET 45 sn+'a çıkabiliyor; ilk istek timeout olabilir, ikinci çalışır |
| 4 | KV ücretsiz planı günde 1.000 yazma — TTL'ler uzun tutuldu, normal trafikte sorun yok |
| 5 | ~~`apps/web/README.md` Vite şablonu~~ — **silindi (Faz 6)** |
| 6 | ~~Lisans yok~~ — **MIT eklendi (Faz 6)** |
| 7 | ~~Recharts ~150 KB~~ — **düzeltme: bundle'a hiç girmiyordu.** Kaldırıldı ama performans gerekçesiyle değil |
| 8 | **Kesinti işaretçileri ülke merkezinde** — Radar koordinat vermiyor, sadece ülke kodu. İşaretçinin yeri olayın tam konumu DEĞİL |
| 9 | Radar verisi seyrek — 30 günde ~10 olay. Katman açıkken boş görünürse bu normaldir |
| 10 | **Lighthouse yapıldı** — a11y/BP/SEO **100**, performans 74 (GPU'lu). ⚠️ SwiftShader ile ölçüm TBT'yi 26× şişirir (9.590 ms vs 360 ms), kullanmayın |
| 11 | **Tiangong aralıklı çalışıyor** — CelesTrak 522 döndüğünde yok, döndüğünde var ve 1 saat cache'te kalıyor. Bu yüzden "bazen var bazen yok" görünür. ISS'in yedeği var, Tiangong'un yok |

---

## 🛠️ Çalıştırma

```powershell
# Terminal 1 — API (port 8787)
cd C:\Users\Emirhan\Desktop\interactive-globe\workers\api
npm run dev

# Terminal 2 — Arayüz (port 5173)
cd C:\Users\Emirhan\Desktop\interactive-globe\apps\web
npm run dev
```

> **Yerel API için `.dev.vars` gerekir** (`workers/api/.dev.vars`, gitignore'da).
> İçinde `CLOUDFLARE_RADAR_TOKEN=...` olmalı; yoksa kesinti katmanı 503 döner,
> diğer katmanlar çalışmaya devam eder.
> AI brifingi anahtar istemez — `wrangler.toml`'daki `[ai]` binding yeterli.

**Test:**
```powershell
cd C:\Users\Emirhan\Desktop\interactive-globe\apps\web
npm test        # watchlist (15) + cihaz tespiti (9) = 24 test, node --test
```

**Build (yerel test için):**
```powershell
cd C:\Users\Emirhan\Desktop\interactive-globe\apps\web
$env:VITE_BASE_PATH = "/interactive-globe/"
$env:VITE_API_BASE = "https://globe-api.globe-api.workers.dev"
npm run build
```
> ⚠️ `cmd /c "set VAR=x && ..."` KULLANMA — cmd boşluğu değere katar, `CESIUM_BASE_URL` bozulur.

**Yayın:**
- Arayüz: `git push` → GitHub Actions otomatik (~30-40 sn)
- API: `cd workers/api; npx wrangler deploy` (elle, ~10 sn)

---

## 📋 Kalan İşler (öncelik sırası)

### ✅ Bitenler

| İş | Sonuç |
|---|---|
| İnternet kesintileri (Cloudflare Radar) | ✅ 30 gün, 10 olay, detay kartı |
| Faz 4a: AI brifing (Workers AI) | ✅ a11y/BP/SEO 100 |
| Faz 5: Watchlist + PWA | ✅ 15 birim testi |
| Faz 6 cila | ✅ MIT, erişilebilirlik, action v7/v5 |
| Lighthouse turu | ✅ masaüstü + mobil |
| Mobil Lighthouse ölçümü | ✅ a11y 100, perf 56 |
| Ekran okuyucu görünümü | ✅ tablo görünümü |
| Faz 4b: Doğal dil sorgu | ✅ kapsam dışı (410 + gerekçe) |
| KV kota koruması | ✅ ~20.400 → ~1.400 anahtar |
| Worker testleri | ✅ 35 test |
| Cesium varlık budaması | ✅ 6.72 → **3.19 MB** (−%53) |
| Faz 5b: Arka plan bildirimi | ✅ Web Push + 10 dk cron, 51 Worker testi |
| Mobil performans ("veri önce") | ✅ zayıf cihazda Cesium hiç inmiyor |

### ✅ Bitenler (devam)

| İş | Sonuç |
|---|---|
| Mobil Lighthouse turu | ✅ **performans 100** (56'dan), LCP 8.4 → 1.2 s |
| Cesium `Widgets` budaması | ✅ 3.65 → 3.19 MB |

### ❌ Sırada

| # | İş | Süre | Not |
|---|---|---|---|
| **1** | Gerçek cihazda push testi | 30 dk | Tarayıcı izni + push servisi gerekir; bu ortamda yapılamaz |

---

## ⚠️ Oturum Geçmişi Notu

Bu proje **tek bir uzun oturumda** geliştirildi ve token limiti doldu. Yeni oturumda:
- `PROJE_DOKUMANI.md` → tam teknik kayıt (18 bölüm)
- `OTURUM_DEVRAN.md` → bu dosya, hızlı bağlam
- `PLAN.md` → faz planı (eski, kısmen güncel)

**Yeni oturumda ilk mesajda şunu yazabilirsin:**
> "interactive-globe projesine devam. `OTURUM_DEVRAN.md` oku, sonra internet kesintileri katmanına başlayalım. Cloudflare Radar token'ım hazır."
