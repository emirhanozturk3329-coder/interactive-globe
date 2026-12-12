# OTURUM KAYDI — 12 Aralık 2026 (arayüz kimliği + gece/gündüz teması)

> **Bu dosya ne için:** `OTURUM_DEVRAN.md` *sonucu* taşır (durum, kurallar, sıradaki iş).
> Bu dosya **gerekçeyi ve hikâyeyi** taşır: ne istendi, neden öyle karar verildi,
> nerede yanlış yola girildi. "Neden böyle yapılmış?" sorusunun cevabı burada.
>
> **Okuma sırası:** `AGENTS.md` → `OTURUM_DEVRAN.md` → *(gerektiğinde)* bu dosya.
> Konuşma geçmişi **devredilmez**; devredilen şey bu dosyalardır.

---

## 1. KULLANICININ SÖZLERİ — birebir (12 Aralık)

| Söylenen | Ne anlama geliyor |
|---|---|
| *"şuan ki arayüz çok basit bi arayüz ve sıradan geliyo bana bütün yapay zekaların hemen hemen aynı şekilde yaptığı bia arayüz bence o yüzden farklı yapmamız lazım"* | Sorun işlev değil **kimlik**: "jenerik AI arayüzü" hissi. Tasarım dili değişecek |
| *"görsel olarak örnek gösterirsen bana daha iyi olur"* | Kararlar **görsel** verilecek (mockup), kelimeyle değil |
| *"ama küçük verme görselleri deminkiler küçüktü yaklaştırmak zorunda kaldım büyük ver"* | Mockup'lar **tam genişlik** olacak |
| *"grafit+kemik ve kağıt olan varya o ikisi çok güzel duruyo ikisinide eklesek seçenek sunsak daha iyi olur bence böylede kullanabiliriz diğer türlüde kullanabiliriz"* | **İki tema** istendi — gece ve gündüz |
| *"varsayılan gece olsun"* | Varsayılan: gece |
| *"en temiz işçiliği çıkartıcak olan hangisi sence kusursuz bi şekilde yapıcak olan"* | Kalite > hız |
| *"projenin uzamasını dert etme dedim ya istediğimiz zaman bitirebiliriz"* | Süre baskısı yok, iş doğru yapılsın |
| *"gece gündüz geçişi yaptığımda dünyanın arkasıda gece modunda beyaz oluyo onun siyah kalması lazım"* | Kürenin **arkası** (uzay) temadan bağımsız koyu kalmalı |
| *"şuan için bi sıkıntı görmedim"* | Elle doğrulama geçti → yayına onay |

---

## 2. NE OLDU — sırayla

### 2.1 Önce "proje tam anlamıyla biliyor musun" sorusu

Kullanıcı "projeyi tam biliyor musun" diye sordu. Dürüst cevap **hayır** oldu: devran
dosyasındaki özeti biliyordum, kodu okumamıştım. Ölçüldü: 66 TS/TSX dosyası,
7.926 satır (devran 6.935 diyordu — sayım yöntemi farkı). Bu dürüstlük sonraki
kararların temeli oldu: **tahminle konuşmadım, her iddiayı dosyadan doğruladım.**

### 2.2 Arayüz yeniden tasarımı

Kullanıcı mevcut arayüzü "jenerik" buldu. Brainstorming skill'i ile gidildi:

1. **Kod okundu** (App, TopBar, LeftPanel, RightPanel, TimelineBar, index.css).
   Tespit: düzen zaten iyi; sorun **karakter** (tek teal vurgu, lacivert zemin,
   10–13 px metin = "istihbarat konsolu" ama kimliksiz).
2. **3 yön** mockup'landı: A) Kartograf Defteri (kâğıt+serif), B) Sismograf Konsolu
   (siyah+amber mono), C) Canlı Yayın Masası (dev tipografi).
3. **6 palet** daha denendi (tek büyük önizleme, düğmeyle anlık geçiş — kullanıcı
   "görseller küçük" dediği için).
4. Kullanıcı **Grafit+Kemik** ve **Kâğıt**'ı seçti; ikisini birlikte istedi.

