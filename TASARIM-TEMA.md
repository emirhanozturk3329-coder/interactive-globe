# TASARIM — Gece / Gündüz Teması (Grafit+Kemik ↔ Kâğıt)

> Durum: **onaylandı** (kullanıcı, 12 Aralık 2026). Varsayılan **gece**.
> Bu doküman `OTURUM_DEVRAN.md`'deki "arayüz jenerik" itirazına cevaptır.
> Uygulama planı: `writing-plans` ile ayrı üretilir.

---

## 1. Neden bu iş var

Kullanıcının sözü: *"şu anki arayüz çok basit ve sıradan geliyor, bütün yapay zekâların
hemen hemen aynı şekilde yaptığı bir arayüz"*. Sorun bozukluk değil, **kimliksizlik**.

Üç yön denendi (kartograf defteri / sismograf konsolu / yayın masası), altı palet
karşılaştırıldı. Kullanıcı ikisini birlikte istedi:

- **Gece: Grafit + Kemik** — siyah zemin, kâğıt beyazı vurgu, kiremit ikincil
- **Gündüz: Kâğıt** — kırık beyaz zemin, petrol mavisi vurgu, kiremit ikincil

Bunlar **iki ayrı tema değil**, aynı tasarım dilinin iki ışığı. Tipografi, ızgara,
1 px kıl çizgi, mono rakamlar, köşe braketleri ikisinde de aynı.

## 2. Amaç / kapsam dışı

**Amaç**
- Tek bir `data-theme` anahtarıyla iki palet arasında geçiş
- Varsayılan **gece**; seçim `localStorage`'da kalıcı, ilk kare doğru tema
- İki temada da WCAG AA kontrast (küçük metin, 4.5:1)
- Tezde iki figür + iki katı kontrast testi olarak kullanılabilir olması

**Amaç kapsamına giren düzeltmeler** (tema işi bunları görünür kıldığı için)
- Arayüzde *metin* olarak kullanılan veri renkleri temaya duyarlı hale gelir (§4.1)
- Harita üstündeki atıf satırı okunur hale gelir — yasal zorunluluk (§4.2)
- Yerel form kontrolleri (`color-scheme`) ve tarayıcı çubuğu rengi temayı izler (§5.2b)

**Kapsam dışı (bilinçli)**
- Panel/yerleşim davranışı değişikliği **yok** — D1 iskeleti korunur (paneller sabit).
  Tek istisna: üst çubuğa **tema şalteri** eklenir (§5.5) — mevcut gruplarla aynı
  desende, yeni bir yerleşim kurgusu değil.
- "Küreyi kâğıt levha gibi çerçeveleme" fikri **v1'de yok**: Cesium alanı bugünkü gibi
  tüm orta alanı doldurur. Çevresine boşluk vermek `OTURUM_DEVRAN.md` tuzağı #4'ü
  (canvas daralınca Cesium hiç render etmiyor) riske atar. İkinci geçişe bırakıldı.
- `prefers-color-scheme` ile otomatik seçim **yok** — kullanıcı "varsayılan gece" dedi.
- Altlığın temaya otomatik bağlanması **yok** — ikisi bağımsız kalır (§6).
- Tipografi değişikliği (Inter → mono/serif karışımı) **bu işin parçası değil**.
  Mockup'ta gösterilen tipografi ayrı bir karardır; bu doküman **renk** katmanını
  kapsar. (Tipografi istenirse ayrı iş.)

**Anti-amaç:** geçiş sırasında harita katman renklerinin değişmesi. Deprem/yangın/hava
tonları **veri kodlaması**dır, tema değil — iki temada birebir aynı kalır.

## 3. Bugünkü durum (okundu, tahmin değil)

