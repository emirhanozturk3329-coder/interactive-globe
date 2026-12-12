# Interactive Globe: 3B Küre Üzerinde Sunucusuz Canlı Veri Görselleştirme Platformu

> **DURUM: İSKELET.** Bu dosyada yalnızca başlıklar ve bölüm başına not maddeleri var.
> Metin yazımı kullanıcı onayıyla başlayacak. Not maddeleri **doğrulanmış** kaynaklardan
> (`PROJE_DOKUMANI.md`, repo, ölçümler) alınmıştır; uydurma metrik yoktur.
>
> **Doldurulacak alanlar `[[...]]` ile işaretlidir** (okul, danışman, tarih, öğrenci no).

---

## KAPAK

- [[Üniversite / Fakülte / Bölüm]]
- [[Bitirme Projesi / Tez başlığı]]
- [[Öğrenci adı — numara]]
- [[Danışman]]
- [[Teslim tarihi]]

## ONAY SAYFASI

- [[Jüri üyeleri ve imzalar]]

## ÖZET

- Problem: çok kaynaklı coğrafi verinin tek ekranda, zaman boyutlu ve erişilebilir sunumu
- Yöntem: CesiumJS tabanlı 3B küre + Cloudflare Workers/KV sunucusuz arka uç
- Bulgular: 9 veri katmanı/panel, 75 otomatik test, mobil Lighthouse 100, sıfır altyapı maliyeti
- Katkı: "uydurma veri yok" ilkesinin mimariye gömülmesi (brifing + 410 kararı)

## ABSTRACT

- Özetin İngilizcesi

## İÇİNDEKİLER

- [[Otomatik üretilecek — docx dönüştürücü başlıklardan üretir]]

## ŞEKİLLER DİZİNİ

| No | Şekil | Dosya |
|---|---|---|
| Şekil 1 | Sistem mimarisi (tarayıcı → Worker → KV → dış kaynaklar) | `figs/fig-01-mimari.md` |
| Şekil 2 | Ana arayüz: 3B küre + 5 katman + paneller | `figs/fig-02-harita.png` |
| Şekil 3 | Deprem detay kartı + kamera uçuşu | `figs/fig-03-detay.png` |
| Şekil 4 | Zaman yolculuğu çubuğu (1970 → bugün) | `figs/fig-04-zaman.png` |
| Şekil 5 | AI brifing paneli + izleme listesi | `figs/fig-05-brifing.png` |
| Şekil 6 | Arka plan bildirimi, piyasa, uydular, haberler | `figs/fig-06-izleme.png` |
| Şekil 7 | Masaüstü tablo görünümü (erişilebilirlik) | `figs/fig-07-tablo.png` |
| Şekil 8 | Mobil "veri önce": tablo otomatik açılıyor | `figs/fig-08-mobil-tablo.png` |
| Şekil 9 | Mobil: HARİTA dokunuşundan sonra 3B küre | `figs/fig-09-mobil-harita.png` |
| Şekil 10 | Lighthouse masaüstü raporu (perf 85, diğerleri 100) | `figs/fig-10-lighthouse-masaustu.png` |
| Şekil 11 | Lighthouse mobil raporu (100/100/100/100) | `figs/fig-11-lighthouse-mobil.png` |
| Şekil 12 | Gündüz teması: kâğıt zemin + petrol vurgu (küre koyu kalır) | `figs/fig-12-gunduz-harita.png` |
| Şekil 13 | Gündüz teması, mobil tablo görünümü | `figs/fig-13-gunduz-mobil-tablo.png` |
| Şekil 14 | Gündüz teması, mobil harita | `figs/fig-14-gunduz-mobil-harita.png` |
| Şekil 15 | Gece teması (yeni palet), mobil harita | `figs/fig-15-gece-mobil-harita.png` |

## TABLOLAR DİZİNİ

| No | Tablo |
|---|---|
| Tablo 1 | Kullanılan veri kaynakları ve önbellek süreleri |
| Tablo 2 | Elenen veri kaynakları ve gerekçeleri |
| Tablo 3 | API uç noktaları |
| Tablo 4 | Deprem magnitüd eşiğinin pencereyle ölçeklenmesi |
| Tablo 5 | Tasarım kararları ve gerekçeleri |
| Tablo 6 | Test envanteri (dosya → test sayısı → kapsam) |
| Tablo 7 | Lighthouse sonuçları (masaüstü/mobil) |
| Tablo 8 | Önbellek öncesi/sonrası yanıt süreleri |
| Tablo 9 | Karşılaşılan hatalar ve kök nedenleri |