**Neden "iki ayrı tema" değil "tek dilin iki ışığı":** tipografi, ızgara, 1 px kıl
çizgi, mono rakamlar ikisinde de aynı; sadece kâğıt↔grafit yer değiştiriyor. İki ayrı
deri olsaydı ucuz dururdu.

### 2.3 Tasarım dokümanı + gözden geçirici

`TASARIM-TEMA.md` yazıldı, sonra **taze bağlamlı bir gözden geçiriciye** okutuldu.
Gözden geçirici 6 soruyla döndü ve **ilk paletin 4 çiftte AA'yı geçmediğini** buldu:

| Çift | Önerilen | Ölçüm |
|---|---|---|
| gece `danger`/surface | `#c9483a` | **4.02** ✗ |
| gündüz `text-dim`/surface-2 | `#6e6859` | **4.05** ✗ |
| gündüz `accent`/accent-soft | `#1f6f8b` | **4.46** ✗ |
| gündüz `warn`/surface-2 | `#8a5a00` | **4.33** ✗ |

**Ders:** palet "gözle güzel" olabilir ama ölçümsüz yayına çıkmaz. Değerler
`#d45846` / `#5f594c` / `#1c647d` / `#825500` yapıldı → 26/26.

### 2.4 Uygulama (native, TDD)

Kullanıcı native seçti (subagent-driven değil). Plan 12 göreve bölündü, her görev
kırmızı→yeşil test döngüsüyle. Yol boyunca:

- **Görev 3'te kontrast çifti 26 değil 28 çıktı** (`data-muted/surface` de sınanıyor).
- **Görev 4'ün testi dişli mi?** Palet geçici bozuldu → 2.28:1 ile kırmızıya düştü →
  gerçekten yakalıyor.

### 2.5 Ara denetim — ve benim kaçırdığım 2 hata

Görev 5'ten sonra söz verilen ara denetim yapıldı. **İki gerçek hata** bulundu:

**a) `color-scheme` cascade'te kaybediyordu.** `:root { color-scheme: dark }` ile
`[data-theme='day']` aynı özgüllükte (0,1,0), `:root` sonra yazılmış → gündüzde
**koyu** kazanıyor. Yani altlık `<select>` açılır listesi koyu açılacaktı — spec'in
§5.2b'si tam bunu önlemek içindi. Çözüm: `html` (0,0,1). Test: cascade'i özgüllük +
kaynak sırasıyla modelleyen `color-scheme.test.mjs`. **RED görüldü:** `actual:'dark'`.

**b) `danger` rengi 3 yerde AA altında** — denetim "önceden vardı" dedi, **yanıldı**.
Ölçtüm: eski palet `danger/surface-2` **5.25** idi, yeni palet **4.38** → **regresyon**.
Ayrıca `danger@20` toast (3.83) ve `ok@20` rozeti (4.21). Üçü de düzeltildi
(`#e37561` / `#992e1b` / `#2b6040`), teste 3 çift eklendi → **34/34**.
**Ders:** denetçi de yanılabilir; "önceden vardı" iddiasını da ölç.

### 2.6 Kullanıcı testi — ve düzelttiğim 3. hata

Kullanıcı dev sunucusunda baktı ve ilk geri bildirim geldi:
*"dünyanın arkası gece modunda beyaz oluyor, siyah kalması lazım"*.

Sebep iki katmanlıydı:
1. **React tuzağı:** çocuk efektleri ebeveynden **önce** çalışır. `App`'te `data-theme`
   yazılıyordu, `GlobeView` ondan önce `--color-bg` okuyordu → **bir adım geriden** renk.
2. **Tasarım hatası (bende):** uzay zeminini temaya bağlamışım. Kürenin arkası uzay,
   arayüz kabuğu değil.

Çözüm: sabit `#0b0b0b`. Bu aynı anda sıralama bug'ını da yok etti.

### 2.7 Yayın + canlı doğrulama

