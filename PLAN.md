# Interactive Globe — Proje Planı

> **Durum:** Tüm fazlar (0–6) tamamlandı, proje canlıda — 11 Aralık 2026.
> Bu dosya **tarihsel plan kaydıdır**; güncel durum için [`OTURUM_DEVRAN.md`](./OTURUM_DEVRAN.md).
> **Plandan sapmalar:** MapTiler → Esri/OSM, Groq → Cloudflare Workers AI,
> CoinGecko → CoinPaprika, GNews → BBC RSS (gerekçelerle §9'da).
> **Klasör:** `C:\Users\Emirhan\Desktop\interactive-globe`
> **Kapsam kararı:** Tarih — Kasım 2026

---

## 1. Proje Nedir

Dünyayı veriler üzerinden keşfettiren, **3D interaktif küre** tabanlı bir veri platformu.

Referans projeden (Bravefocus Interactive Map) farkı:
referans **veriyi gösterir**, bu proje **veriden sonuç çıkarır**.

| Referans (viewer) | Bu proje (insight engine) |
|---|---|
| "Deprem oldu, burada kırmızı nokta" | "Son 6 saatte Ege'de 3.5+ 4 deprem → normalin 2.4 katı" |
| Statik paneller | Zaman ekseninde gezilebilen, filtrelenebilen canlı katmanlar |
| Genel haber/finans listesi | Bölgeye bağlı AI brifing + doğal dil sorgu |
| Kullanıcı sadece izler | Kullanıcı bölge/eşik tanımlar, bildirim alır |

**Hedef kitle:** Portfolyo / bitirme-jüri sunumu, veri görselleştirme meraklıları.

**Kısıt:** Tamamen ücretsiz. Aylık altyapı maliyeti 0 TL (free tier sınırları içinde).

---

## 2. Kapsam (Seçilen Özellikler)

### Çekirdek (v1) — referansla parite
- [ ] 3D dünya (CesiumJS), terrain + uydu altlık
- [ ] Deprem katmanı (USGS, canlı + magnitüd renk/skalası)
- [ ] ISS / Tiangong yörünge takibi (CelesTrak TLE + client-side propagate)
- [ ] Finans paneli (döviz, emtia, kripto)
- [ ] Haber paneli (teknoloji/dünya)
- [ ] Sol panel (katman anahtarları, legend, koordinat) + sağ panel (finans + haber) layout

### Farklılaştırıcı (v2)
- [ ] **Zaman Yolculuğu** — timeline scrubber; deprem arşivi ve ekonomi yıl yıl
- [ ] **Yeni veri katmanları** — uçuşlar (OpenSky), yangınlar (NASA FIRMS), hava (Open-Meteo), internet kesintileri (Cloudflare Radar)
- [ ] **AI Günlük Brifing** — bölge bazlı özet + doğal dil sorgu ("Japonya'da son hafta 5+ deprem göster")
- [ ] **Watchlist / Uyarı** — bölge + eşik tanımla, PWA bildirimi al

### Kapsam dışı (bilinçli olarak yapılmıyor)
- Story mode / rehberli tur
- Olay korelasyonu motoru (deprem ↔ haber ↔ piyasa)
- Kullanıcı veri yükleme
- Kullanıcı hesabı / auth / veritabanı

> Kapsam dışı maddeler sonradan eklenebilir; mimari bunları engellemiyor.

---

## 3. Teknoloji Yığını

| Katman | Seçim | Gerekçe |
|---|---|---|
| Frontend | React 18 + TypeScript + Vite | Hızlı build, geniş ekosistem |
| 3D | **CesiumJS** | WGS84, terrain, entity API, yörünge çizimi hazır |
| Harita altlığı (base map) | **MapTiler (ana) + OSM (yedek/seçenek)** | Uydu görüntüsü kalitesi + kota dolduğunda sınırsız yedek; arayüzden canlı geçiş |
| State | Zustand (tek store) | Redux karmaşası yok, küçük proje |
| Server state | TanStack Query | Cache/refetch/loading otomatik |
| Stil | Tailwind CSS | Hızlı, tutarlı, dark tema kolay |
| Grafik | Recharts (finans/küçük chartlar) | Hafif, yeterli |
| Çoklu dil (i18n) | `react-i18next` | TR/EN geçişi, dil tercihi localStorage'da |
| Backend | **Cloudflare Workers** | Ücretsiz 100k req/gün, global edge, secret saklama |
| Cache | **Cloudflare KV** | Ücretsiz 1 GB, TTL desteği |
| Hosting | **GitHub Pages** | Ücretsiz, custom domain destekli |
| AI | **Groq** (`llama-3.3-70b`) | Cömert free tier, düşük gecikme |

---

## 4. Mimari

```
┌──────────────────────────────────────────────────────────────┐
│  GitHub Pages (statik build)                                 │
│  React + Vite + CesiumJS                                     │
│   ├─ GlobeView      (Cesium viewer)                          │
│   ├─ LeftPanel      (katmanlar, legend, koordinat)           │
│   ├─ RightPanel     (finans, haber, brifing)                 │
│   ├─ TimelineBar    (zaman yolculuğu)                        │
│   └─ stores/        (Zustand: layers, timeWindow, watchlist)  │
└───────────────────────────┬──────────────────────────────────┘
                            │ fetch (JSON, CORS açık)
                            ▼
┌──────────────────────────────────────────────────────────────┐
│  Cloudflare Worker  /api/*                                   │
│   ├─ proxy + normalize   (dış API → tek tip şema)            │
│   ├─ cache               (KV, TTL'li)                        │
│   ├─ secret tutma        (API key'ler burada)                │
│   └─ AI proxy            (Groq; brifing + NL sorgu)           │
└───────────────────────────┬──────────────────────────────────┘
                            ▼
        USGS · CelesTrak · Frankfurter · CoinGecko
        OpenSky · NASA FIRMS · Open-Meteo · CF Radar
        World Bank · GNews/RSS · Groq
```

**Anahtar ilke:** Hiçbir API key frontend'e girmez. Frontend yalnızca kendi Worker'ına konuşur.

---

## 5. Klasör Yapısı

```
interactive-globe/
├── apps/
│   └── web/                      # React + Vite
│       ├── src/
│       │   ├── components/
│       │   │   ├── GlobeView.tsx
│       │   │   ├── panels/LeftPanel.tsx
│       │   │   ├── panels/RightPanel.tsx
│       │   │   ├── panels/FinancePanel.tsx
│       │   │   ├── panels/NewsPanel.tsx
│       │   │   ├── panels/BriefingPanel.tsx
│       │   │   ├── TimelineBar.tsx
│       │   │   └── QueryBar.tsx
│       │   ├── hooks/            # useEarthquakes, useFlights, useBriefing...
│       │   ├── layers/           # her katman için Cesium entity üreticisi
│       │   ├── stores/appStore.ts
│       │   ├── services/api.ts
│       │   └── styles/
│       └── public/models/        # iss.glb, tiangong.glb
├── workers/
│   └── api/
│       ├── src/index.ts          # router
│       ├── src/http.ts           # JSON zarfları + CORS
│       ├── src/cache.ts          # KV önbellek yardımcısı
│       ├── src/providers/        # usgs.ts, opensky.ts, firms.ts, groq.ts ... (Faz 1+)
│       └── wrangler.toml
├── .github/workflows/deploy.yml
├── .gitattributes
├── PLAN.md                       # bu dosya
└── README.md
```

> **Not:** `packages/shared-types` (arayüz ve Worker'ın ortak tipleri) henüz oluşturulmadı; tek tüketici olduğu için erken soyutlama sayılır. Worker birden fazla provider'a ayrıldığında açılacak.

---

## 6. API Sözleşmesi (Worker)

Tüm yanıtlar: `{ data: ..., meta: { source, cachedAt, ttl } }`

| Endpoint | Parametre | Cache TTL | Kaynak |
|---|---|---|---|
| `GET /api/earthquakes` | `from`, `to`, `minmag` | 300 s | USGS FDSN |
| `GET /api/orbit/tle` | — | 3600 s | CelesTrak |
| `GET /api/finance` | — | 900 s | Frankfurter + CoinGecko |
| `GET /api/news` | `topic` | 1800 s | GNews / RSS fallback |
| `GET /api/layers/flights` | `bbox?` | 10 s | OpenSky |
| `GET /api/layers/fires` | `days` | 1800 s | NASA FIRMS |
| `GET /api/layers/weather` | `lat`, `lon` | 600 s | Open-Meteo |
| `GET /api/layers/outages` | `region` | 3600 s | Cloudflare Radar |
| `GET /api/briefing` | `region` | 3600 s | Groq (toplu veri özeti) |
| `POST /api/query` | `{ q, context }` | — (cache yok) | Groq (NL → filtre) |

`POST /api/query` çıktısı **filtre nesnesi** döner, serbest metin değil:

```json
{ "layers": ["earthquakes"], "filter": { "minmag": 5, "from": "2026-11-22", "bbox": [..] }, "explain": "Japonya çevresi, son 1 hafta" }
```

Bu sayede LLM halüsinasyonu veri katmanına sızamaz — sadece bilinen parametreleri doldurur.

---

## 7. Veri Kaynakları ve Ücretsiz Limitler

| Kaynak | Key | Limit | Not |
|---|---|---|---|
| USGS Earthquake | ❌ | Sınırsız (nazik kullanım) | `minmagnitude` + tarih aralığı destekler |
| CelesTrak | ❌ | Sınırsız | TLE metni, client-side propagate |
| Frankfurter | ❌ | Sınırsız | Döviz, ECB verisi |
| CoinGecko | ❌ (public tier) | ~30 req/dk | Kripto |
| Open-Meteo | ❌ | 10k req/gün | Hava durumu |
| World Bank | ❌ | Sınırsız | Ülke ekonomisi |
| NASA FIRMS | ✅ ücretsiz | ~5000 req/10dk | Yangın hotspot |
| OpenSky | ✅ opsiyonel | Anonim ~100 req/gün | Uçuş; cache şart |
| Cloudflare Radar | ✅ ücretsiz | Makul | İnternet kesintisi |
| GNews | ✅ ücretsiz | 100 req/gün | RSS fallback şart |
| Groq | ✅ ücretsiz | Dakika başı token limiti | Brifing saatlik cache |
| MapTiler | ✅ ücretsiz | 100k tile/ay | Yoğun kullanımda OSM'e düş |

**Kural:** Her dış çağrı KV cache'ten geçer. Cache-hit oranı hedefi: **%85+**.

---

## 8. Frontend Durum Modeli

```ts
type LayerId = 'earthquakes' | 'satellites' | 'flights' | 'fires' | 'weather' | 'outages';

type AppState = {
  timeWindow: { from: number; to: number; live: boolean };
  layers: Record<LayerId, { enabled: boolean; updatedAt?: number }>;
  selected: { type: LayerId; id: string } | null;
  watchlist: WatchRule[];                                  // localStorage persist
  camera: { lon: number; lat: number; height: number };
  ui: { leftPanel: boolean; rightPanel: boolean; queryOpen: boolean };
};

type WatchRule = {
  id: string;
  name: string;
  layer: LayerId;
  condition: { minmag?: number; bbox?: [number, number, number, number] };
  notify: 'browser' | 'in-app';
};
```

Tek `timeWindow` tüm katmanları yönetir → Zaman Yolculuğu tek noktadan çalışır.

---

## 9. Faz Planı ve Kabul Kriterleri

### Faz 0 — İskelet (½ gün) — ✅ TAMAM
Yapılacak: Vite+React+TS kurulumu, Cesium entegrasyonu, Worker iskeleti, KV oluşturma, GitHub Pages workflow.
**Kabul:** `npm run dev` → boş dünya döner; `wrangler deploy` → `/api/health` 200 döner; `main`'e push → GitHub Pages'te site açılır.

**Gerçekleşen:** Vite 8 + React 19 + TS kuruldu; Cesium static asset kopyalama (`vite-plugin-static-copy`) yapıldı; Tailwind v4 + `@theme` ile koyu lacivert/teal palet; `react-i18next` ile TR/EN + dil seçici; Zustand store (basemap, katmanlar, zaman penceresi); Worker `/api/health` + KV cache yardımcısı; GitHub Pages workflow; git deposu ilk commit.
**Doğrulama:** `tsc -b` temiz, `npm run build` başarılı, `/api/health` → `{"status":"ok"}`.
**Kalan:** `wrangler kv namespace create CACHE` ve `wrangler deploy` (Cloudflare hesabı gerekir) → Faz 1'de birlikte yapılacak.

### Faz 1 — Çekirdek (3-4 gün) — ✅ TAMAM
Yapılacak: GlobeView + entity katmanı, deprem katmanı, ISS/Tiangong, finans paneli, haber paneli, sol/sağ layout, **TR/EN dil geçişi altyapısı (`react-i18next`) ve dil seçici**.
**Kabul:** Sayfa açıldığında dünya + en az 10 deprem noktası + ISS hareket ediyor + finans ve haber panelleri dolu; mobilde layout bozulmuyor; dil TR↔EN değiştiğinde tüm arayüz metinleri çevriliyor ve seçim sayfa yenilenince korunuyor; harita altlığı MapTiler↔OSM arasında canlı geçiyor, MapTiler key yoksa otomatik OSM açılıyor.

**Gerçekleşen:**
- Worker sağlayıcıları (providers): `usgs` (deprem), `celestrak` (TLE), `finance` (Frankfurter + CoinPaprika), `news` (BBC RSS).
- `/api/earthquakes` (canlı/geçmiş pencere, 5 dk kova cache), `/api/orbit/tle` (1 sa), `/api/finance` (15 dk), `/api/news` (30 dk).
- Arayüz: deprem noktaları (magnitüd renk/skalası + açıklama), ISS/Tiangong SGP4 ile canlı konum + yörünge izi, finans paneli, haber paneli, uydu durumu, magnitüd legend'i.
- Harita altlığı **anahtarsız** üç kaynakla değiştirildi: Esri World Imagery (uydu), CARTO dark (koyu), OSM (sokak) — üst bardan canlı geçiş, seçim kalıcı.

**Doğrulama (headless Chrome + ekran görüntüsü):** 67 deprem noktası çizildi, USD/TRY-EUR/TRY-GBP/JPY/BTC/ETH değerleri yüklendi, BBC haberleri listelendi, ISS+TIANGONG yörünge izleri göründü.

**Plandan sapmalar (gerekçeli):**
- MapTiler kullanılmadı: anahtarsız 403 döndürüyor, ücretsiz kota için hesap zorunlu. Yerine anahtarsız Esri/CARTO/OSM üçlüsü kondu — aynı işlev, sıfır kayıt.
- CoinGecko/Kraken/Coinbase bu ağdan TLS hatası verdi → CoinPaprika'ya geçildi.
- GNews yerine BBC RSS: günlük 100 istek sınırı yok.
- `satellite.js` 7.x Vite 8 ile derlenmiyordu (WASM + top-level await) → 6.0.2'ye sabitlendi.
- `vite-plugin-static-copy` dev modda dosya sunmuyordu → `scripts/copy-cesium.mjs` ile `public/cesiumStatic`'e kopyalama.

### Faz 2 — Zaman Yolculuğu (2 gün) — ✅ TAMAM
Yapılacak: TimelineBar, `timeWindow` → API parametresi bağlantısı, replay animasyonu, canlı moda dönüş.
**Kabul:** Scrubber 1970'e çekildiğinde o dönemin depremleri yükleniyor; "LIVE" butonu bugüne dönüyor; pencere değişiminde istek sayısı cache sayesinde artmıyor.

**Gerçekleşen:**
- Zaman çubuğu: 1970-01-01 → bugün, günlük adımlarla sürüklenebilir; sağda seçili tarih.
- Pencere genişliği ön ayarları: **24sa / 7g / 30g / 1y** — canlıda "şimdi"ye göre, geçmişte seçili ana göre.
- `CANLI / GEÇMİŞ` rozeti; tıklayınca canlı moda döner.
- **Magnitüd eşiği pencereyle otomatik ölçeklenir** (24sa → 2.5, 7g/30g → 3.0, 1y → 4.0, daha geniş → 5.0). Nedeni: USGS tek istekte en fazla 20.000 olay döndürür; sabit düşük eşik geniş pencerede veriyi keserdi. Kullanıcıya panelde "M3.0+ ve üzeri gösteriliyor" notu çıkar.
- Önbellek: canlı 5 dk, son 7 gün 1 saat, arşiv (7 günden eski) **7 gün** — arşiv verisi değişmediği için.
- Uydular geçmiş modda gizlenir + sağ panelde gerekçe yazar: TLE epoch'u bugüne ait, SGP4 ile uzak tarihe gitmek konumu anlamsızlaştırır (30 gün sınırı).
- Sol paneldeki özet artık pencereye duyarlı: canlıda "son 24sa", geçmişte "13 Oca 1995 — 20 Oca 1995".

**Doğrulama:** 1995-01-17 haftası → 283 olay (Kobe M6.9 dahil) doğru çizildi; canlı mod 61 olay; ekran görüntüleriyle teyit edildi.

**Yol boyu düzeltilen hatalar:**
1. CelesTrak geçici olarak boş yanıt döndüğünde sonuç 1 saat cache'leniyordu (negatif önbellek). `withCache`'e `isValid` doğrulayıcı eklendi; boş TLE artık cache'e yazılmıyor.
2. Deprem noktaları yakınlaştırınca kayıyordu: `disableDepthTestDistance = Infinity` kürenin arkasındaki noktaları önden gösteriyordu. `globe.depthTestAgainstTerrain = true` + `disableDepthTestDistance = 0` + `CLAMP_TO_GROUND` ile noktalar yüzeye kilitlendi.
3. Noktalara tıklama yoktu. `LEFT_CLICK` işleyicisi eklendi: deprem noktasına tıklayınca kamera oraya uçuyor (900 km yükseklik, 1.4 sn); fare nokta üzerindeyken imleç "pointer" oluyor. Aynı sorun uydu nokta/etiketlerinde de giderildi.

### Faz 2b — Deprem Detay Kartı — ✅ TAMAM
Yapılacak: noktaya tıklanınca ayrıntı kartı; seçili noktanın görsel vurgusu; boş alana tıklayınca kapanma.
**Kabul:** Karta magnitüd, yer, tam zaman (göreli zamanla), derinlik + sınıfı (sığ/orta/derin), koordinat, USGS kayıt no ve bağlantı gelir; seçili nokta büyür + beyaz halka alır; canlı yenilemede seçim korunur, kayıt pencereden düşerse temizlenir.

**Gerçekleşen:** `QuakeDetailCard` bileşeni haritanın sağ üstünde yüzer. Magnitüd rozeti harita paletiyle aynı renk. İki eylem düğmesi: **Daha yakın** (400 km'ye uçar) ve **USGS ↗** (yeni sekmede olay sayfası). Sol panele "Bir deprem noktasına tıklayın → ayrıntılar" ipucu eklendi.
**Ek düzeltme:** Zaman değişince (scrubber/CANLI) seçim otomatik temizlenir — artık pencerede olmayan bir kaydın kartı açık kalmaz.

### Faz 2c — Render Performansı (fan/CPU) — ✅ TAMAM
**Sorun:** Cesium varsayılan olarak sahne hiç değişmese bile her karede (60 FPS) çizim yapıyordu. Sonuç: dizüstü sürekli yüksek CPU/GPU, fan hep hızlı.

**Çözüm:** `requestRenderMode: true` + `maximumRenderTimeChange: Infinity`. Sahne yalnızca kamera hareketi, veri güncellemesi veya katman değişiminde çizilir. Uydular sürekli hareket ettiği için **yalnızca uydu katmanı açıkken** 5 FPS'lik (200 ms) bir `requestRender()` döngüsü çalışır; sekme arka plandaysa döngü çizim yapmaz.

**Ölçüm (headless Chrome, `postRender` sayacı):**
| Durum | Önce | Sonra |
|---|---|---|
| Uydular açık | 60 FPS | **7.4 FPS** |
| Uydular kapalı | 60 FPS | **0.2 FPS** (5 sn'de 1 kare) |

### Faz 2d — /api/earthquakes 500 Hatası (teşhis + düzeltme) — ✅ TAMAM
**Belirti:** `/api/earthquakes` rastgele `500 Internal Server Error` dönüyordu; tekrar denemek de çözmüyordu (kalıcı bozuk anahtar).

**Kök neden (depolama seviyesinde doğrulandı):** KV'deki önbellek değeri **tam 4094 byte'ta kesilmiş** olarak yazılıyordu (`{"v":[{"id":...,"lat":51.536` — cümle ortasında bitiyor). Sonraki okuma `JSON.parse`'ta patlıyor, hatayı yakalayan katman olmadığı için 500 dönüyordu.

**Neden kesiliyordu:** `void kv.put(...)` ile yazma "ateşle-unut" yapılıyordu. Worker yanıtı döndürünce isolate kapanıyor, devam eden yazma yarıda kalıyordu. Doğrudan Local Explorer API üzerinden yapılan 40 KB'lık yazma testleri sağlamdı — yani boyut sınırı değil, **yaşam döngüsü** sorunuydu.

**Düzeltmeler (`workers/api/src/cache.ts`, `src/index.ts`):**
1. **`ctx.waitUntil()`** — yazma artık execution context'e devrediliyor; yanıt dönse de yazma tamamlanıyor. *(asıl düzeltme)*
2. **Bozuk kayıt kurtarma** — cache okuması `try/catch` içinde; `JSON.parse` patlarsa anahtar silinir ve cache yokmuş gibi devam edilir (bir daha kalıcı 500 olmaz).
3. **Şekil doğrulaması** — `{v, at}` zarfı olmayan değer reddedilir.
4. **In-flight dedupe** — aynı anahtar için eşzamanlı istekler tek upstream çağrısında birleşir (React StrictMode'un ikili istekleri de kapsar).
5. **Yazma hatası yutulur** — cache yazamamak yanıtı düşürmez, sadece uyarı loglanır.
6. **8 MB cache sınırı** — 10 yıllık arşiv yanıtı (≈3 MB) da artık cache'lenir.
7. **`fetchJson` yeniden deneme** — 429/5xx'te 400-800 ms bekleyip tekrar dener.
8. **Parametre doğrulama** — 1900 öncesi ve gelecek tarihler `400` (500 değil); geçersiz tarihler `RangeError` yerine anlaşılır mesaj.
9. **Görünür hatalar** — Worker artık `console.error` ile yığın izini loglar; upstream hataları `502` + `kind: 'upstream'` olarak döner; arayüz gerçek hata mesajını panelde gösterir (eskiden sadece "Bir hata oluştu" yazıyordu).

**Doğrulama:**
| Test | Sonuç |
|---|---|
| Küçük pencere (24sa, ~30 KB) tekrar istek | 867 ms → **10 ms** (`cached: true`) |
| Büyük pencere (10 yıl, ~3 MB) tekrar istek | 5047 ms → **140 ms** (`cached: true`) |
| 12 farklı pencere (cache miss) | 12/12 → 200 |
| 3'lü paralel istek × 5 tur | 15/15 → 200, hata yok |
| Uç durumlar (1900, 1969, gelecek, NaN, `to<from`, `limit=abc`) | Beklenen kodlar; 500 yok |
| Arayüz | 115 deprem çizildi, özet dolu, hata yok |

**Not:** 500'ler tekrar üretilemediği için teşhis, Local Explorer API ile KV değerinin ham byte'larını okuyarak yapıldı. Yerel KV (`.wrangler`) sıfırlanarak temiz başlangıç doğrulandı.

### Faz 3 — Veri Katmanları (2-3 gün)
Yapılacak: flights, fires, weather, outages provider'ları + ilgili Cesium render'ları + katman anahtarları.
**Kabul:** 4 katman bağımsız açılıp kapanıyor; her biri kendi TTL'iyle cache'leniyor; 4 katman açıkken FPS ≥ 30 (masaüstü).

### Faz 4 — AI Brifing + NL Sorgu (2 gün)
Yapılacak: `/api/briefing`, `/api/query`, BriefingPanel, QueryBar; Groq key `wrangler secret`.
**Kabul:** Brifing saatte 1 kez üretiliyor (cache doğrulanabilir), "son hafta 5+ deprem Japonya" sorgusu doğru filtre nesnesine dönüşüyor ve harita güncelleniyor.

### Faz 5 — Watchlist + PWA (1 gün)
Yapılacak: kural oluşturma UI, localStorage persist, Notification API, service worker + manifest.
**Kabul:** Kural kaydedilip sayfa yenilendiğinde duruyor; koşul sağlandığında tarayıcı bildirimi geliyor; site "Ana ekrana ekle" ile açılabiliyor.

### Faz 6 — Cila + Yayın (2 gün)
Yapılacak: loading/error state'leri, performans (entity clustering, LOD), erişilebilirlik, README, ekran görüntüleri.
**Kabul:** Lighthouse performance ≥ 85, tüm panellerde boş/hata durumu var, README'de kurulum+deploy adımları eksiksiz.

**Yayın bilgileri (canlı):**

| Bileşen | Adres |
|---|---|
| Arayüz (GitHub Pages) | https://emirhanozturk3329-coder.github.io/interactive-globe/ |
| API (Cloudflare Worker) | https://globe-api.globe-api.workers.dev |
| Kaynak kod | https://github.com/emirhanozturk3329-coder/interactive-globe |
| KV namespace id | `1aac1d70d4b043fea695d1005d3d316e` |

**Yayın sürecinde karşılaşılan ve çözülen sorunlar:**
1. **Cesium statik dosyaları** GitHub Actions'ta `postinstall` ile üretiliyor; `.gitignore`'da olduğu için repoda yok — bu doğru, CI üretiyor.
2. **`VITE_API_BASE`** GitHub repo variable olarak tanımlandı; build sırasında JS'e gömülüyor (doğrulandı: `var sXe="https://globe-api.globe-api.workers.dev"`).
3. **CelesTrak, Cloudflare IP'lerinden erişilemiyor** (25 sn timeout). Çözüm: `stations.txt` (tek istek) + UA başlığı + ISS için `wheretheiss.at` yedeği. Tiangong icin ucretsiz yedek bulunamadi; panel yalnizca erisilebilen uydulari listeliyor.
4. **İlk yükleme ~130 sn** (4.5 MB JS + Cesium). Sonraki yüklemeler tarayıcı cache'inden hızlı. Code-splitting Faz 6 cilasında yapılacak.

---

## 10. Riskler ve Önlemler

| Risk | Etki | Önlem |
|---|---|---|
| Kapsam şişmesi | Proje bitmez | Faz kapıları: her fazın kabul kriteri geçmeden sonrakine geçilmez |
| MapTiler kotası | Harita boş kalır | `VITE_IMAGERY` env ile OSM'e anında geçiş |
| OpenSky anonim limit | Uçuş katmanı boş | 10 s cache + "katman geçici kapalı" bilgisi |
| Groq limiti | Brifing gelmez | Saatlik cache + son başarılı brifingi göster |
| Cesium bundle boyutu | Yavaş ilk yük | Statik asset'leri CDN'den, `vite-plugin-cesium` |
| Entity sayısı (Starlink) | FPS düşer | Instanced point / yalnızca görünür bbox |
| USGS'e aşırı istek | Ban riski | Zaman yolculuğunda pencere başına tek istek + cache |

---

## 11. Alınan Kararlar (özet)

1. Backend yok → Cloudflare Workers + KV. Sunucu bakımı yok, maliyet 0.
2. LLM serbest metin üretmez → yalnızca doğrulanmış filtre nesnesi döner.
3. Tek `timeWindow` state → zaman yolculuğu tüm katmanlara bedava yayılır.
4. API key'ler yalnızca Worker secret'ında.
5. Önce çekirdek parite, sonra farklılaştırıcı özellikler.
6. **Arayüz iki dilli (TR + EN), kullanıcı canlı geçiş yapar.** Varsayılan dil tarayıcı diline göre; seçim `localStorage`'da saklanır.
7. **Harita altlığı çift kaynaklı:** MapTiler ana, OSM yedek. Arayüzden canlı geçiş; MapTiler `VITE_MAPTILER_KEY` yoksa veya kota hatası dönerse otomatik OSM'e düşer.
8. **Görsel dil: referans paleti** — koyu lacivert zemin + teal vurgu. Renkler tek bir tema dosyasında (CSS değişkenleri) tutulur, böylece sonradan değiştirilebilir.
9. **Proje adı: `interactive-globe`** (klasör + site başlığı).

### Çoklu dil (i18n) kuralları
- Tüm arayüz metinleri `locales/tr.json` ve `locales/en.json` dosyalarında; kod içine gömülü metin yok.
- Dil seçici üst çubukta (TR / EN) — sayfa yenilemeden değişir.
- Sayı/tarih/para biçimi `Intl` ile dile göre (ör. `1.234,56 ₺` / `$1,234.56`).
- **Veri kaynağından gelen içerik çevrilmez** (haber başlığı, deprem yeri adı kaynakta ne ise o gelir).
- AI brifingi ve doğal dil sorgu, seçili dilde cevap üretir (`/api/briefing?lang=tr`, `/api/query { lang }`).

---

## 12. Kararlar (kapandı)

- [x] **Harita altlığı:** MapTiler (ana) + OSM (yedek/seçenek), arayüzden canlı geçiş
- [x] **Görsel dil:** referans paleti (koyu lacivert + teal), tema dosyasından değiştirilebilir
- [x] **Dil:** TR + EN, canlı geçiş
- [x] **Proje adı:** `interactive-globe`