## KISALTMALAR

- API, CDN, CLS, FCP, FPS, FaaS, JSON, KV, LCP, LLM, PWA, SGP4, TBT, TLE, TTL, WGS84, WCAG

---

# 1. GİRİŞ

## 1.1 Problem Tanımı

- Deprem, yangın, hava, internet kesintisi, uydu konumu verileri ayrı ayrı sitelerde dağınık
- Mevcut harita siteleri çoğunlukla **veriyi gösterir**, **veriden sonuç çıkarmaz**
- Zaman boyutu genellikle yok: "şu an" gösterilir, geçmişe gidilemez
- Mobil/zayıf cihaz + ekran okuyucu kullanıcıları çoğu 3B haritada dışlanıyor
- [[Literatürde bu boşluğu destekleyen 2-3 kaynak eklenmeli — kullanıcı sağlayacak]]

## 1.2 Amaç ve Kapsam

- Amaç: tek platformda, zaman ekseninde gezilebilen, çok katmanlı, erişilebilir 3B veri görselleştirme
- Kapsam içi: 6 harita katmanı + piyasa/haber/brifing/izleme listesi panelleri + PWA
- Kapsam dışı (bilinçli): kullanıcı hesabı, veri yükleme, olay korelasyon motoru, rehberli tur

## 1.3 Katkılar

- Katkı 1: **Tamamen ücretsiz** (0 TL/ay) uçtan uca mimari — GitHub Pages + Workers + KV + Workers AI
- Katkı 2: **Zaman yolculuğu** ve pencereyle ölçeklenen magnitüd eşiği (gizli veri kesme yok)
- Katkı 3: **"Uydurma yok" ilkesi**: brifing yalnızca gerçek özetten üretilir; serbest sorgu uç noktası 410 döner
- Katkı 4: **Mobil "veri önce" mimarisi**: zayıf cihazda 3B motor hiç indirilmez, tablo görünümü açılır
- Katkı 5: **Arka plan bildirimi** (Web Push + 10 dk cron) — tarayıcı kapalıyken çalışır

## 1.4 Tez Organizasyonu

- Bölüm 2: kuramsal temeller ve ilgili çalışmalar
- Bölüm 3: yöntem (gereksinimler, mimari, tasarım kararları)
- Bölüm 4: gerçekleme
- Bölüm 5: bulgular, ölçümler, tartışma
- Bölüm 6: sonuç ve öneriler

---

# 2. KURAMSAL TEMELLER VE İLGİLİ ÇALIŞMALAR

## 2.1 Coğrafi Veri Görselleştirme ve 3B Küreler

- 2B harita vs 3B küre: küre, küresel ölçekte yön/komşuluk algısını korur
- WGS84 elipsoidi, ECEF koordinatları, kartografik projeksiyon sorunu
- Varlık (entity) tabanlı sahne grafiği yaklaşımı (CesiumJS)
- [[Kaynak: CesiumJS dokümantasyonu, WGS84/ECEF referansı]]

## 2.2 Sunucusuz Mimari (FaaS) ve Edge Bilişim

- Sunucu yönetimi yok, olay güdümlü çalışma, istek başına izole yürütme ortamı
- **Önemli kısıt:** yanıt döndükten sonra isolate kapanabilir → yan etkiler `waitUntil` ile devredilmeli
  (bu projede gerçek bir hataya yol açtı, bkz. Bölüm 5.4)
- Edge önbellek (KV): düşük gecikme, TTL tabanlı tazelik, **yazma kotası** kısıtı
- [[Kaynak: Cloudflare Workers/KV resmi dokümantasyonu]]

## 2.3 Önbellekleme Stratejileri

- TTL seçimi = verinin değişim hızı (deprem 5 dk, arşiv 7 gün, TLE 1 saat)
- Negatif önbellekleme tuzağı: geçici hata cache'e yazılırsa hata süresini uzatır
- Kota koruması: yazma sayısını sınırlamak için aylık pencere yaklaşımı
- [[Kaynak: cache-aside deseni]]