| Yer | Bugün | Sorun |
|---|---|---|
| `apps/web/src/index.css` | `@theme { --color-* }` tek blok, lacivert+teal | İkinci palet için yer yok |
| `components/GlobeView.tsx:224` | `scene.backgroundColor = Color.fromCssColorString('#070d17')` | Sabit hex, temayı izlemez |
| `components/TimelineBar.tsx:74` | `shadow-[0_0_0_3px_rgba(47,212,196,0.18)]` | Vurgu rengi Tailwind arbitrary value içine sabitlenmiş |
| `tests/contrast.mjs:13-25` | Palet test dosyasında **elle kopyalanmış** | İkinci tema eklenince kopya çoğalır |
| `stores/appStore.ts` | `persist` var, `partialize` ile 4 alan saklanıyor | Tema alanı yok |
| `index.html:7-8` | `color-scheme: dark`, `theme-color #070d17` sabit | Gündüzde yerel kontroller koyu kalır |
| `QuakeDetailCard.tsx:58` | Rozet metni `text-bg` | Gündüzde **1.49–2.64:1**, okunmaz (§4.1) |
| `FireDetailCard.tsx:48,67` | `#94a3b8` **metin** olarak | Gündüzde **2.25:1** |
| `OutageDetailCard.tsx:28,50` | `#64748b` **metin** olarak | Gündüzde **4.18:1** |
| `GlobeView.tsx:739` | Atıf `text-dim/85`, zemin çipi yok | Dört kombinasyonda da AA altı (§4.2) |
| `EarthquakeSummary.tsx:10-14` | Deprem ölçeği kopyası | `QuakeDetailCard` ile ayrışabilir |

**Değişmeyecekler (doğru olanlar):**
- `lib/markers.ts` — sprite hem koyu hem açık altlık için tasarlanmış (koyu dış halka
  açık zemin için eklenmiş). İki temada da çalışır, **dokunulmaz**.
- `layers/*.ts` içindeki **harita** katman renkleri (deprem ölçeği, sıcaklık, yangın,
  kesinti) — harita üstü veri kodlaması, **dokunulmaz**. (Arayüzdeki metin kopyaları
  §4.1'de token'a bağlanır; harita tarafı aynı kalır.)
- `satellites.ts:87` ve `weather.ts:85` etiket arka planı (`#0c1524`) — harita üstünde
  duruyor, koyu kutu her altlıkta okunur, **dokunulmaz**.

## 4. Paletler

Değerler **tek kaynak**: `apps/web/src/index.css`.

### Gece (varsayılan — bugünkü `@theme` bloğu değişir)

| Token | Değer | Rol |
|---|---|---|
| `--color-bg` | `#0b0b0b` | zemin |
| `--color-surface` | `#111111` | panel |
| `--color-surface-2` | `#1a1a1a` | ikincil yüzey |
| `--color-border` | `#252525` | ince çizgi |
| `--color-border-strong` | `#3a3a3a` | güçlü çizgi |
| `--color-text` | `#efede6` | gövde |
| `--color-text-dim` | `#8b8880` | ikincil |
| `--color-text-strong` | `#fbfaf7` | başlık |
| `--color-accent` | `#d8d2c4` | vurgu (kemik) |
| `--color-accent-dim` | `#a8a294` | vurgu koyu |
| `--color-accent-soft` | `#242420` | vurgu zemini |
| `--color-warn` | `#d9a03c` | uyarı |
| `--color-danger` | `#e37561` | hata |
| `--color-ok` | `#8fa88a` | başarı |

> `--color-danger` iki kez düzeltildi, ikisi de **ölçümle**: ilk öneri `#c9483a`
> `surface` üstünde 4.02:1 kaldı; `#d45846` yapıldı (4.75). Sonra hover metni
> (`bg-surface-2`) ve `danger@20` toast zemini 4.38 / 3.83 kaldı; `#e37561` yapıldı
> (5.56 / 5.34). Ton korundu.

### Gündüz

