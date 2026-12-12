# Şekiller — Kaynak ve Yeniden Üretim

Tüm ekran görüntüleri **canlı siteden** alınmıştır (kurgu/örnek veri yok):

**Kaynak:** https://emirhanozturk3329-coder.github.io/interactive-globe/
**Tarih:** 11 Aralık 2026 (masaüstü gece + Lighthouse, 12 Aralık'ta tema paletiyle
yenilendi), TR arayüz
**Tarayıcı:** Chrome (headless), 1600×1000 masaüstü / 390×844 mobil
**Veri:** API'den canlı — o an 46 deprem, 28 yangın, M5,2 en büyük

| Dosya | Ne gösteriyor | Tezde |
|---|---|---|
| `fig-01-mimari.md` | Sistem mimarisi diyagramı (metin şema) | Şekil 1 |
| `fig-02-harita.png` | Ana arayüz: 4 katman açık, Doğu Akdeniz görünümü, tüm paneller | Şekil 2 |
| `fig-03-detay.png` | Deprem detay kartı + seçili nokta + kamera uçuşu (Alaska) | Şekil 3 |
| `fig-04-zaman.png` | Zaman çubuğu: CANLI, 1970→2026, pencere ön ayarları | Şekil 4 |
| `fig-05-brifing.png` | Sağ panel üstü: AI brifing (4 madde) + izleme listesi | Şekil 5 |
| `fig-06-izleme.png` | Sağ panel altı: arka plan bildirimi, piyasa, uydular, haberler | Şekil 6 |
| `fig-07-tablo.png` | Masaüstü tablo görünümü (erişilebilirlik) | Şekil 7 |
| `fig-08-mobil-tablo.png` | Mobil 390×844: **veri önce** — tablo otomatik açıldı, 3B motor inmedi | Şekil 8 |
| `fig-09-mobil-harita.png` | Mobil: HARİTA dokunuşundan sonra 3B küre (tek dokunuş uzakta) | Şekil 9 |
| `fig-10-lighthouse-masaustu.png` | Lighthouse masaüstü: perf 85, a11y/BP/SEO 100 | Şekil 10 |
| `fig-11-lighthouse-mobil.png` | Lighthouse mobil: **100/100/100/100** | Şekil 11 |
| `fig-12-gunduz-harita.png` | **Gündüz teması** masaüstü: kâğıt zemin, petrol vurgu, küre koyu | Şekil 12 |
| `fig-13-gunduz-mobil-tablo.png` | Gündüz teması, mobil tablo görünümü | Şekil 13 |
| `fig-14-gunduz-mobil-harita.png` | Gündüz teması, mobil harita | Şekil 14 |
| `fig-15-gece-mobil-harita.png` | Gece teması (yeni palet), mobil harita | Şekil 15 |

> **Tema figürleri (12–15):** "arayüz aynı veri kümesini iki görsel modda sunar"
> iddiasını kanıtlar. İkisi de aynı build/aynı veri; yalnız `data-theme` farklı.
> Küre ve uzay zemininin **her iki temada da koyu** kaldığına dikkat: veri yüzeyi
> temadan bağımsız, yalnız arayüz kabuğu değişiyor.

> **Not:** `fig-08` ve `fig-09` birlikte "mobil veri önce mimarisi" iddiasını kanıtlar.
> Aynı cihazda ilk açılışta tablo, dokunuştan sonra harita geliyor.

> **Lighthouse figürleri (10–11)** rapor HTML'inden alındı. Masaüstü koşusunda perf
> 85 çıktı; aynı build art arda koşulduğunda 68 ve 78 de ölçüldü. Bu yüzden tezde
> **aralık** veriliyor, tek sayı iddia edilmiyor.

## Yeniden üretmek isterseniz

Script'ler oturum dışında tutuldu (temp klasöründe). Gerekirse:
1. Canlı siteyi aç, panelleri aç, katmanları işaretle.
2. Ekran görüntüsü al (1600×1000 masaüstü; mobil için viewport 390×844 + mobil UA).
3. Figürler bu klasöre `fig-XX-ad.png` biçiminde kaydedilir.

**Dikkat:** Görüntüler swiftshader (yazılımsal WebGL) ile alındı; bu yalnızca
görselleştirmeyi etkiler, **performans ölçümü için kullanılamaz**
(bkz. `apps/web/tests/lighthouse-notes.mjs`).