## 2.4 LLM Tabanlı Özetleme ve Halüsinasyon

- Halüsinasyon tanımı ve veri gazeteciliğindeki riski
- Azaltma yaklaşımları: yalnızca sağlanan bağlamı kullanma talimatı, düşük sıcaklık, çıktı temizleme
- Bu projedeki radikal karar: serbest doğal dil sorgusu **sunulmuyor** (410)
- [[Kaynak: LLM halüsinasyon literatürü — 2 kaynak eklenmeli]]

## 2.5 Web Push ve Arka Plan Bildirimi

- Neden polling yetersiz: tarayıcı kapalıyken çalışmaz, pil tüketir
- Web Push protokol yığını: VAPID (RFC 8292), mesaj şifreleme (RFC 8291/8188)
- Service worker yaşam döngüsü, push event, `showNotification`
- [[Kaynak: RFC 8291, RFC 8188, RFC 8292]]

## 2.6 Erişilebilirlik (WCAG 2.1 AA)

- Algılanabilir / kullanılabilir / anlaşılabilir / sağlam ilkeleri
- 3B canvas içeriğinin ekran okuyucuya kapalı olması → eşdeğer HTML tablo zorunluluğu
- Kontrast eşiği: normal metin 4,5:1, büyük metin 3:1; **alfa kompozisyonu** hesaba katılmalı
- [[Kaynak: WCAG 2.1]]

## 2.7 İlgili Çalışmalar / Benzer Platformlar

- Referans alınan "interactive map" tarzı siteler: veri görüntüleyici, zaman boyutu yok
- USGS Earthquake Map, NASA EONET, Cloudflare Radar, Flightradar24 — tek amaçlı
- Fark: bu proje çok kaynaklı + zaman boyutlu + erişilebilir + sıfır maliyet
- [[Karşılaştırma tablosu: platform × katman sayısı × zaman boyutu × erişilebilirlik × maliyet]]

---

# 3. YÖNTEM (SİSTEM TASARIMI)

## 3.1 Gereksinim Analizi

**Fonksiyonel**
- F1: 3B dünya üzerinde 6 veri katmanı bağımsız açılıp kapanabilmeli
- F2: 1970 → bugün arasında zaman gezintisi; pencere 24sa/7g/30g/1y
- F3: bir olaya tıklanınca detay kartı + kamera uçuşu
- F4: AI brifing (TR/EN) yalnızca gerçek veriden
- F5: bölge + eşik kuralı tanımlama, arka planda bildirim
- F6: ekran okuyucu için eşdeğer tablo görünümü

**Fonksiyonel olmayan**
- N1: aylık altyapı maliyeti 0 TL (ücretsiz katman sınırları içinde)
- N2: mobil Lighthouse performans ≥ 90 (ulaşılan: 100)
- N3: WCAG 2.1 AA (ulaşılan: a11y 100)
- N4: API anahtarı tarayıcıya sızmamalı
- N5: hata durumunda kullanıcıya gerçek sebep gösterilmeli

## 3.2 Genel Mimari

- Üç katman: statik arayüz (GitHub Pages) → sunucusuz API (Cloudflare Worker) → dış kaynaklar
- KV önbellek tüm dış çağrıların önünde
- Tek zarflı yanıt: `{ data, meta }`; hata: `{ error: { message, path, kind } }`
- [[Şekil 1 çizilecek — mevcut ASCII diyagramdan]]

## 3.3 Veri Kaynakları ve Seçim Ölçütleri

- Ölçüt 1: anahtarsız erişim (kayıt/kredi kartı yok)
- Ölçüt 2: Cloudflare edge'inden erişilebilirlik (uçuş kaynakları bu testte elendi)
- Ölçüt 3: lisans/atıf yükümlülüğünün karşılanabilirliği (Sentinel-2 = CC BY-NC-SA 4.0)
- Tablo 1: kullanılan kaynaklar + TTL
- Tablo 2: elenen kaynaklar + gerekçe (MapTiler 403, CARTO placeholder, CoinGecko TLS, GNews kota)

## 3.4 API Sözleşmesi ve Önbellek Katmanı

- 13 rota (Tablo 3); hepsi tek zarf
- Deprem eşiği pencereyle ölçeklenir (Tablo 4) — USGS 20.000 olay sınırı nedeniyle
- Önbellek: canlı 5 dk / son 7 gün 1 sa / arşiv 7 gün; TLE 1 sa; brifing 30 dk
- KV kota koruması: aylık pencere + yazma bütçesi

