# OTURUM DEVRANI — 6 Aralık 2026

> Bu dosya, yeni bir OpenCode oturumuna geçerken bağlamı kaybetmemek için yazıldı.
> **Yeni oturumda ilk okunacak dosya budur.** Ayrıntılı kayıt: `PROJE_DOKUMANI.md`

---

## ⚡ 30 Saniyelik Özet

**Proje:** Interactive Globe — 3D dünya üzerinde canlı veri katmanları (deprem, uydu, yangın, hava, kesinti, piyasa, haber).
**Durum:** Canlıda, çalışıyor. Maliyet 0 TL.
**Son commit:** internet kesintileri katmanı (Cloudflare Radar)
**Sıradaki iş:** Faz 4 — AI brifing + doğal dil sorgu (Groq) — **API anahtarı gerekir**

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

---

## ✅ Çalışan Özellikler (hepsi canlıda doğrulandı)

| Özellik | Durum | Not |
|---|---|---|
| 3D dünya (Cesium) | ✅ | 3 altlık: Sokak (varsayılan) / Uydu / Koyu |
| Deprem katmanı | ✅ | USGS, 1970→bugün zaman yolculuğu |
| Deprem detay kartı | ✅ | Tıkla → magnitüd/derinlik/koordinat/USGS linki + kamera uçuşu |
| Deprem özeti (sol panel) | ✅ | Dağılım, en büyük, en son, ortalama derinlik |
| ISS uydusu | ✅ | `wheretheiss.at` yedeğinden SGP4 |
| **Yangınlar** | ✅ | NASA EONET, 27 olay, turuncu/gri ayrımı, **detay kartı var** |
| **Hava durumu** | ✅ | Open-Meteo, 22 şehir, sıcaklığa göre renk |
| **İnternet kesintileri** | ✅ | Cloudflare Radar, son 30 gün, kırmızı/gri, **detay kartı var** |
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

## 🎯 SIRADAKİ İŞ: Faz 4 — AI Brifing + Doğal Dil Sorgu (Groq)

### Gereken
**Groq API anahtarı** (ücretsiz): https://console.groq.com/keys

### Yapılacaklar
```
workers/api/src/providers/groq.ts    → yeni
workers/api/src/index.ts             → /api/briefing (GET) + /api/query (POST)
apps/web/src/components/panels/BriefingPanel.tsx → yeni
```
Groq anahtarı da **secret** olarak saklanır: `npx wrangler secret put GROQ_API_KEY`

### Alternatif (anahtar istemezsen)
- Faz 5: Watchlist + PWA bildirimi
- Faz 6: Lighthouse / erişilebilirlik / README temizliği

---

## 🐛 Bilinen Sorunlar / Notlar

| # | Not |
|---|---|
| 1 | **İlk yükleme 33 sn** — Cesium 1.1 MB gzip. Daha hızlısı ancak 3D'den vazgeçmekle olur |
| 2 | **TLE ilk isteği 60-70 sn** — CelesTrak timeout + yedek zinciri. Sonrakiler 0.4 sn (cache) |
| 3 | **Yangınlar bazen yavaş** — EONET 45 sn+'a çıkabiliyor; ilk istek timeout olabilir, ikinci çalışır |
| 4 | KV ücretsiz planı günde 1.000 yazma — TTL'ler uzun tutuldu, normal trafikte sorun yok |
| 5 | `apps/web/README.md` hâlâ Vite şablonu — silinecek |
| 6 | Lisans belirtilmemiş — MIT önerilir |
| 7 | Recharts kurulu ama kullanılmıyor (~150 KB) — Faz 4'te kullanılacak |
| 8 | **Kesinti işaretçileri ülke merkezinde** — Radar koordinat vermiyor, sadece ülke kodu. İşaretçinin yeri olayın tam konumu DEĞİL |
| 9 | Radar verisi seyrek — 30 günde ~10 olay. Katman açıkken boş görünürse bu normaldir |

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

**Build (yerel test için):**
```powershell
cd C:\Users\Emirhan\Desktop\interactive-globe\apps\web
$env:VITE_BASE_PATH = "/interactive-globe/"
$env:VITE_API_BASE = "https://globe-api.globe-api.workers.dev"
npm run build
```
> ⚠️ `cmd /c "set VAR=x && ..."` KULLANMA — cmd boşluğu değere katar, `CESIUM_BASE_URL` bozulur.

**Yayın:**
- Arayüz: `git push` → GitHub Actions otomatik (2-3 dk)
- API: `cd workers/api; npx wrangler deploy` (elle, ~15 sn)

---

## 📋 Kalan İşler (öncelik sırası)

| # | İş | Süre | Anahtar |
|---|---|---|---|
| ~~1~~ | ~~İnternet kesintileri (Cloudflare Radar)~~ | ~~1 saat~~ | ✅ **bitti** |
| **1** | Faz 4: AI brifing + doğal dil sorgu (Groq) | 2 saat | ✅ gerekir |
| **2** | Faz 5: Watchlist + PWA bildirimi | 1 saat | ❌ |
| **3** | Faz 6 cila: Lighthouse, erişilebilirlik, README temizliği | 1-2 saat | ❌ |
| **4** | Cesium `Widgets` klasörü budaması | 30 dk | ❌ (küçük kazanç) |

---

## ⚠️ Oturum Geçmişi Notu

Bu proje **tek bir uzun oturumda** geliştirildi ve token limiti doldu. Yeni oturumda:
- `PROJE_DOKUMANI.md` → tam teknik kayıt (18 bölüm)
- `OTURUM_DEVRAN.md` → bu dosya, hızlı bağlam
- `PLAN.md` → faz planı (eski, kısmen güncel)

**Yeni oturumda ilk mesajda şunu yazabilirsin:**
> "interactive-globe projesine devam. `OTURUM_DEVRAN.md` oku, sonra internet kesintileri katmanına başlayalım. Cloudflare Radar token'ım hazır."
