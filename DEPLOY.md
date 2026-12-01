# Yayın Rehberi (Deploy)

Bu dosya, projeyi internete açma adımlarını içerir. Hedef: **site senin bilgisayarın kapalıyken de çalışsın.**

Mimari:
```
Kullanıcı tarayıcısı
   │
   ├── Arayüz (statik dosyalar)  →  GitHub Pages      (ücretsiz, sınırsız trafik)
   └── /api/* istekleri          →  Cloudflare Worker (ücretsiz, 100.000 istek/gün)
                                        └── KV önbellek (ücretsiz, 1 GB)
```

---

## 0. Gereksinimler

| Hesap | Nereden | Ücret | Kart? |
|---|---|---|---|
| GitHub | github.com/signup | Ücretsiz | ❌ |
| Cloudflare | dash.cloudflare.com/sign-up | Ücretsiz | ❌ |

Her ikisi de e-posta + parola ile açılır, telefon/kart istemez.

---

## 1. Cloudflare (API tarafı)

### 1.1 Hesap aç
1. https://dash.cloudflare.com/sign-up adresini aç
2. E-posta + parola gir, "Sign up" (kayıt ol) bas
3. E-postana gelen doğrulama bağlantısına tıkla
4. Panele (dashboard) gir

> **Not:** Cloudflare senden "bir site ekle" isteyebilir. **Atla** (skip) — sadece Workers kullanacağız, alan adı (domain) gerekmiyor.

### 1.2 Giriş yap (terminalden)
```powershell
cd C:\Users\Emirhan\Desktop\interactive-globe\workers\api
npx wrangler login
```
- Tarayıcı açılır → "Allow" (izin ver) bas
- Terminalde `Successfully logged in` yazarsa tamam

### 1.3 KV önbellek oluştur
```powershell
npx wrangler kv namespace create CACHE
```
Çıktıdaki `id = "abc123..."` değerini `workers/api/wrangler.toml` içindeki
`REPLACE_WITH_KV_NAMESPACE_ID` yerine yaz.

### 1.4 Yayına al
```powershell
npx wrangler deploy
```
Çıktıda şu satır çıkar — **bunu kaydet:**
```
https://globe-api.<hesap-adın>.workers.dev
```

### 1.5 Doğrula
Tarayıcıda aç: `https://globe-api.<hesap-adın>.workers.dev/api/health`

Beklenen:
```json
{"data":{"status":"ok","version":"0.2.0","environment":"development","cache":"kv"}}
```

---

## 2. GitHub (arayüz tarafı)

### 2.1 Hesap aç
1. https://github.com/signup adresini aç
2. E-posta, parola, kullanıcı adı (username) gir
3. E-postana gelen kodu gir
4. E-posta doğrulamasını tamamla

### 2.2 Repo oluştur
1. github.com → sağ üstteki **+** → **New repository**
2. Repository name: `interactive-globe`
3. **Public** (herkese açık) seç — Pages ücretsiz planda public repo ister
4. **README/gitignore/lisans EKLEME** (boş repo olsun)
5. **Create repository**

### 2.3 Kodu gönder
```powershell
cd C:\Users\Emirhan\Desktop\interactive-globe
git remote add origin https://github.com/<kullanıcı-adın>/interactive-globe.git
git push -u origin main
```
İlk push'ta tarayıcı açılıp GitHub'a giriş isteyebilir — onayla.

### 2.4 Pages'i aç
1. Repo → **Settings** (Ayarlar)
2. Sol menüden **Pages**
3. **Source** (Kaynak): **GitHub Actions** seç
4. Kaydet

### 2.5 API adresini tanımla
1. Repo → **Settings** → **Secrets and variables** → **Actions**
2. **Variables** sekmesi → **New repository variable**
3. Name: `VITE_API_BASE`
4. Value: `https://globe-api.<hesap-adın>.workers.dev`  ← 1.4'te aldığın adres
5. **Add variable**

### 2.6 Yayını tetikle
```powershell
cd C:\Users\Emirhan\Desktop\interactive-globe
git commit --allow-empty -m "chore: deploy tetikle"
git push
```
Ya da: repo → **Actions** → "Deploy web to GitHub Pages" → **Run workflow**

2-3 dakika sonra site hazır:
```
https://<kullanıcı-adın>.github.io/interactive-globe/
```

---

## 3. Doğrulama listesi

- [ ] `https://globe-api.<hesap>.workers.dev/api/health` → 200, `status: ok`
- [ ] `https://globe-api.<hesap>.workers.dev/api/earthquakes` → 200, veri dolu
- [ ] `https://<kullanıcı>.github.io/interactive-globe/` → 3D dünya açılıyor
- [ ] Deprem noktaları görünüyor (API bağlı demektir)
- [ ] Tarayıcıda `F12` → **Network** (Ağ) → `/api/earthquakes` isteği **200**
- [ ] Telefonda da açılıyor

---

## 4. Sorun giderme

| Belirti | Sebep | Çözüm |
|---|---|---|
| Site açılıyor ama dünya siyah | Cesium dosyaları yüklenmemiş | Actions logunda `copy-cesium` adımına bak; `postinstall` çalışmamışsa `npm ci` adımını kontrol et |
| Deprem yok, konsolda `404 /api/...` | `VITE_API_BASE` tanımsız | 2.5'i yap, sonra yeni commit at (env değişikliği yeni build ister) |
| Konsolda `CORS` hatası | Worker'da CORS başlığı yok | `workers/api/src/http.ts` → `Access-Control-Allow-Origin: *` olmalı |
| Actions "Pages not enabled" | Pages kaynağı seçilmemiş | 2.4'ü yap |
| Actions build hatası `tsc` | Tip hatası | Yerelde `npm run build` çalıştır, hatayı düzelt |
| `wrangler deploy` "not authenticated" | Giriş yapılmamış | `npx wrangler login` |
| Worker 500 dönüyor | KV id yanlış | `wrangler.toml` içindeki id'yi kontrol et |

---

## 5. Güncelleme akışı (yayından sonra)

Kod değişikliğinden sonra:
```powershell
git add -A
git commit -m "feat: yeni özellik"
git push
```
- Arayüz değiştiyse → GitHub Actions otomatik build + yayın (2-3 dk)
- API değiştiyse → `cd workers/api; npx wrangler deploy` (elle, ~15 sn)

> İleride Worker'ı da otomatikleştirmek istersek: Cloudflare API token oluşturup
> GitHub Secrets'a ekleriz ve `.github/workflows/deploy-api.yml` yazarız.

---

## 6. Maliyet

| Kalem | Limit | Aylık |
|---|---|---|
| GitHub Pages | 100 GB trafik/ay, sınırsız site | 0 ₺ |
| Cloudflare Workers | 100.000 istek/gün | 0 ₺ |
| Cloudflare KV | 100.000 okuma/gün, 1.000 yazma/gün | 0 ₺ |
| Veri kaynakları (USGS, CelesTrak, Frankfurter, BBC RSS, CoinPaprika, Esri/CARTO/OSM) | Anahtarsız | 0 ₺ |
| **Toplam** | | **0 ₺** |

> **Dikkat:** KV'nin ücretsiz planında **günlük 1.000 yazma** sınırı var. Bizim cache
> mantığımız (TTL + in-flight dedupe) sayesinde normal trafikte bu sınıra yaklaşılmaz.
> Trafik çok artarsa yazma yerine okuma ağırlıklı çalışacak şekilde TTL'ler artırılır.