- `npm test` → **38 test + 34 kontrast çifti**
- Lighthouse (gece, GPU'lu Chrome): a11y **100**, BP **100**
- axe-core (canlı, **gündüz**, WCAG 2.1 A/AA): **0 ihlal**
- 390/768/1600 px'te şalter görünürlüğü + `color-scheme` doğru

### 2.8 Mobil taşma — önceden var olan kusur

Mobil figürde şalterin ekran dışında olduğunu fark ettim. Ölçüm: `header.scrollWidth`
**653** / `clientWidth` **390**. Stash'leyip eski commit'te ölçtüm: **orada da 653**.
Yani bu kusur tema işinden **önce de vardı** (eski `fig-08`'de de sağdaki düğmeler kesik).
Yine de şalter erişilemez kalmasın diye sol tarafa (panel düğmelerinin yanına) aldım ve
`shrink-0` verdim. **Üst çubuğun tamamı düzeltilmedi** — kapsam dışı, devranda kayıtlı.

---

## 3. NEDEN BU KARARLAR

| Karar | Gerekçe | Bedeli |
|---|---|---|
| **İki tema, tek dil** | Aynı iskelet, sadece ışık değişiyor; iki ayrı deri ucuz dururdu | — |
| **Varsayılan gece** | Kullanıcı kararı; uydu altlığı + "canlı izleme" hissi gece güçlü | — |
| **Altlık temaya bağlanmadı** | Kullanıcının altlık seçimini ezmek `persist` ile çakışır, "neden değişti" sorusu doğar | Gündüzde koyu harita kalır (kabul edildi) |
| **Uzay zemin sabit** | Kürenin arkası uzay; gündüzde krem = bozuk | — |
| **Veri renkleri haritada sabit** | Deprem/yangın tonu iki temada farklı olursa veri yanlış okutur | Arayüzde metin kullanımları için ayrı token |
| **Rozet metni türetiliyor** | `text-bg` gündüzde 1.49:1 | — |
| **FOUC ön-betiği `index.html`'de** | Gündüz kullanıcısı bir kare bile gece görmemeli | ~10 satır inline JS |
| **Manifest gece kaldı** | Manifest çalışma anında değişmez | PWA splash gündüz kullanıcısında da koyu |
| **Tipografi değişmedi** | Ayrı bir iş; renkle karıştırılırsa kapsam ikiye katlanır | Mockup'taki mono/serif karışımı yok |

---

## 4. YANLIŞ YOLLAR (tekrar düşmemek için)

1. **Paleti gözle onaylamak.** İlk taslak 4 çiftte AA altındaydı; gözle fark edilmez.
2. **"Önceden vardı" iddiasına güvenmek.** `danger/surface-2` gerçek bir regresyondu;
   eski paletle ölçünce ortaya çıktı.
3. **Temaya bağlı değeri alt bileşenin efektinde CSS'ten okumak.** React sırası ters.
4. **Plan dosyasını PowerShell `Set-Content` ile düzenlemek.** Türkçe karakterleri
   bozdu, dosya baştan yazıldı. **Ders:** bu depoda UTF-8 dosyalar araçla yazılır.
5. **Lighthouse'a localStorage tohumlamaya çalışmak.** Mümkün değil; gündüz teması
   için puppeteer + axe kullanıldı.
6. **`npm run typecheck` (apps/web).** Yok; tip kontrolü `build` içinde.

---

## 5. ÖLÇÜMLER (iddia değil, çıktı)

```
apps/web  npm test   → 38 test geçti
                     → 34/34 kontrast çifti (17 × 2 tema)
                     → regresyon 3/3 YAKALANDI
apps/web  npm run build → tsc -b temiz, vite build 1.0 s
Lighthouse (gece)    → accessibility 100, best-practices 100
axe-core (gündüz)    → 0 ihlal, 27 kural geçti
390 px               → şalter görünür (50 px, düğme 24 px), color-scheme light
1600 px              → taşma 0
```

---

## 6. ÖNCEKİ OTURUM (11 Aralık — 2. oturum)

Aşağıdaki kayıt bir önceki oturumun hikâyesidir; silinmedi çünkü tez iskeletinin ve
figürlerin gerekçesi orada.

---

## 1. KULLANICININ SÖZLERİ — birebir (11 Aralık)

Bunlar bu oturumda söylenen, davranışı belirleyen cümleler. Yorum değil, kayıt.

| Söylenen | Ne anlama geliyor |
|---|---|
| *"en son tez metninde kaldık ama senden kod tarafında da bazı şeyler isteyebilirim yinede haberin olsun mesela arayüz değişikliği gibi öyle düşün"* | Tez ana iş; **ama arayüz/kod istekleri de gelecek**. Sadece tez asistanı gibi davranma |
| *"tam tez olsun ama hemen tez yazımına başlama ben ne zaman dersem o zaman başla"* | Kapsam tam (~35-45 sayfa), **yazım zamanını kullanıcı belirler** |
| *"aslında hepsini yapmak istiyorum sırayla ama tez yazmaya başlamayalım daha"* | Hazırlığın tamamını yap, yazımı yapma |
| *"Standart yapı kullan"* | Üniversite şablonu yok; tipik bitirme tezi yapısı |
| *"İkisi de"* (çıktı biçimi) | Hem `TEZ.md` hem `.docx` |
| *"o kadar işlem kaldı ve ne zaman biticek"* | Uzun süren işlerde **ara durum bildirimi** istiyor |
| *"nerde kaldıysan devam et aktarım için"* | Yarım kalan işi baştan anlatmadan sürdür |
| *"bu oturumu tüm anlamıyla hatırlaması lazım"* | Devir **sonuç değil, gerekçe** de taşımalı (bu dosya o yüzden var) |

**Çıkarılan kalıcı tercihler:**
- Her işlemden sonra **site linki** verilir
- Kod/arayüz değişikliğinden **önce plan + onay**
- Tez metni **açık talimat olmadan** yazılmaz
- Uzun işlerde **"ne kadar kaldı"** bildirimi
- **Uydurma metrik yok** — ölçüm dalgalıysa aralık

---

## 2. KRONOLOJİ — ne oldu, hangi sırayla

### 2.1 Açılış: bağlam kurma
1. `OTURUM_DEVRAN.md` okundu; git `c3283cc`, temiz, senkron.
2. Kullanıcı *"her şeyi biliyor musun?"* diye sordu. **Dürüst cevap verildi: kısmen.**
   Sonra `PROJE_DOKUMANI.md` (729 satır), `PLAN.md`, `DEPLOY.md`, `README.md` okundu.
3. Üç tutarsızlık tespit edildi: künye 31 commit/3.672 satır diyordu (gerçek 60/6.935),
   faz tablosu 3–6 hâlâ "⏳", `PLAN.md` "kod başlamadı" diyordu.

### 2.2 `/hazirla` → hazırlık paketi
Kullanıcı "hepsini sırayla" dedi. Sıra: **doküman senkronu → tez iskeleti → docx → figürler.**

**a) Doküman senkronu.** `PROJE_DOKUMANI.md`: künye, faz tablosu (3–6 ✅), API tablosu
(4 push rotası + `/api/query` 410), §5 dosya haritası gerçek ağaca göre, Recharts/README/lisans
"çözüldü", §12 "Kalan İşler" → "Faz 3–6 Kayıtları". `PLAN.md` tarihsel kayda dönüştürüldü.

**b) `TEZ.md` iskeleti.** 6 ana bölüm + ön bölümler, 42 alt başlık, 11 şekil + 9 tablo dizini.
Karar: **madde notu yazılır, paragraf yazılmaz** (kullanıcı "başlama" dedi). Her not
doğrulanmış kaynaktan (repo, ölçüm, `PROJE_DOKUMANI`). Boş alanlar `[[...]]` ile işaretlendi.