| Token | Değer | Rol |
|---|---|---|
| `--color-bg` | `#ede8dd` | zemin |
| `--color-surface` | `#f4f0e6` | panel |
| `--color-surface-2` | `#e2dccd` | ikincil yüzey |
| `--color-border` | `#d2cbbc` | ince çizgi |
| `--color-border-strong` | `#bcb4a3` | güçlü çizgi |
| `--color-text` | `#1a1813` | gövde |
| `--color-text-dim` | `#5f594c` | ikincil |
| `--color-text-strong` | `#0d0c09` | başlık |
| `--color-accent` | `#1c647d` | vurgu (petrol) |
| `--color-accent-dim` | `#155568` | vurgu koyu |
| `--color-accent-soft` | `#dbe6e9` | vurgu zemini |
| `--color-warn` | `#825500` | uyarı |
| `--color-danger` | `#992e1b` | hata |
| `--color-ok` | `#2b6040` | başarı |

> Üç değer ilk öneriden **ölçüm sonucu** düzeltildi: `text-dim` `#6e6859`→`#5f594c`
> (surface-2'de 4.05→5.08), `accent` `#1f6f8b`→`#1c647d` (accent-soft'ta 4.46→5.21),
> `warn` `#8a5a00`→`#825500` (surface-2'de 4.33→4.73). Tonlar korundu.

> **Doğrulama:** düzeltilmiş iki palet, `tests/contrast.mjs` mantığıyla (alfa
> kompozisyonu dahil) **34/34** çift geçiyor (17 çift × 2 tema). Ölçüm betiği geçici
> klasörde çalıştırıldı;
> kalıcı kanıt `npm test` çıktısı olacak.

> Gündüz `--color-warn/danger/ok` değerleri harita kodlaması **değildir**; panelde metin
> olarak kullanılır, bu yüzden açık zeminde okunacak kadar koyudur. Harita tonları
> `layers/` içinde ayrı durur ve değişmez.

## 4.1 Veri renkleri (haritada değil, arayüzde)

Gözden geçirme sırasında bulundu: **harita** renkleri ile **arayüz** renkleri aynı
sanılıyordu, oysa aynı hex'ler arayüzde *metin* olarak kullanılıyor. Gündüz modunda
okunamıyorlar (ölçüldü):

| Yer | Renk | Gündüz oranı | Sorun |
|---|---|---|---|
| `QuakeDetailCard.tsx:58` rozet metni (`text-bg`) | `#2fd4c4` | **1.52:1** | `text-bg` = krem, teal zeminde okunmaz |
| aynı, `#f5b44a` | | **1.49:1** | |
| `FireDetailCard.tsx:67` etiket metni | `#94a3b8` | **2.25:1** | soluk gri, krem zeminde kaybolur |
| `OutageDetailCard.tsx:50` etiket metni | `#64748b` | **4.18:1** | AA altı |

**Kural (bu işin parçası):**

1. **Rozet içi metin:** veri rengi *zemin* olarak kalır (haritayla aynı). Üstündeki metin
   `text-bg` **değil**, o rengin parlaklığından türetilir. `lib/contrast-text.ts` (yeni,
   saf, testli) → `#0b0b0b` veya `#fbfaf7` döndürür. Böylece tema değişse de rozet
   kendi kendine yeterli olur.
   > Ölçüldü: uygulamada kullanılan **14 veri renginin 14'ünde** türetilen metin ≥4.5
   > veriyor (en dar: `#64748b` → `#fbfaf7` = 4.56:1).
2. **Etiket metni olarak kullanılan veri renkleri:** yeni token çifti —
   `--color-data-muted` (gece `#94a3b8` · gündüz `#56616f`),
   `--color-data-warm` (gece `#f97316` · gündüz `#a44a0a`),
   `--color-data-alert` (gece `#ef4444` · gündüz `#ad2f26`).
   `layers/` içindeki harita renkleri **değişmez**; sadece arayüzdeki metin/cip
   kullanımları token'a bağlanır.
3. `EarthquakeSummary.tsx:10-14` ve `QuakeDetailCard.tsx:10-13` aynı ölçeği kopyalıyor →
   tek yardımcıya indirilir (`lib/quake-color.ts`), iki tema için iki ton döndürür.

## 4.2 Harita üstündeki katman (attribution)

Ölçüldü: atıf metni (`text-text-dim/85`) **dört kombinasyonda da** AA altında —
gece+sokak **2.54:1**, gece+uydu 3.94, gündüz+sokak 4.30, gündüz+uydu **2.17:1**.
Yani bu **bugün de var olan** bir kusur; tema işi onu görünür kılıyor. Atıf yasal
zorunluluk olduğu için (Sentinel-2 = CC BY-NC-SA 4.0) bırakılamaz.

**Çözüm:** atıf satırına yarı saydam zemin çipi (`bg-bg/72 backdrop-blur-sm px-1.5 rounded-sm`)
ve opaklığı kaldır (`/85` yerine tam `text-dim`). Böylece hangi altlık açık/koyu olursa
olsun okunur. Bu, yerleşim değişikliği değil **okunabilirlik düzeltmesidir**.
Aynı çip kuralı harita üstündeki imleç bilgisine ve hata bandına da uygulanır.

## 5. Uygulama yaklaşımı

### 5.1 Token katmanı
`index.css` içinde `@theme` gece paletini tutar (varsayılan). Hemen altına:

```css
[data-theme='day'] {
  --color-bg: #ede8dd;
  /* ... 13 token */
}
```

Tailwind v4 `@theme` değişkenlerini `@layer theme { :root,:host{…} }` içine yazar
(derlenmiş CSS'te doğrulandı). Bu bloğun dışında, **katmansız** yazılan
`[data-theme='day']` kuralı CSS katman kuralı gereği katmanlı kuralı yener.
Bileşenlerdeki `bg-surface`, `text-dim` gibi sınıflar **değişmeden** çalışır.

### 5.2 Durum
`appStore`'a `theme: 'night' | 'day'` + `setTheme` eklenir; `partialize`'a girer.
Store tek doğruluk kaynağıdır; `<html data-theme>` yalnızca `App.tsx`'teki bir
efektle yazılır (setTheme DOM'a dokunmaz).

**İlk boyamadan önce uygulama (FOUC önlemi).** `index.html` içine, CSS'ten **önce**
çalışan küçük bir satır içi betik eklenir:

```html
<script>
  try {
    var s = JSON.parse(localStorage.getItem('globe.state') || '{}')
    var t = s.state && s.state.theme
    if (t === 'day') document.documentElement.dataset.theme = 'day'
  } catch (e) {}
</script>
```

>`zustand/persist` varsayılan olarak `{state:{…},version:0}` yazar; anahtar `globe.state`
(`appStore.ts:205`). Bu betik React'ten önce çalıştığı için gündüz kullanıcısı bir kare
bile gece görmez. Sunucu tarafı yok (statik site), yani bu güvenli.
>
> Bu, §6'da reddedilen "çalışma anında palet enjeksiyonu" **değildir**: tek bir
> `data-theme` özniteliği yazılır, renkler CSS'ten gelir.

> Neden `document.documentElement` ve store ayrı: CSS seçicisi DOM'da olmalı. Store
> tek doğruluk kaynağı, DOM onun yansıması.

### 5.2b Yerel kontroller (`color-scheme`)
Bugün `index.html:7` `<meta name="color-scheme" content="dark">` sabit. Bu, yerel
`<select>` açılır listesini, kaydırma çubuğunu ve form kontrollerini koyu tutar.
Yerine CSS'e yazılır:

```css
html { color-scheme: dark; }   /* html, :root DEĞİL — bkz. aşağıdaki not */
[data-theme='day'] { color-scheme: light; }
```

> **Tuzak (denetimde yakalandı):** ilk sürüm `:root { color-scheme: dark }` idi.
> `:root` ile `[data-theme='day']` **aynı özgüllükte** (0,1,0) ve ikisi de katmansız
> olduğu için kazananı yalnızca kaynak sırası belirler — `:root` sonra yazıldığından
> gündüz modunda **koyu kazanıyordu**. `html` seçicisinin özgüllüğü (0,0,1) daha
> düşük olduğu için gündüz bloğu sıradan bağımsız kazanır.
> Kilit: `tests/color-scheme.test.mjs` (cascade'i özgüllük + sıra ile modeller).

Böylece `TopBar.tsx:143`'teki altlık `<select>` açılır listesi gündüz modunda açık
renkte açılır — ekran görüntüsünde "yarı koyu yarı açık" görünmez.

### 5.3 Cesium arka planı
`GlobeView.tsx` sahne zeminini sabit `#0b0b0b` kullanır (`SCENE_BACKGROUND`).
Kürenin arkası **uzaydır**, arayüz kabuğu değil: gündüz temasında krem yapılınca
"bozuk" görünüyor. Küre/atmosfer her iki temada da koyu kalır.

> **Tuzak:** ilk uygulamada zemin `--color-bg` değişkeninden okunuyordu. React'te
> **çocuk efektleri ebeveynden önce** çalıştığı için `data-theme` DOM'a yazılmadan
> önce değişken okunuyor, renk **bir adım geriden** geliyordu (gündüzden geceye
> geçince krem kalıyordu). Sabit değer bu sınıf hatayı tamamen kaldırır.
> Düzeltme: kullanıcı geri bildirimi (12 Aralık), canlı öncesi.

### 5.4 Zaman çubuğu kaydırıcısı
`TimelineBar.tsx:74` içindeki sabit `rgba(47,212,196,0.18)` gölgesi `index.css`'e
`.timeline-range` sınıfı olarak taşınır ve `color-mix(in srgb, var(--color-accent) 20%, transparent)`
kullanır. Arbitrary value içinde virgül/parantez kaçırma sorunu böylece kalkar.

### 5.5 Şalter
`TopBar` sağ grubuna, dil düğmelerinin **yanına** — mevcut HARİTA/TABLO ve TR/EN
gruplarıyla **aynı desende** — iki segmentli bir grup:

```
[ ☾ GECE | ☀ GÜNDÜZ ]
```

- İki `<button>`, her birinde `aria-pressed` (mevcut `view` ve dil gruplarıyla tutarlı;
  tek düğmeli `aria-pressed` belirsiz olurdu — basılı durumu "gündüz açık" diye
  okunurdu, etiket sabit kalamazdı).
- 24 px dokunma hedefi (`min-h-6`), `:focus-visible` mevcut global kuraldan gelir.
- **Dar ekranda (< `sm`) yalnız ikon** (☾/☀), metin gizli; `aria-label` tam metni taşır.
  Üst çubuk düzeni değişmez, grup mevcut `ml-auto` akışına girer.
- i18n: `theme.night`, `theme.day`, `theme.label` hem `tr.json` hem `en.json`.
- İkon farkı renk dışında da bilgi taşır (renk körlüğü).

### 5.5b Tarayıcı/PWA renkleri
`index.html:8` → `<meta name="theme-color" content="#070d17">` sabit. Tema değişince
JS ile `#0b0b0b` / `#ede8dd` olarak güncellenir (mobil tarayıcı çubuğu rengi).
`public/manifest.webmanifest` içindeki `background_color` / `theme_color`
**gece değerinde sabit kalır** — manifest çalışma anında değişmez; PWA açılış ekranı
gece renginde olur, bu kabul edilen bir sınırdır.

### 5.6 Test
İki katman:

1. **`tests/contrast.mjs`** paleti **elle kopyalamayı bırakır**; `src/index.css`'i okur,
   `@theme` ve `[data-theme='day']` bloklarını ayrıştırır, **17 çifti her iki tema için**
   (34) çalıştırır. Regresyon bölümü gece paletiyle aynen kalır.
2. **`tests/data-contrast.mjs` (yeni)** — §4.1'deki cephe: rozet metni türetimi
   (`contrastText`) tüm veri renkleri için ≥4.5 döndürmeli; `--color-data-*` token'ları
   iki temada kendi yüzeylerinde ≥4.5 vermeli. `lib/contrast-text.ts` ve
   `lib/quake-color.ts` saf fonksiyon olduğu için doğrudan test edilir.

> Böylece CSS ile test arasında kopya olmaz; palet değişirse test kendiliğinden izler.

## 6. Reddedilen seçenekler

| Seçenek | Neden değil |
|---|---|
| **İki ayrı bileşen seti** (`NightPanel` / `DayPanel`) | Bakım ikiye katlanır, aynı hata iki yerde |
| **Altlığı temaya bağlamak** (gece→uydu, gündüz→sokak) | Kullanıcının altlık seçimini eziyor; `persist` ile çakışır, "neden değişti" sorusu doğar |
| **`prefers-color-scheme` otomatik** | Kullanıcı "varsayılan gece" dedi; sistem tercihi bunu bozar |
| **Küreyi levha gibi çerçeveleme** | Orta alana boşluk = canvas daralması = Cesium render tuzağı (#4). İkinci geçiş |
| **Paleti `theme.ts`'e taşıyıp CSS'e enjekte etmek** | Çalışma anında değişken yazmak FOUC ve gereksiz JS getirir; CSS zaten doğru araç |
| **Veri renklerini de temaya bağlamak** | Deprem/yangın tonları haritada **aynı** kalmalı — iki temada farklı renk, veriyi yanlış okutur. Sadece *arayüzdeki metin* varyantı değişir (§4.1) |
| **Manifest'i temaya bağlamak** | Manifest çalışma anında değişmez; PWA açılış ekranı gece kalır (kabul edilen sınır) |

## 7. Riskler

| Risk | Karşılık |
|---|---|
| Gündüz paletinde kontrast tutmaz | Test 34 çifti zorunlu kılar; palet **üç turda** ölçümle düzeltildi (4+4 çift kaldı) — artık 34/34 |
| Detay kartları gündüzde bozuk kalır (test yakalamaz) | §4.1 kuralı + `tests/data-contrast.mjs`; rozet/etiket metinleri türetilir |
| Atıf (yasal zorunluluk) okunmaz | §4.2 zemin çipi — bugün de var olan kusuru düzeltir |
| İlk açılışta gündüz kullanıcısı bir kare gece görür | §5.2 satır içi ön-betik (`localStorage` okur, boyamadan önce `data-theme` yazar) |
| Açık tema + koyu uydu görüntüsü çelişir | Kabul edildi: chrome açık, harita koyu. Yaygın desen (light chrome + map). Levha çerçevelemesi v2 |
| ~~Tailwind `@theme` değişkenlerinin `[data-theme]` ile ezilmesi~~ | **Doğrulandı (derlenmiş CSS incelendi):** token'lar `@layer theme { :root,:host{…} }` içinde. Katmansız yazılan `[data-theme='day']` bloğu katmanlı kuralı yener (cascade layers: katmansız > katmanlı). Ek önlem gerekmiyor. |
| İki tema = iki kat görsel regresyon | Mevcut 11 figür gece ile yenilenir; gündüz için yalnız 2 yeni figür (ana ekran + tablo) |
| Tez metni etkilenir | §4.7 Erişilebilirlik ve §4.8 Performans'a birer paragraf; figür dizinine 2 satır |

## 8. Bitmiş sayılma ölçütü

1. `npm run build` geçer (tip kontrolü build içinde).
2. `npm test` → mevcut testler + **34** kontrast çifti (17×2) + `data-contrast` +
   `color-scheme` geçer.
3. Canlı sitede: şalter gece↔gündüz geçirir, yenilemede seçim korunur **ve ilk kare
   doğru temadır** (gündüz kullanıcısı gece görmez).
4. Cesium arka planı temayla değişir; **konsolda 4xx yok** (Lighthouse BP için).
5. Gündüz modunda Lighthouse erişilebilirlik **100** kalır (ölçülür, varsayılmaz).
6. Deprem/yangın/hava **harita** işaretçi renkleri iki temada **birebir aynı**
   (görsel karşılaştırma).
7. Gündüz modunda elle kontrol: detay kartı aç (deprem/yangın/kesinti), rozet ve etiket
   metinleri okunuyor mu; atıf satırı dört altlıkta da okunuyor mu.
