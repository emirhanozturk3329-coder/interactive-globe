# Interactive Globe

3D dünya üzerinde canlı veri katmanları: depremler, uydular, yangınlar, hava durumu, internet kesintileri; yanında AI brifing, izleme listesi, piyasa ve haber panelleri. Tamamen ücretsiz altyapıyla çalışacak şekilde tasarlandı (Cloudflare Workers + KV + Workers AI + GitHub Pages).

**Canlı site:** https://emirhanozturk3329-coder.github.io/interactive-globe/
**API:** https://globe-api.globe-api.workers.dev

Ayrıntılı yol haritası: [`PLAN.md`](./PLAN.md)
**Kapsamlı proje dokümanı: [`PROJE_DOKUMANI.md`](./PROJE_DOKUMANI.md)**
Son oturumun devir dosyası: [`OTURUM_DEVRAN.md`](./OTURUM_DEVRAN.md)
Yayın (deploy) adımları: [`DEPLOY.md`](./DEPLOY.md)
Lisans: [MIT](./LICENSE)

## Durum

| Faz | İçerik | Durum |
| --- | --- | --- |
| 0 | İskelet (Vite + Cesium + Worker + i18n + tema) | ✅ tamam |
| 1 | Çekirdek: deprem, uydular, finans, haber | ✅ tamam |
| 2 | Zaman yolculuğu (1970 → bugün) | ✅ tamam |
| 2b | Deprem detay kartı (tıkla → ayrıntılar) | ✅ tamam |
| 2c | Render performansı (boşta çizim yok) | ✅ tamam |
| 2d | `/api/earthquakes` 500 hatası + cache düzeltmesi | ✅ tamam |
| 3 | Ek veri katmanları (uçuş, yangın, hava, kesinti) | ✅ yangın/hava/kesinti · ❌ uçuş |
| 4 | AI brifing (Workers AI) | ✅ tamam · doğal dil sorgu ❌ |
| 5 | İzleme listesi + PWA kurulabilirlik | ✅ tamam |
| 6 | Cila (erişilebilirlik, lisans, action sürümleri) | ✅ tamam |

## Klasörler

```
apps/web        React + TypeScript + Vite + CesiumJS (arayüz)
workers/api     Cloudflare Worker (API proxy + önbellek)
PLAN.md         Yol haritası ve kararlar
```

## Gereksinimler

- Node.js 20+ (bu projede 26 kullanıldı)
- npm 10+
- Git

## Kurulum

```bash
# 1) Arayüz bağımlılıkları
cd apps/web
npm install

# 2) API (Worker) bağımlılıkları
cd ../../workers/api
npm install
```

> **Not:** Harita altlıkları anahtarsız çalışır (OSM + Esri), `.env` gerekmez.
> İnternet kesintileri katmanı için `workers/api/.dev.vars` içine
> `CLOUDFLARE_RADAR_TOKEN=...` yazılır (gitignore'da). Yoksa yalnızca o katman
> 503 döner, diğerleri çalışır. AI brifingi anahtar istemez (`[ai]` binding).

## Geliştirme

İki terminal gerekir.

```bash
# Terminal 1 — Worker (port 8787)
cd workers/api
npm run dev

# Terminal 2 — Arayüz (port 5173)
cd apps/web
npm run dev
```

`http://localhost:5173` → Vite, `/api/*` isteklerini otomatik olarak `127.0.0.1:8787`'ye yönlendirir.

Kontrol: `http://localhost:5173/api/health` şuna benzer bir yanıt dönmeli:

```json
{"data":{"status":"ok","version":"0.6.0","environment":"development","cache":"kv"}}
```

## Test

```bash
# Arayüz: izleme listesi (15) + cihaz tespiti (9) + WCAG kontrast (13 çift)
cd apps/web
npm test
npm run lint      # oxlint

# API: 51 test (cache penceresi, brifing, radar, Web Push şifreleme, cron)
cd workers/api
npm test
```

## Ölçülen kalite

| Ölçüm | Sonuç |
|---|---|
| Lighthouse masaüstü | erişilebilirlik 100 · best practices 100 · SEO 100 · performans 68–85 (varyans) |
| Lighthouse mobil | erişilebilirlik 100 · best practices 100 · SEO 100 · **performans 100** |
| Mobil LCP | **1,0 s** (zayıf cihazda 3D motor hiç indirilmez) |
| WCAG kontrast | 13/13 çift AA (küçük metin eşiği 4,5:1) |
| Cesium statik varlık | 6,72 → **4,91 MB** (−%27) |

> Performans ölçümü GPU'lu Chrome ile yapılmalı. `--use-angle=swiftshader`
> (yazılımsal WebGL) TBT'yi ~26 kat şişirir — sitenin hatası değil, ölçüm
> artefaktı. Ayrıntı: `apps/web/tests/lighthouse-notes.mjs`

## Yayın (deploy)

### Worker

```bash
cd workers/api
npx wrangler login
npx wrangler kv namespace create CACHE     # çıkan id'yi wrangler.toml'a yaz
npx wrangler deploy
```

### Arayüz

```bash
cd apps/web
npm run build
```

`VITE_API_BASE` ve `VITE_MAPTILER_KEY` değerleri yayın ortamında tanımlanır. GitHub Pages yayını için `.github/workflows/deploy.yml` hazır.

## Mimari notlar

- Hiçbir API anahtarı arayüze gömülmez; dış servis çağrıları Worker üzerinden yapılır ve KV'de önbelleklenir.
- Tüm API yanıtları tek zarfla döner: `{ data, meta }`.
- Arayüz iki dilli (TR/EN), seçim `localStorage`'da saklanır.
- Renk paleti `apps/web/src/index.css` içindeki `@theme` bloğunda; görsel dili değiştirmek için tek yer.