## 3.5 Durum Yönetimi (Arayüz)

- Tek Zustand store: `timeWindow`, `layers`, `selected`, `basemap`, `view`
- Tek `timeWindow` sayesinde zaman yolculuğu tüm katmanlara tek noktadan yayılır
- `watchlistStore` ayrı: kalıcı (localStorage), saf değerlendirme fonksiyonu

## 3.6 Tasarım Kararları

- Tablo 5: karar → alternatif → gerekçe (Cesium, Workers+KV, API anahtarsız, tek store…)
- [[Her karara 1 cümle gerekçe; ADR formatı önerilir]]

---

# 4. GERÇEKLEME

## 4.1 Geliştirme Ortamı ve Araçlar

- Node.js 26, npm 11, TypeScript 7 (arayüz) / 5.7 (worker), Vite 8, React 19
- CesiumJS 1.147, Zustand 5.1, TanStack Query 5.108, i18next 27.2
- satellite.js 6.0.2 (7.x WASM + top-level await nedeniyle derlenmiyor)
- Tailwind CSS 4.3 (tema `@theme` bloğunda)
- Ölçek: 6.935 satır TS/TSX, 65 kaynak dosya, 66 commit (11 Aralık itibarıyla)

## 4.2 3B Küre ve Katmanlar

- 4 altlık: OSM (varsayılan), Esri uydu, Sentinel-2 cloudless 2024, Esri koyu + etiket
- Atıf: Cesium kendi kredi DOM'unu temizlediği için `BASEMAP_ATTRIBUTION` sabitinden yazılıyor
- İşaretçiler: canvas ile üretilen dairesel billboard'lar (Cesium `point` yerine)
- Derinlik testi: `CLAMP_TO_GROUND` + `depthTestAgainstTerrain` → noktalar yüzeye sabit
- Katmanlar: deprem, uydu (ISS), yangın, hava, kesinti, (uçuş: erişilemiyor)
- `requestRenderMode`: yalnızca değişimde çizim → fan/CPU dostu

## 4.3 Zaman Yolculuğu