**c) `tools/md2docx.py`.** python-docx kuruldu. Tez biçimi: TNR 12, 1,5 satır, A4,
sol 3 cm / diğer 2,5 cm. **İlk sürüm hatalıydı:** `**kalın**` içindeki `` `kod` `` kaçıyordu
(2 backtick kaldı). `BOLD_RE` + `CODE_RE` ile iç içe çözüm yazıldı → kirli satır 0.
Ayrıca `## KAYNAKLAR` / `## EKLER` → `#` yapıldı (bölüm başlığı hiyerarşisi).

### 2.3 Figürler — ve iki yanlış yol

**Yanlış yol 1 (mobil):** İlk denemede "mobilde harita açıldı" sanıldı. `diag.mjs` ile ölçüldü:
`canvas: false`, `Tablo` düğmesi `aria-pressed="true"`.
**Kök neden:** Puppeteer viewport'u sayfa yüklenmeden uygulanmamış → `innerWidth` masaüstü
kaldı → zayıf cihaz tespiti devreye girmedi. **Doğru çekim:** viewport + mobil UA `goto`'dan
önce. Yanlış dosya (`fig-08-mobil.png`) silindi.

**Yanlış yol 2 (panel kaydırma):** `fig-05` ve `fig-06` **birebir aynı** çıktı (SHA256 eşit).
Sebep: sağ panel kaydırıcısı yanlış seçiciyle aranmış. `aside[1] .scroll-thin`
(scrollHeight 1166 / clientHeight 875) ile düzeltildi.

