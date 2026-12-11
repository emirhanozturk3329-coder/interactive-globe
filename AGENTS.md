# AGENTS.md — interactive-globe

> Bu dosya OpenCode tarafından **otomatik** okunur. Amacı tek şey: her yeni oturumun
> doğru yerden başlamasını garanti etmek.

## ⚠️ İLK İŞ — istisnasız

**`OTURUM_DEVRAN.md` dosyasını oku.** Durum, kararlar, tuzaklar, sıradaki iş orada.
Sonra:

```powershell
git log --oneline -3
git status --short --branch          # dal: main, temiz, origin/main ile senkron
```

Ardından `TEZ.md` başlıklarına bak (tez nerede kaldı) ve
`https://globe-api.globe-api.workers.dev/api/health` → `0.6.0` olduğunu doğrula.
Sonra kullanıcıya **tek soru** sor: tez yazımı mı, kod/arayüz isteği mi?

## Proje

3B küre üzerinde canlı veri katmanları (deprem, uydu, yangın, hava, internet kesintisi,
piyasa, haber) + AI brifing + izleme listesi + Web Push arka plan bildirimi +
erişilebilir tablo görünümü. Tamamen ücretsiz altyapı (GitHub Pages + Cloudflare
Workers/KV/AI). Canlı: https://emirhanozturk3329-coder.github.io/interactive-globe/

## Doküman haritası

| Dosya | Ne için |
|---|---|
| `OTURUM_DEVRAN.md` | **Önce bu.** Durum + tuzaklar + sıradaki iş (her oturumda okunur) |
| `OTURUM_KAYDI.md` | **"Neden böyle?"** sorusunun cevabı: oturumun hikâyesi, alınan kararların gerekçesi, yanlış yollar, kullanıcının birebir sözleri. Konuşma geçmişi devredilmez — devredilen şey bu dosyadır |
| `TEZ.md` / `TEZ.docx` | Bitirme tezi iskeleti (metin yazımı kullanıcı onayı bekliyor) |
| `PROJE_DOKUMANI.md` | Tam teknik kayıt (18 bölüm) |
| `PLAN.md` | Tarihsel plan kaydı (güncel durum değil) |
| `DEPLOY.md` | Yayın rehberi |
| `figs/README.md` | Şekillerin kaynağı ve yeniden üretimi |

> **Bir davranışın gerekçesini merak edersen** (neden aralık veriliyor, neden IAU geri
> eklendi, neden `AGENTS.md` var) → `OTURUM_KAYDI.md` §4. **Tahmin etme, oku.**

## Kurallar

1. **Uydurma metrik yok.** Ölçülmemiş hiçbir sayı (FPS, GPU %, mm²) yazılmaz.
   Ölçüm dalgalıysa tek sayı değil **aralık** verilir.
2. **Kod değişikliğinden önce sor.** Planı sun, onay al, sonra uygula.
3. **Tez metni yazımı** ancak kullanıcı açıkça "başla" derse başlar.
4. **Her işlemden sonra site linki** verilir.
5. **Sadelik:** istenmeyen özellik, soyutlama veya refactor eklenmez.
6. Bu depo **PCB_Projem ile karıştırılmaz** (ayrı depo, YOLO eğitimi).
7. **Oturum sonunda devran güncellenir:** `OTURUM_DEVRAN.md` (durum, yeni tuzaklar,
   değişen sayılar) **ve** `OTURUM_KAYDI.md` (bu oturumda ne istendi, ne karar verildi,
   nerede yanlış yola girildi). Güncellenmeyen devir dosyası bir sonraki oturumu yanıltır.

## Doğrulama komutları

```powershell
cd workers/api; npm run typecheck; npm test   # 51 test
cd apps/web;    npm run build;     npm test   # build içinde tsc -b; 24 test + 13 kontrast
```

> `apps/web`'de `npm run typecheck` **yoktur** — tip kontrolü `build` içindedir.
> Yayın sonrası **canlıda** doğrula, "push ettim" ile yetinme.
