# fig-01 — Sistem mimarisi (diyagram)

Bu klasördeki diğer dosyalar canlı siteden alınmış ekran görüntüleridir.
`fig-01` bir diyagram olduğu için PNG yerine burada tanımı tutuluyor;
tezde çizerken bu şemayı kullan.

```
┌──────────────────────────── KULLANICI TARAYICISI ────────────────────────────┐
│  Arayüz (statik dosyalar)  ──────────────► GitHub Pages                       │
│     React 19 + Vite 8 + CesiumJS 1.147 + Zustand + TanStack Query            │
│                                                                              │
│  fetch('/api/*')  ───────────────────────► Cloudflare Worker (globe-api)      │
└───────────────────────────────────┬──────────────────────────────────────────┘
                                    │
                    ┌───────────────▼────────────────┐
                    │  Cloudflare Worker  v0.6.0     │
                    │  • 13 rota (proxy + normalize) │
                    │  • KV önbellek (TTL + kota)    │
                    │  • Workers AI [ai] binding     │
                    │  • scheduled() — 10 dk cron    │
                    └───┬───────────┬────────────┬───┘
                        │           │            │
                  ┌─────▼─────┐ ┌───▼────┐  ┌────▼──────────┐
                  │ KV CACHE  │ │Workers │  │ Web Push      │
                  │ aylık     │ │  AI    │  │ (RFC 8291/92) │
                  │ pencere   │ │llama3.3│  └───────────────┘
                  └───────────┘ └────────┘
                        │
        ┌───────────────┴────────────────────────────────────────┐
        ▼               ▼               ▼            ▼           ▼
   USGS FDSN      CelesTrak        NASA EONET   Open-Meteo  Cloudflare
   (deprem)       (TLE→SGP4)       (yangın)     (hava)      Radar
        ▼               ▼                                        ▼
   Frankfurter     BBC RSS                              CoinPaprika
   (döviz)         (haber)                              (kripto)

   Engel: OpenSky / adsb.fi / adsb.lol / airplanes.live → 503 (erişilemiyor)
```

**Şekilde vurgulanacak üç ilke (tez metniyle uyumlu):**
1. **Arayüz hiçbir dış servise doğrudan gitmez** — tek çıkış kapısı Worker.
2. **Her dış çağrı KV önbelleğinden geçer** — TTL verinin değişim hızına göre.
3. **API anahtarı tarayıcıya sızmaz** — yalnızca Worker secret'ında (`.dev.vars` gitignore'da).