### 2.4 Lighthouse — gerçek bir hata bulundu

`/hazirla` ikinci kez gelince eksik kalan figür 10 (Lighthouse) yapıldı.
Masaüstü ölçümü beklenenden düşüktü: perf **68**, BP **96** (devranda 74/100 yazıyordu).

**Teşhis:**
- `errors-in-console` → konsolda **404**: `cesiumStatic/Assets/IAU2006_XYS/IAU2006_XYS_18.json`
- `valid-source-maps` → `GlobeView-*.js.map` yok

**Kök neden:** `copy-cesium.mjs` içindeki `EXCLUDE` listesi IAU2006_XYS'yi
"ICRF hesabı yapmıyoruz" gerekçesiyle budamıştı. **Ama Cesium çalışma anında istiyor.**
Harita bozulmuyordu (sessiz fallback) — bu yüzden aylarca fark edilmemiş.

**Kullanıcıya soruldu, ikisi de onaylandı** (kod değişikliği olduğu için sormadan yapılmadı).
Düzeltme: EXCLUDE'dan çıkarıldı (+1,76 MB), **yorumla kilitlendi**; `sourcemap: true`.

**Sonuç:** BP 96→**100**, konsol hatası **0**, sourcemap skoru **1,0**.
Maliyet: cesiumStatic 3,19 → **4,91 MB** (tembel iner, ilk yükleme etkilenmez).

### 2.5 Ölçüm dürüstlüğü — "aralık" kararı

Masaüstü perf üç koşuda **68 / 78 / 85** çıktı. Sebep: Cesium 4,2 MB chunk'ın ayrıştırılması
(main-thread 2,2 s), CPU yüküne duyarlı.
**Karar:** tezde **tek sayı iddia edilmedi**, `68–85` aralığı + gerekçe yazıldı.
Bu, `AGENTS.md`'deki "uydurma metrik yok" kuralının doğrudan uygulaması.

### 2.6 Lighthouse figürü — üç deneme
1. Kırpma yüksekliği 3917 px (yanlış seçici `.lh-gauge__wrapper` → 108 eşleşme)
2. Doğru seçici `.lh-scores-container` → ama mobilde **konfeti animasyonu** donmuş
3. `--force-prefers-reduced-motion` + animasyonları durdur + canvas sil → temiz

### 2.7 Aktarım (son aşama)
- `OTURUM_DEVRAN.md` **baştan yazıldı** (21 KB): kullanıcı tarzı, tez durumu, ortam sürümleri,
  figür yeniden üretim, 11 tuzak.
- **`AGENTS.md` oluşturuldu** — OpenCode otomatik okur → devran dosyasına köprü.
  Böylece "dosyayı okumayı hatırlama" riski ortadan kalktı.
- **2 tur kör test** (sıfır bağlamlı ajan, sadece dosyaları okur): **11 kusur** bulundu, hepsi düzeltildi.

---

## 3. KÖR TEST BULGULARI — neden bu kadar önemliydi

