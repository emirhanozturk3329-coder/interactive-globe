# Interactive Globe — Proje Dokümanı

> Bu dosya projenin **tek kaynaklı tam kaydıdır**: ne yaptık, neden yaptık, nerede duruyoruz, ne kaldı.
> Son güncelleme: **11 Aralık 2026**
>
> **Yeni oturumda önce oku:** [`OTURUM_DEVRAN.md`](./OTURUM_DEVRAN.md) — hızlı bağlam ve sıradaki iş.

---

## 1. Künye (Kimlik Kartı)

| Alan | Değer |
|---|---|
| **Proje adı** | Interactive Globe |
| **Tür** | 3D interaktif veri görselleştirme platformu (web) |
| **Başlangıç** | 29 Kasım 2026 |
| **Durum** | Yayında (canlı) — tüm planlı fazlar (0–6) tamam |
| **Kod satırı** | 6.935 satır TypeScript/TSX |
| **İzlenen dosya** | 109 (git) |
| **Commit sayısı** | 66 (11 Aralık 2026; doküman commit'leriyle artar) |
| **Aylık maliyet** | **0 TL** (tamamı ücretsiz planlar) |
| **Diller** | Türkçe + İngilizce (arayüzde canlı geçiş) |

### Canlı adresler

| Bileşen | Adres |
|---|---|
| **Site** | https://emirhanozturk3329-coder.github.io/interactive-globe/ |
| **API** | https://globe-api.globe-api.workers.dev |
| **Kaynak kod** | https://github.com/emirhanozturk3329-coder/interactive-globe |
| **Repo ayarları** | https://github.com/emirhanozturk3329-coder/interactive-globe/settings/pages |

### Altyapı kimlikleri

| Alan | Değer |
|---|---|
| GitHub kullanıcı adı | `emirhanozturk3329-coder` |
| Cloudflare hesap ID | `12e3202d2ed7577853a8c5a2c669e9f9` |
| Cloudflare e-posta | `emirhanozturk3329@gmail.com` |
| Workers alt alan adı | `globe-api` |
| KV namespace id | `1aac1d70d4b043fea695d1005d3d316e` |
| GitHub Actions değişkeni | `VITE_API_BASE` = Worker adresi |

---

## 2. Proje Nedir, Neden Yapıldı

**Tek cümle:** Dünyayı **3D küre** üzerinde canlı veri katmanlarıyla gösteren, zaman içinde gezilebilen bir veri platformu.

### Referans projeden farkı

Bu proje, ilham aldığı "Interactive Map" tarzı sitelerin bir kopyası değil; **veriden sonuç çıkarma** iddiası taşıyan bir sürüm:

| Referans (veri görüntüleyici) | Bu proje (içgörü motoru) |
|---|---|
| "Deprem oldu, burada kırmızı nokta" | "Son 24 saatte 73 deprem, en büyüğü M5.7, ortalama derinlik 27 km" |
| Statik paneller | Zaman ekseninde gezilebilen (1970 → bugün) katmanlar |
| Genel haber/finans listesi | Yakında: bölgeye bağlı AI brifing + doğal dil sorgu |
| Kullanıcı sadece izler | Yakında: bölge/eşik tanımlayıp bildirim alma |

### Hedef kitle

Portfolyo / bitirme-jüri sunumu, veri görselleştirme meraklıları.

### Temel kısıt

**Tamamen ücretsiz.** Hiçbir servis kredi kartı veya ödeme gerektirmez: GitHub Pages + Cloudflare Workers/KV + anahtarsız veri kaynakları.

### Kapsam dışı (bilinçli olarak yapılmıyor)

- Kullanıcı hesabı / kimlik doğrulama / veritabanı
- Kullanıcı dosyası yükleme
- Rehberli tur (story mode)
- Olay korelasyon motoru (deprem ↔ haber ↔ piyasa)

> Bu maddeler sonradan eklenebilir; mimari engellemiyor.

---

## 3. Mimari

```
┌──────────────────────────────────────────────────────────────────┐
│  KULLANICI TARAYICISI                                           │
│  ├── Arayüz (statik dosyalar)      → GitHub Pages               │
│  └── /api/* istekleri              → Cloudflare Worker           │
└───────────────────────────────┬──────────────────────────────────┘
                                │
                    ┌───────────▼───────────┐
                    │  Cloudflare Worker     │
                    │  globe-api             │
                    │  ├── proxy + normalize │
                    │  ├── KV önbellek       │
                    │  └── hata yönetimi     │
                    └───────────┬───────────┘
                                │
        ┌───────────────────────┼───────────────────────┐
        ▼                       ▼                       ▼
   USGS (deprem)          CelesTrak / wheretheiss   Frankfurter (döviz)
   BBC RSS (haber)        CoinPaprika (kripto)      Esri / OSM (harita)
```

### Kritik tasarım ilkeleri

1. **API anahtarı yok** — hiçbir servis anahtar gerektirmiyor. Sızıntı riski sıfır.
2. **Sunucu yok** — sadece statik dosya + sunucusuz fonksiyon. Bakım maliyeti yok.
3. **Önbellek zorunlu** — her dış çağrı KV'den geçer; hedef cache-hit oranı %85+.
4. **Tek zarflı yanıt** — tüm API yanıtları `{ data, meta }` biçiminde.
5. **Arayüz anahtarları hiç görmez** — gerçek API çağrıları Worker'da.

---

## 4. Teknoloji Yığını

### Arayüz (`apps/web`)

| Paket | Sürüm | Ne işe yarıyor |
|---|---|---|
| React | 19.3 | Arayüz kütüphanesi |
| TypeScript | 7.0 | Tip güvenliği |
| Vite | 8.4 | Geliştirme sunucusu + build |
| **CesiumJS** | 1.147 | 3D dünya motoru (WGS84, terrain, entity API) |
| Tailwind CSS | 4.3 | Stil (tema tek yerde: `@theme` bloğu) |
| Zustand | 5.1 | Global durum (harita altlığı, katmanlar, zaman penceresi, seçim) |
| TanStack Query | 5.108 | Sunucu durumu (cache, refetch, loading) |
| i18next + react-i18next | 27.2 / 18.0 | TR/EN çoklu dil |
| **satellite.js** | **6.0.2** | TLE → konum hesabı (SGP4) |
| oxlint | 1.94 | Lint |

> **Neden satellite.js 6.0.2?** 7.x sürümü WASM + top-level await kullanıyor; Vite 8 ile derlenmiyor. 6.0.2 saf JS.

### Sunucu (`workers/api`)

| Paket | Sürüm | Ne işe yarıyor |
|---|---|---|
| wrangler | 4.169 | Cloudflare CLI (dev + deploy) |
| @cloudflare/workers-types | 5.x | Worker tip tanımları |
| TypeScript | 5.7 | Tip güvenliği |

### Platformlar

| Ne | Nerede | Ücretsiz limit |
|---|---|---|
| Arayüz barındırma | GitHub Pages | 100 GB trafik/ay |
| API | Cloudflare Workers | 100.000 istek/gün |
| Önbellek | Cloudflare KV | 100.000 okuma/gün, 1.000 yazma/gün |

---

## 5. Klasör Yapısı

```
interactive-globe/
├── apps/web/                       # Arayüz (React + Vite)
│   ├── src/
│   │   ├── App.tsx / main.tsx
│   │   ├── components/
│   │   │   ├── GlobeView.tsx        # 3D sahne, altlıklar, tıklama, uçuş, atıf (EN BÜYÜK DOSYA)
│   │   │   ├── TopBar.tsx           # Dil, altlık, HARİTA/TABLO, PANEL düğmeleri
│   │   │   ├── TimelineBar.tsx      # Zaman çubuğu (1970 → bugün)
│   │   │   ├── TablePanel.tsx       # Erişilebilir tablo görünümü
│   │   │   ├── QuakeDetailCard.tsx  # Deprem detay kartı
│   │   │   ├── FireDetailCard.tsx   # Yangın detay kartı
│   │   │   ├── OutageDetailCard.tsx # Kesinti detay kartı
│   │   │   ├── WatchlistAlerts.tsx  # Kural eşleşme toast'ları
│   │   │   └── panels/
│   │   │       ├── LeftPanel.tsx          # Katman anahtarları + deprem özeti kabuğu
│   │   │       ├── EarthquakeSummary.tsx  # Sayı, dağılım, en büyük/en yeni
│   │   │       ├── RightPanel.tsx         # Sağ panel kabuğu (akordeon)
│   │   │       ├── BriefingPanel.tsx      # AI brifing
│   │   │       ├── WatchlistPanel.tsx     # Kural oluşturma
│   │   │       ├── PushSettings.tsx       # Arka plan bildirimi aboneliği
│   │   │       ├── FinancePanel.tsx       # Döviz + kripto
│   │   │       └── NewsPanel.tsx          # BBC haberleri
│   │   ├── hooks/                   # useEarthquakes, useTle, useFires, useWeather,
│   │   │                            #   useOutages, useFlights, useBriefing,
│   │   │                            #   useFinance, useNews, usePushSubscription
│   │   ├── layers/                  # earthquakes, satellites, fires, weather, outages, flights
│   │   ├── lib/
│   │   │   ├── camera.ts            # flyTo köprüsü (Cesium import ETMEZ)
│   │   │   ├── markers.ts           # canvas dairesel işaretçi üreteci
│   │   │   ├── device.ts            # zayıf cihaz tespiti (saf)
│   │   │   ├── watchlist.ts         # kural mantığı (saf, test edilebilir)
│   │   │   ├── push-client.ts       # Web Push abonelik
│   │   │   ├── pwa.ts               # service worker kaydı (yalnız production)
│   │   │   └── time.ts              # göreli zaman biçimleme
│   │   ├── i18n/                    # index.ts + locales/{tr,en}.json
│   │   ├── services/api.ts          # API istemcisi + tipler
│   │   ├── stores/
│   │   │   ├── appStore.ts          # altlık, görünüm, katmanlar, timeWindow, seçim + BASEMAP_ATTRIBUTION
│   │   │   └── watchlistStore.ts    # kurallar + seen (zustand persist)
│   │   └── index.css                # Tema (@theme bloğu)
│   ├── tests/                       # watchlist, device, contrast, lighthouse-notes
│   ├── scripts/copy-cesium.mjs      # Cesium statiklerini public/ altına kopyalar + budar
│   └── vite.config.ts
├── workers/api/
│   ├── src/
│   │   ├── index.ts                 # 13 rota + scheduled() cron + OUT_OF_SCOPE (410)
│   │   ├── cache.ts                 # KV önbellek (ctx.waitUntil, bozuk kayıt kurtarma)
│   │   ├── http.ts                  # JSON zarfları + CORS
│   │   ├── lib/
│   │   │   ├── cache-window.ts      # KV kota koruması (aylık pencere)
│   │   │   ├── push.ts              # RFC 8291/8188/8292 — sıfır bağımlılık
│   │   │   ├── push-store.ts        # abonelikler (tek KV anahtarı)
│   │   │   ├── push-cron.ts         # cron mantığı (fetcher dışarıdan enjekte)
│   │   │   ├── watch-rules.ts       # bölge/eşik eşleştirme
│   │   │   └── outage-country.ts    # Radar ülke kodu (ASN yedeği)
│   │   └── providers/               # usgs, celestrak, finance, news, fires, weather, radar, briefing, flights
│   ├── tests/                       # cache-window, briefing, radar, push-crypto, push-cron
│   └── wrangler.toml                # KV + [ai] binding, cron, ortam
├── .github/workflows/deploy.yml     # GitHub Actions → Pages
├── PROJE_DOKUMANI.md                # ← bu dosya
├── OTURUM_DEVRAN.md                 # Yeni oturum için devir notu
├── PLAN.md                          # Tarihsel plan kaydı
├── DEPLOY.md                        # Yayın rehberi
├── LICENSE                          # MIT
└── README.md                        # Kısa tanıtım + kurulum
```

---

## 6. Veri Kaynakları

Hepsi **anahtarsız** (keyless).

| Veri | Kaynak | Anahtar | Önbellek (TTL) | Not |
|---|---|---|---|---|
| Depremler | USGS FDSN | ❌ | 5 dk (canlı) / 1 sa (son 7 gün) / 7 gün (arşiv) | 1900'den bugüne arşiv |
| Uydu TLE | CelesTrak `stations.txt` | ❌ | 1 sa | **Cloudflare IP'lerinden timeout** |
| ISS yedeği | wheretheiss.at | ❌ | (aynı) | Cloudflare'den erişilebilir |
| Döviz | Frankfurter (ECB) | ❌ | 15 dk | USD/EUR/GBP/JPY → TRY |
| Kripto | CoinPaprika | ❌ | 15 dk | BTC, ETH (USD) |
| Haberler | BBC RSS | ❌ | 30 dk | world / technology / science |
| Uydu görüntüsü | Esri World Imagery | ❌ | tarayıcı | "Uydu" teması |
| Koyu harita | Esri World Dark Gray + Reference | ❌ | tarayıcı | "Koyu" teması (etiketli) |
| Sokak haritası | OpenStreetMap | ❌ | tarayıcı | **Varsayılan tema** |

### Elenen kaynaklar ve nedenleri

| Kaynak | Neden elendi |
|---|---|
| MapTiler | Anahtarsız 403 döndürüyor; ücretsiz kota için hesap zorunlu |
| CARTO (koyu tema) | Artık "API KEY REQUIRED" placeholder karo döndürüyor |
| Stadia Maps | 401 (anahtar istiyor) |
| CoinGecko / Kraken / Coinbase | TLS hatası (bu ağdan erişilemiyor) → CoinPaprika |
| GNews | Günlük 100 istek sınırı → BBC RSS (sınırsız) |

---

## 7. API Sözleşmesi

Tüm yanıtlar tek zarfta:

```json
{
  "data": "...",
  "meta": { "servedAt": "2026-12-04T...", "source": "...", "cached": true, "cachedAt": "..." }
}
```

Hata yanıtı:

```json
{ "error": { "message": "...", "path": "/api/x", "kind": "upstream" | "internal" } }
```

### Uç noktalar

| Uç nokta | Parametreler | Önbellek | Durum |
|---|---|---|---|
| `GET /api/health` | — | — | ✅ çalışıyor |
| `GET /api/earthquakes` | `from`, `to`, `minmag`, `limit` | 5 dk / 1 sa / 7 gün | ✅ çalışıyor |
| `GET /api/orbit/tle` | — | 1 sa | ⚠️ ilk istek 60-70 sn |
| `GET /api/finance` | — | 15 dk | ✅ çalışıyor |
| `GET /api/news` | `topic=world\|technology\|science` | 30 dk | ✅ çalışıyor |
| `GET /api/layers/fires` | `days=1..365`, `status=open\|all` | 30 dk | ✅ çalışıyor (NASA EONET) |
| `GET /api/layers/weather` | — | 10 dk | ✅ çalışıyor (Open-Meteo, 22 şehir) |
| `GET /api/layers/flights` | `bbox`, `limit` | — | ❌ `503` — kaynak erişilemiyor (§11.1) |
| `GET /api/layers/outages` | — | 1 sa (+ ülke konumu 7 gün) | ✅ çalışıyor (Cloudflare Radar) |
| `GET /api/briefing` | `lang=tr\|en` | 30 dk | ✅ çalışıyor (Workers AI) |
| `GET /api/push/key` | — | — | ✅ VAPID açık anahtarı |
| `POST /api/push/subscribe` | gövde: abonelik + kurallar | — | ✅ |
| `POST /api/push/unsubscribe` | gövde: `endpoint` | — | ✅ |
| `POST /api/query` | — | — | ❌ `410` — kapsam dışı (serbest soruda uydurma riski) |

### Deprem eşiği kuralı (önemli)

USGS tek istekte **en fazla 20.000 olay** döndürür. Sabit düşük eşik kullanılırsa geniş pencerede veri kesilir ve noktalar rastgele kaybolur. Bu yüzden eşik pencereyle ölçeklenir:

| Pencere | minmag | limit |
|---|---|---|
| ≤ 2 gün | 2.5 | 2.000 |
| ≤ 31 gün | 3.0 | 5.000 |
| ≤ 366 gün | 4.0 | 12.000 |
| daha geniş | 5.0 | 20.000 |

Kullanıcıya panelde "M3.0+ ve üzeri gösteriliyor" notu çıkar — **gizli veri kesme yok.**

---

## 8. Çalışan Özellikler (Detaylı)

### 8.1 3D Dünya
- Cesium küre, sürükle-döndür, tekerlek-yakınlaş
- **Dört** harita altlığı: **Sokak (OSM, varsayılan)** / Uydu (Esri World Imagery) / **Sentinel-2 cloudless 2024** / Koyu (Esri Dark Gray + etiket)
- Atıf metni `BASEMAP_ATTRIBUTION` sabitinden yazılır (Cesium kendi kredi DOM'unu temizliyor)
- Gece/gündüz aydınlatması **kapalı** (gece tarafı tamamen karanlık oluyordu)
- Sadece değişince çizim (`requestRenderMode`) → fan/CPU dostu
- İmleç koordinatı sol altta canlı gösterilir

### 8.2 Deprem Katmanı
- USGS'ten canlı veri, magnitüde göre renk + boyut:
  - M6.0+ kırmızı (18px) · M5.0+ turuncu (14px) · M4.0+ sarı (11px) · <4.0 teal (8px)
- Noktalar **yüzeye sabit** (`CLAMP_TO_GROUND` + derinlik testi) — yakınlaşınca kaymaz
- Kürenin **arkasındaki** noktalar görünmez (doğru derinlik testi)
- **Noktaya tıkla** → detay kartı + kamera oraya uçar
- Boş alana tıkla → seçim temizlenir
- Fare nokta üzerindeyken imleç "el" olur

### 8.3 Deprem Detay Kartı
Sağ üstte yüzer kart:
- Renkli magnitüd rozeti
- Yer adı, tam zaman + göreli zaman ("2 saat önce")
- Derinlik + sınıf (sığ <70 / orta <300 / derin)
- Koordinat, USGS kayıt no
- Eylemler: **Daha yakın** (400 km'ye uçar) · **USGS ↗** (olay sayfası)
- Seçili nokta büyür + beyaz halka alır
- Zaman değişince seçim otomatik temizlenir

### 8.4 Uydu Takibi
- ISS: `wheretheiss.at` yedeğinden TLE → `satellite.js` (SGP4) ile konum
- Puan + etiket + 90 dakikalık yörünge izi (glow çizgi)
- Konum her çizimde yeniden hesaplanır (canlı hareket)
- **Tiangong: yok** (bkz. Bilinen Sorunlar #2)
- Geçmiş modda uydular gizlenir + gerekçe yazılır (TLE epoch'u bugüne ait)

### 8.5 Zaman Yolculuğu
- Alt şeritte scrubber: **1970 → bugün**, günlük adım
- Pencere genişliği: **24sa / 7g / 30g / 1y**
- `CANLI` / `GEÇMİŞ` rozeti → tıkla, bugüne dön
- Canlıda pencere "şimdi"ye göre kayar; geçmişte seçili ana göre
- Pencere değişince deprem özeti ve harita otomatik güncellenir

### 8.6 Deprem Özeti (sol panel)
- Toplam sayı + pencere etiketi
- Magnitüd dağılımı (renkli çubuklar)
- En büyük deprem → tıkla, kamerayı oraya uçur
- En son deprem + göreli zaman
- Ortalama derinlik, sığ/derin dağılımı
- Eşik notu (pencere genişliğine göre)

### 8.6b Yangın Katmanı (NASA EONET)
- Turuncu = gerçek yangın, soluk gri = kontrollü yakma
- Boyut büyüklüğe (acre) göre logaritmik: 500 acre ≈ 9px → 50.000 acre ≈ 20px
- **Tıkla → detay kartı**: tür, son gözlem + göreli zaman, büyüklük (**"567 acre (~322 futbol sahası)"** gibi insan ölçeğinde), koordinat, kaynak (IRWIN) + olay kaydı linki
- Seçili yangın büyür + beyaz halka, kamera 700 km'ye uçar

### 8.6c Hava Durumu Katmanı (Open-Meteo)
- 22 referans şehir (İstanbul, Ankara, Londra, Tokyo, New York, Sydney…)
- Sıcaklığa göre renk: mavi (-10°C) → yeşil (10°C) → sarı (20°C) → kırmızı (30°C+)
- Etiket: WMO hava simgesi + sıcaklık (`☀ 24°`), yalnızca yakınlaşınca görünür
- Tıkla → kamera yaklaşır; balonda sıcaklık + rüzgar hızı/yönü

### 8.7 Piyasalar Paneli
- Döviz: USD/TRY, EUR/TRY, GBP/TRY, JPY/TRY (Frankfurter "1 TRY = X" verisini ters çevirir)
- Kripto: BTC, ETH (USD, 24s değişim %)
- Güncelleme saati

### 8.8 Haberler Paneli
- BBC World akışı, 8 başlık, kaynak + saat
- Yeni sekmede açılır

### 8.9 Arayüz
- Koyu lacivert + teal tema (tek yerde: `index.css` → `@theme`)
- **TR/EN canlı geçiş** (seçim `localStorage`'da)
- API durumu göstergesi (çevrimiçi/çevrimdışı + sürüm)
- Yükleme göstergesi ("Harita yükleniyor…")
- Hata durumunda **gerçek hata mesajı** gösterilir (teknik detay dahil)

---

## 9. Faz Geçmişi (Ne Yapıldı)

| Faz | İçerik | Tarih | Durum |
|---|---|---|---|
| **0** | İskelet: Vite+React+TS, Cesium, Tailwind teması, TR/EN, Worker `/api/health`, GitHub Pages workflow, git | 29 Kas | ✅ |
| **1** | Deprem katmanı, ISS/Tiangong, piyasa paneli, haber paneli, 3 harita altlığı | 29 Kas | ✅ |
| **2** | Zaman yolculuğu: 1970→bugün scrubber, 4 pencere ön ayarı, ölçeklenen eşik | 30 Kas | ✅ |
| **2b** | Deprem detay kartı + seçim vurgusu + kamera uçuşu | 30 Kas | ✅ |
| **2c** | Render performansı: boşta 60 FPS → 0.2 FPS | 30 Kas | ✅ |
| **2d** | `/api/earthquakes` 500 hatası + cache onarımı | 1 Ara | ✅ |
| **Deploy** | GitHub Pages + Cloudflare Workers canlıya alma | 3 Ara | ✅ |
| **2e** | Canlıda harita düzeltmeleri (CARTO, aydınlatma, renderError, kod bölme) | 3-4 Ara | ✅ |
| **3** | Ek veri katmanları: yangın, hava, internet kesintisi (uçuş: kaynak erişilemiyor) | 4–6 Ara | ✅ |
| **4** | AI brifing (Cloudflare Workers AI, `llama-3.3-70b`); doğal dil sorgu kapsam dışı | 6 Ara | ✅ |
| **5** | İzleme listesi + PWA + Web Push arka plan bildirimi (10 dk cron) | 9–10 Ara | ✅ |
| **6** | Cila: Lighthouse, erişilebilirlik, Cesium budaması, mobil tablo görünümü | 9–11 Ara | ✅ |

---

## 10. Bulunan ve Düzeltilen Hatalar (Teknik Kayıt)

Bu bölüm projenin gerçek mühendislik geçmişidir — her biri üretimde görülen bir arıza.

### 10.1 Deprem noktaları yakınlaşınca kayıyordu
**Belirti:** Zoom yapınca noktalar ufukta yer değiştiriyordu.
**Neden:** `disableDepthTestDistance = Infinity` → kürenin arkasındaki noktalar önden görünüyordu.
**Çözüm:** `globe.depthTestAgainstTerrain = true` + `disableDepthTestDistance = 0` + `CLAMP_TO_GROUND`.

### 10.2 `/api/earthquakes` rastgele 500 dönüyordu
**Belirti:** Bazen 500, tekrar denemek çözmüyordu (kalıcı bozuk anahtar).
**Teşhis:** KV'deki değer **tam 4094 byte'ta kesilmiş** (`{"v":[{...,"lat":51.536` — cümle ortasında).
**Kök neden:** `void kv.put(...)` ile "ateşle-unut" yazma; yanıt dönünce isolate kapanıp yazma yarıda kalıyordu.
**Çözüm:** `ctx.waitUntil()` + bozuk kayıt kurtarma (okuma patlarsa anahtarı sil) + zarf doğrulaması + 8 MB cache sınırı.
**Kanıt:** Küçük pencere 867 ms → **10 ms**; 3 MB'lık arşiv 5047 ms → **140 ms**.

### 10.3 CelesTrak boş yanıtı 1 saat cache'leniyordu
**Belirti:** Uydular 1 saat boyunca "TLE ALINAMADI" gösterdi.
**Neden:** Negatif önbellek — geçici hata da cache'e yazılıyordu.
**Çözüm:** `withCache`'e `isValid` doğrulayıcı; boş sonuç cache'e yazılmıyor.

### 10.4 Cesium karo hatasında tüm çizim duruyordu
**Belirti:** Harita tamamen siyah, hiç karo isteği yok.
**Neden:** Cesium bir asset hatasında **tüm render döngüsünü** durduruyor (`"Rendering has stopped"`).
**Çözüm:** `scene.renderError` dinleyicisi eklendi → döngü canlı kalıyor, hatalı karo atlanıyor.

### 10.5 Dünya'nın gece tarafı kapkaranlıktı
**Belirti:** Yıldızlar görünüyor, Dünya görünmüyor.
**Neden:** `globe.enableLighting = true` — aydınlatma açıkken gece tarafı siyah.
**Çözüm:** Kapatıldı (veri odaklı haritada her zaman aydınlık doğru).

### 10.6 CARTO karoları "API KEY REQUIRED"
**Belirti:** Koyu temada dünyanın etrafında "API KEY REQUIRED" yazısı.
**Neden:** CARTO ücretsiz kullanımı sonlandırmış; placeholder görsel dönüyor.
**Çözüm:** Esri World Dark Gray (zemin) + Esri Dark Gray Reference (etiket) ile değiştirildi.

### 10.7 Cloudflare Workers'ta cross-request promise hatası
**Belirti:** `/api/orbit/tle` → 500, mesaj: *"This promise was created by a request that has since ended..."*
**Neden:** Modül seviyesindeki `inFlight` map'i, bir isteğin promise'ini başka istekte bekliyordu. Cloudflare bunu yasaklıyor.
**Çözüm:** In-flight dedupe kaldırıldı; her istek kendi yüklemesini yapar, KV ikinciyi hızlı yanıtlar.

### 10.8 `satellite.js` 7.x derlenmiyordu
**Neden:** WASM + top-level await, Vite 8 ile uyumsuz.
**Çözüm:** 6.0.2'ye sabitlendi (saf JS).

### 10.9 Cesium statik dosyaları dev modda sunulmuyordu
**Neden:** `vite-plugin-static-copy` dev sunucusunda dosya servis etmiyordu (SPA fallback HTML dönüyordu).
**Çözüm:** `scripts/copy-cesium.mjs` → `public/cesiumStatic`'e kopyalama (postinstall + build öncesi).

### 10.10 Geliştirme ortamı kurulum sorunları
- PowerShell betik izni kapalıydı → `Set-ExecutionPolicy RemoteSigned -Scope CurrentUser`
- Git kurulu değildi → x64 sürüm kuruldu
- Git PATH'te yoktu → tam yolla çağrıldı

---

## 11. Bilinen Sorunlar ve Sınırlar (Dürüst Liste)

| # | Sorun | Etki | Durum / Plan |
|---|---|---|---|
| 1 | ~~**İlk yükleme yavaş**~~ → **çözüldü** | Cesium 4.7 MB önden iniyordu | Tembel yükleme + tree-shaking: ilk boya 27 sn → **2.2 sn** (Fast 3G) |
| 2 | **Tiangong uydusu yok** | CelesTrak, Cloudflare IP'lerinden 25 sn timeout | Ücretsiz yedek kaynak bulunamadı. Panel yalnızca erişilebilen uyduları listeliyor |
| 3 | **TLE ilk isteği 60-70 sn** | CelesTrak timeout + yedek zinciri | Sonraki istekler 0.4 sn (cache). İyileştirme: zamanlanmış ön-ısıtma (cron) |
| 4 | **Uçuş katmanı erişilemiyor** | Ücretsiz ADS-B kaynaklarının tamamı Cloudflare Worker'lardan engelli | Aşağıdaki tabloya bakın. Katman "ERİŞİLEMİYOR" olarak işaretlendi, API açık `503` dönüyor |
| 5 | ~~Recharts~~ → **çözüldü** | Gereksiz bağımlılık (~150 KB) | 9 Aralık'ta kaldırıldı |
| 6 | ~~`apps/web/README.md` Vite şablonu~~ → **çözüldü** | Kafa karıştırıcı | Silindi |
| 7 | ~~Lisans belirtilmemiş~~ → **çözüldü** | Belirsizlik | MIT eklendi (9 Aralık) |
| 8 | Headless test ölçümleri yanıltıcı | Ağ yavaşlığı gerçek kullanıcıyı yansıtmıyor | Gerçek tarayıcıda doğrulama tercih ediliyor |
| 9 | KV ücretsiz planı günde 1.000 yazma | Yoğun trafikte sınır | TTL'ler uzun tutuldu; 10 dk cron ≈ 144 yazma/gün (%14) |

### 11.1 Uçuş verisi: kaynak erişim testi (4-5 Ara 2026)

Tek bir teşhis uç noktası (`/api/_probe`) ile **Cloudflare ağından** test edildi:

| Kaynak | Sonuç | Sebep |
|---|---|---|
| OpenSky Network | `ERR` (12 sn timeout) / `522` | Cloudflare edge → origin bağlantısı kurulamıyor |
| adsb.fi | `403` | Veri merkezi IP engeli (Cloudflare koruması) |
| airplanes.live | `403` | Aynı sebep |
| adsb.lol | `429`, `x-ratelimit-remaining: 0` | Paylaşılan Cloudflare IP'leri kotayı tüketmiş |
| r.jina.ai (proxy) | `429` | Proxy kotası |
| allorigins / corsproxy | `403` | Proxy engeli |
| codetabs proxy | `522` | Bağlantı kurulamıyor |
| adsbdb | `200` | Çalışıyor ama **konum** değil, sadece uçak kaydı veriyor |

**Yerel ağdan (ev IP'si) aynı kaynakların tamamı çalışıyor** — yani veri var, engel altyapı kaynaklı.

**Karar:** Uçuş katmanı `503` + `kind: 'unavailable'` ile dürüstçe kapatıldı; arayüzde "ERİŞİLEMİYOR" etiketi gösteriliyor. Kaynak erişilebilir hale gelirse `workers/api/src/index.ts` içindeki `FLIGHTS_ENABLED = true` yapılması yeterli (sağlayıcı kodu hazır).

**Alternatifler (ileride):**
- OpenSky ücretsiz hesabı (4.000 kredi/gün) → **işe yaramaz**, çünkü ağ erişimi yok
- Ücretli ADS-B API (ör. Flightradar24, AviationStack) → ücretsiz değil
- Ayrı bir sunucu/VPS üzerinden proxy → ücretsiz değil
- Cloudflare Durable Objects ile cron çekip KV'ye yazma → aynı ağ engeli, işe yaramaz

---

## 12. Faz 3–6 Kayıtları (Gerçekleşen)

### Faz 3 — Ek Veri Katmanları ✅ (uçuş hariç tamam)
**Harcanan: ~3 saat**

| Katman | Kaynak | Anahtar | Durum |
|---|---|---|---|
| 🔥 Yangınlar | NASA EONET | ❌ | ✅ Çalışıyor (+ detay kartı) |
| 🌦️ Hava durumu | Open-Meteo | ❌ | ✅ Çalışıyor (22 şehir) |
| ✈️ Uçuşlar | adsb.fi / OpenSky / adsb.lol | ❌ | ❌ Kaynak erişilemiyor (bkz. §11.1) |
| 📡 İnternet kesintileri | Cloudflare Radar | ✅ ücretsiz | ✅ Çalışıyor (+ detay kartı) |

**Gerçekleşen:**
- Yangın katmanı: turuncu (gerçek yangın) / gri (kontrollü yakma), büyüklüğe göre log ölçekli boyut, tıklanınca detay kartı (dönüm → futbol sahası karşılaştırması, kaynak linki)
- Hava katmanı: sıcaklığa göre renk skalası, WMO simgeleri, yakınlaşınca etiket, tıklayınca kamera yaklaşır
- Kesinti katmanı: kırmızı (devam eden) / gri (sonlanmış) nokta, kapsama göre boyut, 17 neden + 4 kapsam tipi TR/EN çevirili detay kartı
- Sol panelde katman durumları: hazır / planlandı / **erişilemiyor**
- API sürümü 0.5.0

#### İnternet kesintisi katmanı — veri modeli notları

Radar API'sinin iki kısıtı katmanın tasarımını belirledi:

1. **Koordinat yok.** `annotations/outages` yalnızca ülke kodu döner (`locations: ["UA"]`).
   Konum, ülke başına `entities/locations/{code}` çağrısıyla ayrıca alınır ve KV'de
   **7 gün** cache'lenir. Sonuç: işaretçiler **ülke merkezine** düşer, olayın tam yerine
   değil. Bu, detay kartında ve tez metninde açıkça belirtilir.
2. **ASN düzeyi olaylarda `locations` boş.** Ülke `asnsDetails[].location.code` içinde
   durur (ör. Movistar Kolombiya AS3816). Bu yedek olmadan olayların yaklaşık yarısı
   haritada görünmüyordu; sağlayıcı önce `locations`, boşsa ASN ülkesine düşer.

Pencere **30 gün** seçildi: ölçülen hacim 7 günde 2, 30 günde 10 olaydı — 7 gün
katmanı neredeyse boş gösteriyordu. Radar bu pencere için `dateRange=30d` alır;
TTL 60 dk (kesintiler yavaş değişir).

Token `CLOUDFLARE_RADAR_TOKEN` olarak **wrangler secret** ile saklanır; `.dev.vars`
yerel geliştirme içindir ve `.gitignore`'dadır (bu oturumda eklendi — öncesinde
listede yoktu).

### Faz 4 — AI Brifing ✅ (doğal dil sorgu bilinçli olarak yapılmadı)
**Gerçekleşen (6 Aralık): API 0.6.0**
- Sağlayıcı: **Cloudflare Workers AI**, model `@cf/meta/llama-3.3-70b-instruct-fp8-fast`.
  Ayrı hesap/anahtar yok — `wrangler.toml` içindeki `[ai]` binding'i yeterli.
  Ücretsiz katman günde 10.000 neuron; bir brifing ~50-90 neuron → günde 100+ brifing.
- `GET /api/briefing?lang=tr|en` → 30 dk KV cache.
- **Girdi istatistiktir, ham kayıt değil.** `buildSnapshot()` deprem (sayı, magnitüd kovaları,
  en büyük/en yeni, ortalama derinlik), yangın, kesinti, hava özetini düz metne çevirir.
- **"Uydurma yok" ilkesi iki katmanda:** (a) sistem isteminde "verilmeyen sayı/olay/tahmin
  uydurma, veri yoksa o konuda yorum yapma" kuralı; (b) veri boşsa satır hiç yazılmıyor.
  13 test bu davranışı doğruluyor (`tests/briefing.test.mjs`).
- `POST /api/query` → **410 Gone** + `kind: 'out-of-scope'` + gerekçe. Serbest soruda modele
  ham kayıt vermek gerektiği, bunun da uydurma riskini artırdığı için ilke ile çeliştiği
  gerekçe olarak dönüyor; alternatif olarak `/api/briefing` öneriliyor.
- Arayüzde brifing paneli (TR/EN), sorgu çubuğu **yok**.

### Faz 5 — İzleme Listesi + PWA + Web Push ✅
**Gerçekleşen (9-10 Aralık)**
- Kural oluşturma: bölge (bbox) + eşik (minmag); `watchlistStore` (zustand `persist`) ile `localStorage`.
- Kural değerlendirme saf fonksiyon olarak ayrıldı (`lib/watchlist.ts`, 15 test) — tarayıcı
  açıkken eşleşme anında toast + masaüstü bildirimi.
- **Arka plan bildirimi:** Web Push (RFC 8291 şifreleme, RFC 8188 aes128gcm, RFC 8292 VAPID)
  sıfır bağımlılıkla `workers/api/src/lib/push.ts` içinde. 10 dakikada bir cron
  (`scheduled()`) kuralları değerlendirir, eşleşen varsa push gönderir → **tarayıcı kapalıyken de çalışır**.
- Abonelikler tek KV anahtarında tutulur (`push-store.ts`); 404/410 dönen abonelik silinir.
- PWA: manifest + service worker, `/api/*` önbelleklenmez.

### Faz 6 — Cila ✅
**Gerçekleşen (9-11 Aralık)**
- Cesium tembel yükleme + tree-shaking → ilk boya 27 sn → **2.2 sn** (Fast 3G).
- Lighthouse (GPU'lu Chrome): masaüstü a11y 100 / BP 100 / SEO 100 / perf 68–85;
  **mobil perf 100** (LCP 1,0 sn).
- Erişilebilirlik: odak halkaları, başlık hiyerarşisi, 13/13 kontrast çifti AA,
  ekran okuyucu için **tablo görünümü** (`TablePanel.tsx`).
- Cesium statik varlıkları `scripts/copy-cesium.mjs` içindeki `EXCLUDE` listesiyle budandı:
  **6,72 MB → 4,91 MB (−%27)**. IAU2006_XYS (1,76 MB) geri eklendi: budanınca Cesium
  çalışma anında `IAU2006_XYS_18.json` istiyor, 404 alıyor ve konsola hata yazıyordu
  → Lighthouse `errors-in-console` → best-practices 96. Dosyalar yalnızca gerektiğinde iner.
- **Source map açıldı** (`build.sourcemap: true`): `valid-source-maps` denetimi için.
  Tarayıcı `.map` dosyalarını yalnızca DevTools açıkken indirir.
- `apps/web/README.md` silindi, MIT lisansı eklendi, Recharts kaldırıldı, action sürümleri güncellendi.

---

## 13. Tasarım Kararları ve Gerekçeleri

| Karar | Gerekçe |
|---|---|
| **Cesium** (Mapbox/Three.js yerine) | WGS84, terrain, entity API, yörünge çizimi hazır |
| **Workers + KV** (VPS yerine) | Ücretsiz, bakım yok, global edge, secret saklama |
| **Tek Zustand store** | Redux karmaşası yok; küçük proje |
| **Tek `timeWindow` durumu** | Zaman yolculuğu tüm katmanlara tek noktadan yayılır |
| **API anahtarı yok** | Sızıntı riski sıfır; sıfır kayıt |
| **TR/EN arayüzde canlı geçiş** | Portfolyo için iki dil şart |
| **Renkler `@theme` bloğunda** | Görsel dil tek dosyadan değiştirilebilir |
| **Noktalar yüzeye sabit** | Yanlış konum göstermektense doğru sabitleme |
| **Uydular geçmiş modda kapalı** | TLE bugüne ait; 1995'te saçma konum üretir. Yanlış veri göstermektense gizlemek |
| **Hata mesajı kullanıcıya gösterilir** | "Bir hata oluştu" yerine gerçek sebep (upstream/HTTP kodu) |
| **`requestRenderMode`** | Boşta 60 FPS çizim dizüstü fanını sürekli çalıştırıyordu |

---

## 14. Ölçümler

### Lighthouse (11 Aralık 2026, GPU'lu Chrome, canlı site)

| Kategori | Masaüstü | Mobil |
|---|---|---|
| Performans | **68–85** (ölçümden ölçüme değişiyor) | **100** |
| Erişilebilirlik | 100 | 100 |
| Best practices | **100** | 100 |
| SEO | 100 | 100 |

Mobil: FCP 1,0 s · **LCP 1,0 s** · TBT 0 ms · CLS 0 · TTI 1,0 s
Masaüstü: FCP 0,5 s · LCP 2,1 s · TBT 250–430 ms · CLS 0,016

> **Masaüstü performansı neden dalgalı:** aynı makinede art arda koşularda
> 68 / 78 / 85 ölçüldü. Fark Cesium'un 4,2 MB'lık chunk'ının ayrıştırılmasından
> (main-thread 2,2 s) kaynaklanıyor ve CPU yüküne duyarlı. **Tek bir sayı
> iddia etmek yanıltıcı olur**; bu yüzden aralık veriliyor.
>
> **Masaüstünde neden mobil kadar yüksek değil:** zayıf cihazda Cesium hiç
> indirilmiyor (tablo görünümü açılıyor), masaüstünde indiriliyor. 3D'nin
> bedeli burada görünüyor.

> **11 Aralık düzeltmesi:** İki audit düşürüyordu — `errors-in-console`
> (IAU2006_XYS 404'ü) ve `valid-source-maps`. İkisi de giderildi; best-practices
> 96 → **100**.

### İlk yükleme (Fast 3G: 1.6 Mbps / 150 ms — CDP ile ölçüldü)

| | Önce | Sonra | Kazanç |
|---|---|---|---|
| **İlk görünen içerik (FCP)** | ~27 sn (boş siyah ekran) | **2.2 sn** | **12×** |
| Harita hazır | ~27 sn | 35 sn | — (karo yüklemesi eklenir) |
| Önden inen JS (gzip) | 1.47 MB | **104 KB** | 14× |

**Nasıl yapıldı:**
1. **`React.lazy` + `Suspense`** — `GlobeView` (Cesium'u çeken tek bileşen) tembel yüklenir.
   İskelet (üst bar, paneller, zaman çubuğu) anında çizilir; harita arka planda iner.
2. **`lib/camera.ts` Cesium'dan ayrıldı** — paneller yalnızca fonksiyon çağırır, Cesium import etmez.
   (Önceden paneller `flyToPoint` üzerinden Cesium'u çekiyordu → tüm uygulama bağımlıydı.)
3. **Named import** (`import { Viewer, ... } from 'cesium'`) — ağaç sarsma (tree-shaking) çalışır.
   `import * as Cesium` ağaç sarsmayı tamamen engelliyordu.
   Sonuç: 4985 KB → **4220 KB** (ham), gzip 1374 → **1135 KB**.
4. **`manualChunks` kaldırıldı** — elle bölme, Vite'ın preload yardımcısını Cesium chunk'ına
   taşıyordu ve Cesium'u yine önden yüklüyordu.

### Render performansı (headless Chrome, `postRender` sayacı)

| Durum | Önce | Sonra |
|---|---|---|
| Uydular açık | 60 FPS | 7.4 FPS |
| Uydular kapalı | 60 FPS | **0.2 FPS** (5 sn'de 1 kare) |

### API önbellek etkisi

| İstek | Cache yok | Cache var |
|---|---|---|
| Küçük pencere (24sa, ~30 KB) | 867 ms | **10 ms** |
| Büyük pencere (10 yıl, ~3 MB) | 5047 ms | **140 ms** |
| TLE | 68 sn | **0.4 sn** |

### Canlı site yükleme (eski durum — arşiv)

| Aşama | Süre |
|---|---|
| Üst bar + paneller | ~60-90 sn |
| 3D küre + ilk karolar | ~120-225 sn |
| Sonraki açılışlar | Tarayıcı cache'inden hızlı |

> Bu ölçümler Cesium önden yüklenirken alındı. Tembel yükleme sonrası güncel
> değerler için yukarıdaki "İlk yükleme (Fast 3G)" tablosuna bakın.

### Paket boyutları (tembel yükleme + tree-shaking sonrası, canlı)

| Dosya | Ham | gzip | Ne zaman |
|---|---|---|---|
| `index-*.js` (iskelet) | 378 KB | **116 KB** | hemen |
| `GlobeView-*.js` (Cesium + katmanlar) | 4228 KB | 1137 KB | iskelet sonrası |
| `index-*.css` | 28 KB | 6 KB | hemen |
| `GlobeView-*.css` (Cesium widget) | 24 KB | 5 KB | harita ile |
| `cesiumStatic/` | 4,91 MB | — | yalnızca istenen dosyalar (skybox 6×122 KB + 2 JSON + IAU2006_XYS) |

> Ölçüm: 11 Aralık 2026 build (`vite v8.4.0`, 1757 modül). Source map dosyaları
> (18,8 MB) deploy'a dahil ama tarayıcı yalnızca DevTools açıkken indirir.

---

## 15. Nasıl Çalıştırılır

### Gereksinimler
- Node.js 20+ (bu projede 26 kullanıldı)
- npm 10+
- Git

### Geliştirme (iki terminal)

```powershell
# Terminal 1 — API (port 8787)
cd C:\Users\Emirhan\Desktop\interactive-globe\workers\api
npm run dev

# Terminal 2 — Arayüz (port 5173)
cd C:\Users\Emirhan\Desktop\interactive-globe\apps\web
npm run dev
```

→ http://localhost:5173 (Vite, `/api/*` isteklerini otomatik 8787'ye yönlendirir)

### Build

```powershell
cd C:\Users\Emirhan\Desktop\interactive-globe\apps\web
$env:VITE_BASE_PATH = "/interactive-globe/"
npm run build
```

> **Dikkat:** `cmd /c "set VAR=value && ..."` kullanma — cmd boşluğu değere katar ve `CESIUM_BASE_URL` bozulur. PowerShell'de `$env:VAR = "value"` kullan.

### Yayın (deploy)

**Arayüz** — otomatik: `git push` → GitHub Actions → Pages (2-3 dk)

**API** — elle:
```powershell
cd C:\Users\Emirhan\Desktop\interactive-globe\workers\api
npx wrangler deploy
```

Ayrıntılı rehber: [`DEPLOY.md`](./DEPLOY.md)

---

## 16. Sözlük (Terimler)

| İngilizce | Türkçe | Bu projede |
|---|---|---|
| Tile | Harita karosu | Haritanın 256×256'lık parçaları |
| Cache | Önbellek | Tekrar eden veriyi saklayıp hızlı sunma |
| TTL (Time To Live) | Yaşam süresi | Önbellekteki verinin geçerlilik süresi |
| Endpoint | Uç nokta | API'nin bir adresi (`/api/earthquakes`) |
| Provider | Sağlayıcı | Dış veri kaynağı (USGS, CelesTrak) |
| Layer | Katman | Harita üzerindeki veri grubu (deprem, uydu) |
| Entity | Varlık | Cesium'da tek bir nesne (bir deprem noktası) |
| TLE (Two-Line Element) | İki satırlı yörünge verisi | Uydu konum hesabı için parametreler |
| SGP4 | — | TLE'den konum hesaplayan standart algoritma |
| Scrubber | Zaman çubuğu | Zaman içinde gezinme kaydırıcısı |
| Bbox (bounding box) | Sınırlayıcı kutu | Coğrafi dikdörtgen (güneybatı + kuzeydoğu) |
| Quantization | Nicemleme | Model boyutunu küçültme (PCB projesi için) |
| Fetch | Getirme | Sunucudan veri isteme |
| Chunk | Paket parçası | Build çıktısının bölünmüş dosyası |
| Lazy load | Tembel yükleme | Gerektiğinde yükleme |
| gzip | — | Sıkıştırma (5.3 MB → 1.47 MB) |

---

## 17. Başka Bir Projeye Geçerken Bilinmesi Gerekenler

Bu repoda **iki ayrı proje** var, karıştırılmamalı:

### A) Bu proje — `interactive-globe` (web veri görselleştirme)
- **Eğitim (training) yok** — hiçbir model eğitilmiyor
- GPU gerekmez
- Yapay zeka sadece Faz 4'te: **hazır model API'si** (Groq) kullanılacak
- Yayında: GitHub Pages + Cloudflare

### B) PCB hat tespiti — `PCB_Projem` (YOLOv8/v11, bitirme projesi)
- **Eğitim var** — 7.002 train + 747 val görsel, 5 sınıf
  (`open_circuit`, `short`, `mouse_bite`, `spur`, `spurious_copper`)
- GPU gerekir (Kaggle T4 uygun: haftada 30 saat ücretsiz)
- Veri seti: `evren_final.zip` (küçük harfli, Linux uyumlu)
- Donanım hedefi: ESP32-S3-CAM + TFLite Micro (INT8)

> İkisi ayrı klasörde, ayrı git deposunda. Karıştırmayın.

---

## 18. Değişiklik Günlüğü (Özet)

| Tarih | Ne |
|---|---|
| 29 Kas 2026 | Faz 0: iskelet kuruldu, ilk commit |
| 29 Kas 2026 | Faz 1: deprem + uydu + piyasa + haber çalışıyor |
| 30 Kas 2026 | Faz 2: zaman yolculuğu (1970→bugün) |
| 30 Kas 2026 | Faz 2b: deprem detay kartı |
| 30 Kas 2026 | Faz 2c: render performansı (fan sorunu çözüldü) |
| 1 Ara 2026 | Faz 2d: 500 hatası + KV cache onarımı |
| 2 Ara 2026 | GitHub + Cloudflare hesapları açıldı |
| 3 Ara 2026 | **Yayına alındı** (GitHub Pages + Workers) |
| 3 Ara 2026 | Canlıda harita düzeltmeleri (CARTO, aydınlatma, renderError) |
| 4 Ara 2026 | Kod bölme + OSM varsayılan + yükleme göstergesi |
| 4 Ara 2026 | Cross-request promise hatası düzeltildi, bu doküman yazıldı |
| 4-5 Ara 2026 | **Faz 3 başladı:** yangın (NASA EONET) + hava durumu (Open-Meteo) katmanları canlıda |
| 5 Ara 2026 | Yangın detay kartı (dönüm → futbol sahası karşılaştırması, kaynak linki, seçim vurgusu) |
| 5 Ara 2026 | Uçuş katmanı: 4 kaynak + 4 proxy denendi, hepsi Cloudflare ağından engelli → dürüst `503` |
| 6 Ara 2026 | Performans: tembel yükleme, skybox/terrain kapalı, ilk içerik 27→2.2 sn |
| 6 Ara 2026 | **Faz 3 tamamlandı:** internet kesintileri (Cloudflare Radar) katmanı canlıda; API 0.5.0 |
| 6 Ara 2026 | Tüm katman işaretçileri pürüzsüz daireye çevrildi (Cesium `point` → canvas billboard) |
| 6 Ara 2026 | **Faz 4a:** AI brifing (Cloudflare Workers AI) canlıda; API 0.6.0 |
| 9 Ara 2026 | **Faz 6:** erişilebilirlik (focus/h1/h2/kontrast 12/12), MIT lisans, action v7/v5, recharts kaldırıldı |
| 10 Ara 2026 | **Lighthouse:** a11y 91→**100**, BP 100, SEO 100, performans **74** (GPU). SwiftShader'ın TBT'yi 26× şişirdiği ölçüldü. Kontrast testi alfa kompozisyonu için düzeltildi |
| 11 Ara 2026 | **Lighthouse yeniden ölçüldü:** masaüstü perf 68–85 (ölçüm varyansı), BP 96→**100**, mobil 100/100/100/100 (LCP 1,0 s) |
| 10 Ara 2026 | **KV kota koruması** (aylık cache penceresi), **35 Worker testi**, Cesium varlık budaması 6.72→3.65 MB |
| 10 Ara 2026 | **Mobil Lighthouse:** a11y 100, perf 56 (LCP 8.4 s — Cesium mimari sınırı). **Tablo görünümü** eklendi (ekran okuyucu) |
| 10 Ara 2026 | **Faz 5b:** gerçek arka plan bildirimi (Web Push RFC 8291/8292, 10 dk cron, 51 Worker testi) |
| 10 Ara 2026 | **Cesium budaması ikinci tur:** 3.65 → 3.19 MB (toplam 6.72'den −%53) |
| 10 Ara 2026 | **Mobil performans:** zayıf cihazda Cesium hiç inmiyor → Lighthouse **100** (56'dan), LCP 8.4 → 1.2 s |
| 11 Ara 2026 | **Sentinel-2 cloudless 2024** altlığı eklendi (4. seçenek) + zorunlu atıflar her altlıkta görünür |
| 11 Ara 2026 | Paneller her zaman açılabilir hale getirildi (dar ekranda akordeon) — kritik kullanılabilirlik hatası |
| 11 Ara 2026 | Doküman senkronu: künye/faz tablosu/API tablosu güncellendi, `PLAN.md` tarihsel kayda dönüştürüldü |
| 11 Ara 2026 | **IAU2006_XYS budaması geri alındı** → konsoldaki 404 giderildi; source map açıldı. Cesium statik 3,19 → 4,91 MB (ilk yüklemeye etkisi yok) |

---

*Bu doküman canlı projeyle senkron tutulmalıdır. Yeni özellik eklenince ilgili bölüm güncellenir.*