- Scrubber 1970 → bugün, günlük adım; CANLI/GEÇMİŞ rozeti
- Uydular geçmiş modda gizlenir (TLE epoch'u bugüne ait)
- Pencere değişince özet/harita/seçim otomatik güncellenir

## 4.4 AI Brifing

- Cloudflare Workers AI, `@cf/meta/llama-3.3-70b-instruct-fp8-fast`, `[ai]` binding
- `buildSnapshot()`: ham kayıt değil **istatistik** (sayı, kova, en büyük, ortalama derinlik)
- Sistem istemi: "verilmeyen sayı/olay/tahmin uydurma, veri yoksa o konuda yorum yapma"
- Çıktı temizleme, 320 token sınırı, `temperature 0.3`
- Boş veride satır yazılmaması 13 testle doğrulanıyor
- `/api/query` → 410 + gerekçe + alternatif (`/api/briefing`)

## 4.5 İzleme Listesi, Web Push ve Cron

- Kural: bölge bbox + minmag; saf değerlendirme (15 test)
- Web Push sıfır bağımlılıkla: RFC 8291 HKDF + AES-128-GCM, RFC 8292 ES256 VAPID
- Abonelikler tek KV anahtarında; 404/410 → abonelik silinir
- Cron 10 dk; hata durumunda durum ilerlemez (idempotentlik)
- KV maliyeti: ~144 yazma/gün (1.000/gün limitinin %14'ü)

## 4.6 PWA ve Mobil "Veri Önce" Mimarisi

- Manifest + service worker; `/api/*` önbelleklenmez
- `lib/device.ts` zayıf cihaz tespiti (saf, 9 test) → 3B motor hiç indirilmez, tablo açılır
- 3B tek dokunuş uzakta (HARİTA düğmesi)

## 4.7 Erişilebilirlik

- Tablo görünümü (`TablePanel.tsx`): her katman için HTML tablo + "Haritada göster"
- Odak halkaları, başlık hiyerarşisi (h1/h2), ARIA etiketleri
- Kontrast: **34 çift** (17 çift × 2 tema), alfa kompozisyonlu hesaplama (test)
- **İki tema (gece/gündüz)**: aynı arayüz, iki palet. Palet değerleri `index.css`'te
  tek kaynakta; `tests/contrast.mjs` CSS'i okuyup her iki temayı ayrı sınar
  (34/34 AA). Palet üç turda ölçümle düzeltildi — ilk taslakta 8 çift eşiğin
  altında kalıyordu; hiçbiri gözle değil, hesapla bulundu.
- **Veri rengi / metin ayrımı**: haritadaki renk kodlaması (deprem ölçeği, yangın,
  sıcaklık) iki temada **birebir aynı** kalır; yalnız arayüzde *metin* olarak
  kullanıldıkları yerlerde temaya duyarlı token kullanılır. Magnitüd rozetinin
  metin rengi zeminden türetilir (siyah/beyaz), böylece iki temada da okunur.
- **Harita üstü katman**: atıf satırı (lisans zorunluluğu) yarı saydam zemin çipi
  taşır; dört altlık × iki temada okunur (zeminsizken gece+sokak altlığında
  2,54:1'e düşüyordu).
- `color-scheme` iki temada da yerel form kontrollerini (select açılır listesi,
  kaydırma çubuğu) doğru renge alır; cascade testi ile kilitli.
- **axe-core denetimi** (canlı site, gündüz teması, WCAG 2.1 A/AA): **0 ihlal**.
  Lighthouse erişilebilirlik iki temada da **100**.

## 4.8 Performans Optimizasyonları

- `React.lazy` + `Suspense`: Cesium ayrı chunk (iskelet hemen çizilir)
- `lib/camera.ts` Cesium'dan ayrıldı (paneller Cesium import etmez)
- Named import ile tree-shaking (`import * as Cesium` yerine)
- `manualChunks` kaldırıldı (preload Cesium'u önden çekiyordu)
- Cesium statik varlık budaması: 6,72 → **4,91 MB** (−%27). IAU2006_XYS geri
  eklendi (1,76 MB): budanınca Cesium çalışma anında 404 alıyor ve konsola hata
  yazıyordu (Lighthouse best-practices 96). Dosyalar tembel iner, ilk yükleme etkilenmez.
- **Tema geçişinin maliyeti yok denecek kadar az**: palet CSS değişkeniyle tanımlı,
  tema değişimi yalnız `<html data-theme>` özniteliğini yazar — **JS ile renk hesabı,
  yeniden render, yeni indirme yok**. İlk boyamada yanlış tema görünmemesi için
  `index.html`'de ~10 satırlık bir ön-betik `localStorage`'ı okur (FOUC önlemi).

---

# 5. BULGULAR VE TARTIŞMA

## 5.1 Test Stratejisi

- 75 test: 51 worker + 24 web (+ **34 kontrast çifti** = 17 çift × 2 tema)
- Saf fonksiyon ayrımı test edilebilirliği getirdi: `cache-window`, `watch-rules`, `watchlist`, `device`
- Tablo 6: test envanteri
- [[Test çalıştırma çıktısı ekran görüntüsü / log eklenebilir]]

## 5.2 Lighthouse Sonuçları

- Tablo 7: masaüstü perf **68–85 (ölçüm varyansı)** / a11y 100 / BP 100 / SEO 100; mobil **100/100/100/100**, LCP 1,0 s
- **Tartışma:** Masaüstünde Cesium chunk'ı (4,2 MB) indirilir → perf düşük ve CPU'ya duyarlı (68/78/85). Mobilde hiç indirilmez → 100
- **Ölçüm geçerliliği:** SwiftShader TBT'yi 9.590 ms'ye şişirdi; GPU'lu Chrome'da 250–430 ms → ölçüm artefaktı
- **Dürüstlük notu:** masaüstü perf için tek sayı değil aralık verilmeli; ölçüm tekrarlanabilir değil

## 5.3 Yükleme, Render ve Önbellek Ölçümleri

- İlk boya 27 sn → 2,2 sn (Fast 3G); önden inen JS 1,47 MB → 104 KB
- Render: boşta 60 FPS → 0,2 FPS (uydular kapalı), uydular açık 7,4 FPS
- Tablo 8: önbellek etkisi (867 ms → 10 ms; 5047 ms → 140 ms; TLE 68 sn → 0,4 sn)

## 5.4 Karşılaşılan Hatalar ve Kök Neden Analizi

- Tablo 9 — dokuz vaka, her biri: belirti → kök neden → düzeltme → kanıt
- Öne çıkanlar:
  - KV'de 4094 byte'ta kesilen kayıt → `waitUntil` ile çözüldü (ateşle-unut yazma)
  - Negatif önbellek: boş TLE 1 saat cache'lendi → `isValid` doğrulayıcı
  - Cross-request promise: Cloudflare yasaklıyor → in-flight dedupe kaldırıldı
  - Cesium `renderError`: tek karo hatası tüm çizimi durduruyordu
  - `requestRenderMode` + `flyTo` çakışması: uçuş boyunca mod kapatıldı
  - Gizli panel `-translate-x-full` düzenden çıkmıyor → `-ml-52/-mr-64`
- [[Her vaka için tezde 1 paragraf; kod diff'i ek olarak verilebilir]]

## 5.5 Sınırlar (Dürüstlük İlkesi)

- Uçuş katmanı: 4 kaynak + 4 proxy denendi, hepsi Cloudflare ağından engelli → `503` + "ERİŞİLEMİYOR"
- Radar kesinti işaretçileri ülke merkezinde (API koordinat vermiyor)
- Tiangong aralıklı (CelesTrak 522); TLE ilk isteği 60-70 sn
- Sentinel-2 mozaiği z13'te bitiyor
- Doğal dil sorgu sunulmuyor (410) — kapsam kararı, eksiklik değil

## 5.6 Tehditler ve Geçerlilik

- İç geçerlilik: headless ölçümler gerçek kullanıcıyı tam yansıtmaz
- Dış geçerlilik: tek geliştirici, tek coğrafya (Türkiye), 11 günlük geliştirme
- Güvenilirlik: ücretsiz katman kotaları (KV 1.000 yazma/gün, Workers 100k istek/gün)
- Yapı geçerliliği: Lighthouse skoru tek başına kalite göstergesi değil; testler + elle doğrulama ile birlikte

---

# 6. SONUÇ VE ÖNERİLER

## 6.1 Sonuç

- Hedeflenen 6 fazın tamamı teslim edildi; platform canlıda
- Ücretsiz altyapı ile üretim kalitesinde çıktı mümkün (maliyet 0 TL)
- "Uydurma veri yok" ilkesi teknik olarak uygulanabilir (brifing + 410 kararı)

## 6.2 Gelecek Çalışmalar

- Uçuş katmanı: engel kalkarsa `FLIGHTS_ENABLED = true` (kod hazır)
- Tiangong için ücretsiz yedek TLE kaynağı
- Radar için koordinat çözünürlüğü (ASN → şehir eşlemesi)
- Zamanlanmış ön-ısıtma ile TLE ilk istek gecikmesinin giderilmesi
- Çok kullanıcılı senaryo: kural paylaşımı (hesap sistemi gerektirir, kapsam dışıydı)
- [[Kullanıcı testi (SUS/UEQ) eklenebilir — şu an yok]]

# KAYNAKLAR

- [[IEEE/APA biçiminde; en az: CesiumJS, Cloudflare Workers/KV/AI, USGS FDSN, NASA EONET,
  Open-Meteo, Cloudflare Radar, RFC 8291/8188/8292, WCAG 2.1, satellite.js/SGP4]]
- **Not:** kaynakça henüz toplanmadı; yazım aşamasında doldurulacak.

# EKLER

- Ek A: API uç noktaları ve örnek yanıtlar
- Ek B: Veri kaynakları ve lisanslar
- Ek C: Test envanteri ve çalıştırma komutları
- Ek D: Ekran görüntüleri
- Ek E: Kod ölçüleri (6.935 satır, 65 dosya) ve commit özeti

---

## YAZIM NOTLARI (tez metnine girmez)

1. Tüm sayılar `PROJE_DOKUMANI.md` (11 Aralık 2026 sürümü) ve repo ölçümlerinden alınmalı.
2. Ölçülmemiş hiçbir değer (FPS, GPU %, mm²) yazılmayacak — AGENTS.md kuralı.
3. Üniversite şablonu gelirse başlık numaralandırması ve kenar boşlukları ona uyarlanacak.
4. `[[...]]` işaretli alanlar kullanıcı girdisi bekliyor.