Sıfır bağlamlı bir ajan, devir dosyasını **gerçek bir yeni oturum gibi** okudu.
Bu, "ben yazdım, doğrudur" varsayımını kırdı.

**1. tur — 7 kusur:**

| # | Bulunan | Neden tehlikeli | Düzeltme |
|---|---|---|---|
| 1 | IAU2006_XYS iki yerde **zıt** okunuyordu ("bu listeye eklenmez" ↔ "geri eklendi") | Yeni oturum gerçek çelişki sanıp yanlış düzeltme yapabilirdi | "**EXCLUDE** listesine eklenmez + şu an listeden çıkarılmış" |
| 2 | "Kod tarafında iş yok" ↔ 4/5. maddeler kod işi | Zorunlu/isteğe bağlı karışıyordu | "Zorunlu iş yok / isteğe bağlı" ayrımı |
| 3 | "~30 sn ilk yükleme" **tanımsız** (ne, ne zaman, hangi ağ?) | Yanlış yorumlanabilir | Ölçülmüş değer + Lighthouse metriğiyle farkı |
| 4 | "71→51+24" → "71→51" gibi okunuyordu | Test sayısı yanlış anlaşılır | "71 → **75** (51+24)" |
| 5 | `TEZ.docx` "2 tablo" ↔ "9 tablo dizini" | Ayrım yazılı değildi | "dizin henüz Word tablosu değil" |
| 6 | `AGENTS.md` ve devran **farklı** başlangıç listesi | Hangi resmî belirsiz | Hizalandı |
| 7 | "Oturum sonunda devran güncelle" kuralı yoktu | Devir zinciri kopar | `AGENTS.md` kural 7 |

**2. tur — 4 kusur:**

| # | Bulunan | Düzeltme |
|---|---|---|
| 8 | Tabloda isteğe bağlı işler **etiketsiz** (özet metniyle çelişiyordu) | Tabloya "Tür" kolonu |
| 9 | "başla" tetik kelimesi çok dar ("tez yaz" sayılmıyordu) | "başla / tez yaz / devam et" hepsi geçerli |
| 10 | "~30 sn" **ölçüm kaynağı yok** → kendi kuralını ihlal ediyordu | "Fast 3G: iskelet 2,2 s, harita ~35 sn" |
| 11 | 21 `[[...]]` alanı gruplanmamıştı | Künye / kaynakça / içerik / isteğe bağlı |

**Ek olarak kendi kendini bayatlatan 2 şey:**
- Sabit commit hash yazmak → her commit'te yanlış olur → `git log -1` referansı
- "63 commit" → iki commit sonra yanlıştı → "**66 (11 Aralık itibarıyla)**; doküman commit'leriyle artar"

> **Ders:** Bir devir dosyası, yazarına "tamam" görünür. **Yabancı bir gözle okutulmadan
> tamam sayılmaz.** Bu, projenin geri kalanındaki "ölç, varsayma" ilkesinin doküman hâli.

---

## 4. ALINAN KARARLAR (gerekçeli)

| Karar | Alternatif | Neden bu |
|---|---|---|
| Tez iskeleti: **madde notu**, paragraf değil | Tam metin yazmak | Kullanıcı "hemen başlama" dedi; iskelet yön onayı sağlar |
| Tez çıktısı **hem md hem docx** | Sadece biri | md git'te izlenir/denetlenir, docx teslim edilir |
| `python-docx` (pandoc değil) | `winget install pandoc` | Kurulum yok, tek dosya script, biçim kontrolü tam |
| IAU2006_XYS **geri eklendi** (+1,76 MB) | 404'ü kabul etmek | Konsol temizliği + BP 100; dosyalar tembel iner |
| **Source map açıldı** (+18,8 MB deploy) | Kapalı bırakmak | Tarayıcı `.map`'i DevTools açıkken indirir; açık kaynak projede sakınca yok |
| Masaüstü perf **aralık** (68–85) | Tek sayı (en iyi/en kötü) | Ölçüm tekrarlanabilir değil; tek sayı yanıltıcı |
| `AGENTS.md` **köprü** dosyası | Sadece devran dosyası | Dosya okumayı "hatırlamaya" bağlı bırakmamak |
| Devran dosyası **sonuç**, kayıt dosyası **hikâye** | Tek büyük dosya | Devran her oturumda okunur → kısa kalmalı |

---

## 5. BU OTURUMDA DOĞRULANAN SAYILAR

Kör testin "doğrulamak isterdim" listesine karşılık **ölçüldü**:

| İddia | Ölçüm | Sonuç |
|---|---|---|
| commit | `git rev-list --count HEAD` | 67 (oturum sonu) |
| satır TS/TSX | 65 dosya toplamı | 6.935 |
| kaynak dosya | `*.ts,*.tsx` sayısı | 65 |
| rota | `routes` dizisi | 13 (+1 OUT_OF_SCOPE) |
| API sürümü | `VERSION` | 0.6.0 |
| TEZ.docx | python-docx | 244 paragraf, 2 gerçek tablo |
| TEZ.md | regex | 11 şekil, 9 tablo, 23 `[[...]]` (21 benzersiz) |
| figs | dosya sayısı | 10 PNG + 1 md şema + README |
| Lighthouse | canlı, GPU Chrome | mobil 100/100/100/100 · masaüstü 68–85 / 100 / 100 / 100 |
| IAU 404 | canlı istek | 200, 63,8 KB |
| Deploy | `index-*.js` hash | yerel build ile aynı |
| Testler | `npm test` | 51 + 24 + 13 kontrast, hepsi geçti |

---

## 6. YENİ OTURUMUN TEKRAR YAPMAMASI GEREKENLER

Bu oturumda **zaman kaybettiren** şeyler:

1. **Puppeteer'da viewport'u geç ayarlamak** → mobil testi yanlış sonuç verir.
   `setViewport` + UA **`goto`'dan önce**. Doğrulama: `canvas: false` + `Tablo` `aria-pressed="true"`.
2. **Panel kaydırmayı yanlış seçiciyle yapmak** → iki figür birebir aynı çıkar.
   Seçici: `aside[1] .scroll-thin`. Kontrol: SHA256 farklı mı.
3. **Lighthouse HTML figürünü animasyonsuz çekmemek** → konfeti donar, figür bozuk.
   `--force-prefers-reduced-motion` + `animation: none`.
4. **`apps/web`'de `npm run typecheck` çağırmak** → script yok, hata verir.
   Tip kontrolü `npm run build` içinde (`tsc -b`).
5. **Cesium `EXCLUDE` listesine gerekçeyle dosya eklemek** → çalışma anında 404.
   Kural: konsolda 4xx yoksa + Lighthouse `errors-in-console` temizse eklenebilir.
6. **Ölçümü tek koşuyla "kesin" saymak** → masaüstü perf 68/78/85 oynuyor.
7. **Devir dosyasına sabit hash/sayaç yazmak** → kendi kendini bayatlatır.
8. **Devir dosyasını kör test yapmadan "tamam" saymak** → 11 kusur böyle bulundu.

---

## 7. DURUM ÖZETİ (bu oturum sonu)

- **Kod:** değişti (2 dosya: `copy-cesium.mjs`, `vite.config.ts`) → canlıda, doğrulandı
- **Doküman:** `AGENTS.md` (yeni), `OTURUM_DEVRAN.md` (yeniden), `OTURUM_KAYDI.md` (bu dosya),
  `TEZ.md` / `TEZ.docx` (yeni), `PROJE_DOKUMANI.md` / `PLAN.md` / `README.md` (senkron)
- **Varlık:** `figs/` (10 PNG + şema + README), `tools/md2docx.py`
- **Test:** 51 + 24 + 13 → geçti
- **Git:** `main` = `origin/main`, çalışma ağacı temiz
- **Açık iş:** tez metni (kullanıcı talimatı bekliyor) · gerçek cihazda push testi · `[[...]]` alanları

---

*Bu dosya bir oturumun hikâyesidir. Bir sonraki oturum kendi hikâyesini
`OTURUM_KAYDI.md`'ye ekler (üstüne yazmaz, "Önceki oturumlar" başlığı altına taşır).*
