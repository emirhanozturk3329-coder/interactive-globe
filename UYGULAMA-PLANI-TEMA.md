# Gece / Gündüz Teması — Uygulama Planı

> **Agentic çalışanlar için:** GEREKLİ ALT SKILL: `superpowers:subagent-driven-development`
> (önerilen) veya `superpowers:executing-plans`. Adımları `<input type="checkbox">`
> kutusuyla takip et.

**Hedef:** Arayüzü tek bir `data-theme` anahtarıyla Grafit+Kemik (gece) ve Kâğıt
(gündüz) arasında değiştirilebilir yapmak; varsayılan gece; iki temada da WCAG AA.

**Mimari:** Paletler `index.css` içinde CSS değişkeni olarak durur — `@theme` gece
paletini, katmansız `[data-theme='day']` bloğu gündüzü tanımlar. React yalnız
`<html data-theme>` özniteliğini ve `localStorage`'ı yönetir. Veri renkleri (deprem,
yangın, kesinti) haritada aynı kalır; arayüzde metin olarak kullanıldıkları yerlerde
temaya duyarlı token'lara bağlanır.

**Teknoloji:** React 19, TypeScript 7, Vite 8, Tailwind CSS v4 (`@theme`), zustand,
`node --test` (test çalıştırıcı, ek bağımlılık yok).

**Şartname:** `TASARIM-TEMA.md` — plan ondan türetilmiştir, ikisi birlikte okunur.

## Global Constraints

- Palet değerleri **yalnızca** `apps/web/src/index.css` içinde yaşar. Başka dosyada
  palet kopyası olmaz.
- `apps/web`'de `npm run typecheck` **yoktur** — tip kontrolü `npm run build` içindedir
  (`node scripts/copy-cesium.mjs && tsc -b && vite build`).
- Test komutu: `npm test` = `node --experimental-strip-types --test tests/watchlist.test.mjs tests/device.test.mjs && node tests/contrast.mjs`.
  Yeni test dosyaları `package.json`'daki bu zincire **eklenir**.
- Test dosyaları `.mjs`, `node:test` + `node:assert/strict`; TS kaynakları doğrudan
  `../src/lib/x.ts` olarak import edilir (`device.test.mjs` deseni).
- Küçük metin eşiği **4.5:1**; anlamlı grafik öğe eşiği **3:1**.
- Kullanıcıya giden metin Türkçe (arayüz TR varsayılan); kod/yorum dili mevcut dosyalarla
  aynı (Türkçe yorum, İngilizce tanımlayıcı).
- Commit mesajları mevcut depo deseni: küçük harf önek (`feat:`, `fix:`, `docs:`).
- **Dosya yazımı:** bu depodaki UTF-8 dosyalar PowerShell `Set-Content`/`Out-File` ile
  yazılmaz (Türkçe karakterleri bozar); dosya araçları kullanılır.

## Review Focus

Aşağıdakiler şartnamenin ima ettiği ama hiçbir testin doğrudan kapsamadığı, sahada
ısıracak durumlar. Her biri ilgili görevin testine bağlandı.

1. **`localStorage` bozuk/elle değiştirilmiş** — `globe.state` geçersiz JSON ise sayfa
   yine de açılmalı (gece). → Görev 5.
2. **Bilinmeyen `theme` değeri** (eski sürümden `"dark"` gibi) — gece'ye düşmeli,
   çökmemeli. → Görev 5.
3. **`contrastText` aykırı girdi** — `#000000`, `#ffffff`, 3 haneli `#fff`,
   geçersiz dizgi. → Görev 1.
4. **Deprem rengi eşik sınırı** — tam 6.0 / 5.0 / 4.0 ve 3.9. → Görev 2.
5. **Veri rengi metin olarak açık zeminde** — `#94a3b8` gibi soluk tonlar gündüz
   kartlarında okunmuyordu. → Görev 4 ve 11.

---

### Task 1: `contrastText` — rozet metin rengi türetimi

**Files:**
- Create: `apps/web/src/lib/contrast-text.ts`
- Test: `apps/web/tests/contrast-text.test.mjs`

**Interfaces:**
- Produces: `CHIP_DARK`, `CHIP_LIGHT` (string sabitleri),
  `contrastRatio(a: string, b: string): number` ve
  `contrastText(backgroundColor: string): string` — `'#rgb'` veya `'#rrggbb'` alır,
  `CHIP_DARK` ya da `CHIP_LIGHT` döndürür (hangisi daha yüksek kontrast veriyorsa).

- [ ] **Adım 1: Başarısız testi yaz**

```js
import assert from 'node:assert/strict'
import test from 'node:test'

import { CHIP_DARK, CHIP_LIGHT, contrastText } from '../src/lib/contrast-text.ts'

test('açık zeminde koyu metin', () => {
  assert.equal(contrastText('#f5b44a'), CHIP_DARK) // sarı → siyah metin
  assert.equal(contrastText('#ffffff'), CHIP_DARK)
})

test('koyu zeminde açık metin', () => {
  assert.equal(contrastText('#64748b'), CHIP_LIGHT) // soluk gri-mavi → beyaz metin
  assert.equal(contrastText('#000000'), CHIP_LIGHT)
})

test('3 haneli hex kabul edilir', () => {
  assert.equal(contrastText('#fff'), CHIP_DARK)
  assert.equal(contrastText('#000'), CHIP_LIGHT)
})

test('seçilen metin her zaman 4.5:1 üstünde', () => {
  // Uygulamada kullanılan tüm veri renkleri
  const colors = [
    '#ef5f6b', '#f5754a', '#f5b44a', '#2fd4c4', '#f97316', '#94a3b8',
    '#ef4444', '#64748b', '#60a5fa', '#34d399', '#fbbf24', '#fb923c',
    '#a78bfa', '#22d3ee',
  ]
  for (const c of colors) {
    const text = contrastText(c)
    assert.ok(ratio(text, c) >= 4.5, `${c} → ${text} ${ratio(text, c).toFixed(2)}`)
  }
})

// test dosyasındaki bağımsız kontrast hesabı
function ratio(a, b) {
  const lum = (hex) => {
    const h = hex.replace('#', '')
    const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h
    const [r, g, bl] = [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16))
    const ch = (v) => {
      const c = v / 255
      return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
    }
    return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(bl)
  }
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}
```

- [ ] **Adım 2: Testin başarısız olduğunu doğrula**

Çalıştır: `cd apps/web; node --experimental-strip-types --test tests/contrast-text.test.mjs`
Beklenen: FAIL — `Cannot find module '../src/lib/contrast-text.ts'`

- [ ] **Adım 3: `contrast-text.ts` yaz**

```ts
/**
 * Veri rengi bir rozetin/zeminin üstüne yazılacak metnin rengini seçer.
 *
 * Neden gerekli: rozet metni tema token'ı (`text-bg`) ile yazılıyordu. Gece
 * temasında bg koyu olduğu için doğru sonuç veriyordu; gündüz temasında bg krem
 * olduğu için turuncu/teal zeminde okunmuyordu (ölçüldü: 1.49:1).
 * Metin rengi artık zemine göre türetilir, böylece rozet temadan bağımsız
 * kendi kendine yeterli olur.
 */

export const CHIP_DARK = '#0b0b0b'
export const CHIP_LIGHT = '#fbfaf7'

function toRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '')
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h
  const n = Number.parseInt(full, 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

function luminance(hex: string): number {
  const ch = (v: number) => {
    const c = v / 255
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
  }
  const [r, g, b] = toRgb(hex)
  return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b)
}

/** İki renk arasındaki WCAG kontrast oranı. */
export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

/** Verilen zemin rengi üstünde daha okunur olan metin rengini döndürür. */
export function contrastText(backgroundColor: string): string {
  return contrastRatio(CHIP_DARK, backgroundColor) >=
    contrastRatio(CHIP_LIGHT, backgroundColor)
    ? CHIP_DARK
    : CHIP_LIGHT
}
```

- [ ] **Adım 4: Testin geçtiğini doğrula**

Çalıştır: `cd apps/web; node --experimental-strip-types --test tests/contrast-text.test.mjs`
Beklenen: PASS, 4/4 test.

- [ ] **Adım 5: Testi `npm test` zincirine ekle**

`apps/web/package.json` → `"test"` betiğinde `tests/device.test.mjs` sonrasına
`tests/contrast-text.test.mjs` ekle.

- [ ] **Adım 6: Commit**

```bash
git add apps/web/src/lib/contrast-text.ts apps/web/tests/contrast-text.test.mjs apps/web/package.json
git commit -m "feat: rozet metin rengini zemine gore tureten contrastText"
```

---

### Task 2: `quakeColor` — temaya duyarlı deprem ölçeği

**Files:**
- Create: `apps/web/src/lib/quake-color.ts`
- Test: `apps/web/tests/quake-color.test.mjs`

**Interfaces:**
- Produces: `type Theme = 'night' | 'day'`, `QUAKE_SCALE` ve
  `quakeColor(mag: number, theme: Theme): string`. Görev 4, 10, 11 bunu tüketir.

> Not: `layers/earthquakes.ts` içindeki **harita** rengi değişmez; bu yardımcı yalnız
> arayüz (rozet/çubuk) içindir.

- [ ] **Adım 1: Başarısız testi yaz**

```js
import assert from 'node:assert/strict'
import test from 'node:test'

import { QUAKE_SCALE, quakeColor } from '../src/lib/quake-color.ts'

test('gece paleti mevcut harita renkleriyle aynı', () => {
  assert.equal(quakeColor(6.5, 'night'), '#ef5f6b')
  assert.equal(quakeColor(5.5, 'night'), '#f5754a')
  assert.equal(quakeColor(4.5, 'night'), '#f5b44a')
  assert.equal(quakeColor(3.1, 'night'), '#2fd4c4')
})

test('eşik sınırları', () => {
  assert.equal(quakeColor(6.0, 'night'), '#ef5f6b')
  assert.equal(quakeColor(5.99, 'night'), '#f5754a')
  assert.equal(quakeColor(5.0, 'night'), '#f5754a')
  assert.equal(quakeColor(4.99, 'night'), '#f5b44a')
  assert.equal(quakeColor(4.0, 'night'), '#f5b44a')
  assert.equal(quakeColor(3.9, 'night'), '#2fd4c4')
})

test('gündüz paleti koyulaştırılmış, ölçek sırası korunur', () => {
  assert.equal(quakeColor(6.5, 'day'), '#b5362a')
  assert.equal(quakeColor(5.5, 'day'), '#a8461a')
  assert.equal(quakeColor(4.5, 'day'), '#8a5608')
  assert.equal(quakeColor(3.1, 'day'), '#0d6b64')
})

test('ölçek dört basamak, azalan eşik', () => {
  assert.equal(QUAKE_SCALE.length, 4)
  assert.deepEqual(QUAKE_SCALE.map((s) => s.min), [6, 5, 4, 0])
})
```

- [ ] **Adım 2: Testin başarısız olduğunu doğrula**

Çalıştır: `cd apps/web; node --experimental-strip-types --test tests/quake-color.test.mjs`
Beklenen: FAIL — modül yok.

- [ ] **Adım 3: `quake-color.ts` yaz**

```ts
/**
 * Deprem magnitüd → arayüz rengi. Saf fonksiyon.
 *
 * Neden iki palet: aynı hex'ler haritada (koyu altlık üstünde) doğru, ama arayüz
 * rozetlerinde/çubuklarında gündüz temasının krem zemininde okunmuyor.
 * Gece değerleri haritayla birebir aynıdır (veri kodlaması bozulmaz).
 * Gündüz değerleri aynı tonun koyulaştırılmış hâlidir; hepsi krem zeminde
 * ≥4.5:1 ölçüldü.
 */

export type Theme = 'night' | 'day'

export const QUAKE_SCALE = [
  { min: 6, night: '#ef5f6b', day: '#b5362a' },
  { min: 5, night: '#f5754a', day: '#a8461a' },
  { min: 4, night: '#f5b44a', day: '#8a5608' },
  { min: 0, night: '#2fd4c4', day: '#0d6b64' },
] as const

export function quakeColor(mag: number, theme: Theme): string {
  const step =
    QUAKE_SCALE.find((s) => mag >= s.min) ?? QUAKE_SCALE[QUAKE_SCALE.length - 1]
  return theme === 'day' ? step.day : step.night
}
```

- [ ] **Adım 4: Testin geçtiğini doğrula**

Çalıştır: `cd apps/web; node --experimental-strip-types --test tests/quake-color.test.mjs`
Beklenen: PASS, 4/4.

- [ ] **Adım 5: `npm test` zincirine ekle ve commit**

`package.json`'daki test betiğine `tests/quake-color.test.mjs` ekle.

```bash
git add apps/web/src/lib/quake-color.ts apps/web/tests/quake-color.test.mjs apps/web/package.json
git commit -m "feat: deprem rengini temaya duyarli hale getiren quakeColor"
```

---

### Task 3: Palet katmanı — gece değerleri + gündüz bloğu

**Files:**
- Modify: `apps/web/src/index.css:7-28` (`@theme` bloğu), dosya sonuna yeni bloklar
- Modify: `apps/web/tests/contrast.mjs` (paleti CSS'ten okur)
- Modify: `apps/web/index.html:7-8` (`color-scheme` metası silinir)

**Interfaces:**
- Produces: `[data-theme='day']` CSS bloğu; `--color-data-muted`,
  `--color-data-warm`, `--color-data-alert` (Görev 4 ve 11 tüketir);
  `.timeline-range` (Görev 8).

- [ ] **Adım 1: `index.css` içindeki `@theme` bloğunu gece paletiyle değiştir**

Mevcut `--color-*` satırlarının **yerine** (font satırları kalır):

```css
@theme {
  --color-bg: #0b0b0b;
  --color-surface: #111111;
  --color-surface-2: #1a1a1a;
  --color-border: #252525;
  --color-border-strong: #3a3a3a;

  --color-text: #efede6;
  --color-text-dim: #8b8880;
  --color-text-strong: #fbfaf7;

  --color-accent: #d8d2c4;
  --color-accent-dim: #a8a294;
  --color-accent-soft: #242420;

  --color-warn: #d9a03c;
  --color-danger: #d45846;
  --color-ok: #8fa88a;

  /* Arayüzde METİN olarak kullanılan veri renkleri (harita renkleri değil) */
  --color-data-muted: #94a3b8;
  --color-data-warm: #f97316;
  --color-data-alert: #ef4444;

  --font-sans: 'Inter', system-ui, 'Segoe UI', Roboto, sans-serif;
  --font-mono: ui-monospace, 'JetBrains Mono', Consolas, monospace;
}
```

- [ ] **Adım 2: `@theme` bloğunun altına, katmansız gündüz bloğunu ekle**

```css
/*
 * Gündüz teması — katmansız blok.
 *
 * Neden katmansız: Tailwind `@theme` değişkenlerini `@layer theme { :root,:host{…} }`
 * içine yazar. CSS katman kuralı gereği katmansız kural katmanlıyı her zaman yener,
 * yani bu blok ek bir özgüllük hilesi gerektirmeden geçerli olur.
 * Bileşenlerdeki `bg-surface` / `text-dim` sınıfları değişmeden çalışır.
 */
[data-theme='day'] {
  color-scheme: light;

  --color-bg: #ede8dd;
  --color-surface: #f4f0e6;
  --color-surface-2: #e2dccd;
  --color-border: #d2cbbc;
  --color-border-strong: #bcb4a3;

  --color-text: #1a1813;
  --color-text-dim: #5f594c;
  --color-text-strong: #0d0c09;

  --color-accent: #1c647d;
  --color-accent-dim: #155568;
  --color-accent-soft: #dbe6e9;

  --color-warn: #825500;
  --color-danger: #a8331f;
  --color-ok: #2f6b45;

  --color-data-muted: #56616f;
  --color-data-warm: #a44a0a;
  --color-data-alert: #ad2f26;
}
```

Ayrıca `body` kuralından **önce** `:root { color-scheme: dark; }` ekle.

- [ ] **Adım 3: `index.html` metasını güncelle**

`apps/web/index.html:7` → `<meta name="color-scheme" content="dark" />` satırını sil
(CSS artık yönetiyor). `theme-color` metası **kalır**, değeri `#0b0b0b` yapılır.

`apps/web/public/manifest.webmanifest` **değişmez**: `background_color` / `theme_color`
gece değerinde kalır. Manifest çalışma anında değişmez; PWA açılış ekranı gece olur —
`TASARIM-TEMA.md` §5.5b'de kabul edilen sınır.

- [ ] **Adım 4: `contrast.mjs`'i CSS'ten okuyacak şekilde yeniden yaz**

Dosyanın başındaki sabit `C = { … }` nesnesi kaldırılır. Yerine:

```js
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const here = dirname(fileURLToPath(import.meta.url))
const css = readFileSync(join(here, '..', 'src', 'index.css'), 'utf8')

/** Bir CSS metninden --color-* değerlerini çıkarır. */
function readPalette(block) {
  const out = {}
  for (const m of block.matchAll(/--color-([\w-]+):\s*(#[0-9a-fA-F]{3,8})/g)) {
    out[m[1]] = m[2]
  }
  return out
}

const themeBlock = css.slice(css.indexOf('@theme'), css.indexOf('[data-theme'))
const dayBlock = css.slice(css.indexOf("[data-theme='day']"))

const PALETTES = {
  gece: readPalette(themeBlock),
  gunduz: readPalette(dayBlock),
}
```

Çift tanımları (her iki tema için aynı etiketlerle çalışır):

```js
const pairDefs = [
  ['text / bg', 'text', 'bg'],
  ['text / surface', 'text', 'surface'],
  ['text-strong / surface', 'text-strong', 'surface'],
  ['text-dim / bg', 'text-dim', 'bg'],
  ['text-dim / surface', 'text-dim', 'surface'],
  ['text-dim / surface-2', 'text-dim', 'surface-2'],
  ['accent / surface', 'accent', 'surface'],
  ['accent / accent-soft', 'accent', 'accent-soft'],
  ['warn / surface-2', 'warn', 'surface-2'],
  ['danger / surface', 'danger', 'surface'],
  ['ok / surface', 'ok', 'surface'],
  ['text / accent-soft', 'text', 'accent-soft'],
  ['data-muted / surface', 'data-muted', 'surface'],
]
```

`text-dim / surface@85` çifti alfa kompozisyonu gerektirdiği için mevcut `over()`
yardımcısıyla ayrıca eklenir (`PALETTES[ad].surface` → `PALETTES[ad].bg` üstüne %85).

Döngü her palet için çalışır; her satır `gece` / `gunduz` etiketiyle yazdırılır;
toplam **34** çift (17 × 2); biri kalırsa `process.exit(1)`.

Regresyon bölümü **değişmez** — eski hatalı hex'ler sabit kalır (geçmişi temsil ediyor).

- [ ] **Adım 5: Kontrast testini çalıştır**

Çalıştır: `cd apps/web; node tests/contrast.mjs`
Beklenen: `34/34 çift AA eşiğini geçiyor.` ve regresyonlar `YAKALANDI`.

> Beklenen en dar çiftler (doğrulandı): gece `danger/surface` **4.75**;
> gündüz `warn/surface-2` **4.73**.

- [ ] **Adım 6: Commit**

```bash
git add apps/web/src/index.css apps/web/index.html apps/web/tests/contrast.mjs
git commit -m "feat: gece/gunduz palet katmani, kontrast testi CSS'ten okuyor"
```

---

### Task 4: Veri rengi token'larının kontrast testi

**Files:**
- Create: `apps/web/tests/data-contrast.test.mjs`
- Modify: `apps/web/package.json` (test zinciri)

**Interfaces:**
- Consumes: `--color-data-*` (Görev 3), `contrastRatio`/`contrastText` (Görev 1),
  `quakeColor` (Görev 2).

- [ ] **Adım 1: Testi yaz**

```js
import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { contrastRatio, contrastText } from '../src/lib/contrast-text.ts'
import { quakeColor } from '../src/lib/quake-color.ts'

const here = dirname(fileURLToPath(import.meta.url))
const css = readFileSync(join(here, '..', 'src', 'index.css'), 'utf8')

function readPalette(block) {
  const out = {}
  for (const m of block.matchAll(/--color-([\w-]+):\s*(#[0-9a-fA-F]{3,8})/g)) {
    out[m[1]] = m[2]
  }
  return out
}

const palettes = {
  gece: readPalette(css.slice(css.indexOf('@theme'), css.indexOf('[data-theme'))),
  gunduz: readPalette(css.slice(css.indexOf("[data-theme='day']"))),
}

for (const [name, p] of Object.entries(palettes)) {
  test(`${name}: veri rengi token'lari yuzeyde 4.5:1`, () => {
    for (const key of ['data-muted', 'data-warm', 'data-alert']) {
      const r = contrastRatio(p[key], p.surface)
      assert.ok(r >= 4.5, `${name} ${key}: ${r.toFixed(2)}`)
    }
  })
}

for (const theme of ['night', 'day']) {
  test(`${theme}: deprem rengi zemin/yuzeyde 3:1 (grafik)`, () => {
    const p = palettes[theme === 'day' ? 'gunduz' : 'gece']
    for (const mag of [6.5, 5.5, 4.5, 3.1]) {
      const c = quakeColor(mag, theme)
      assert.ok(contrastRatio(c, p.bg) >= 3, `${theme} m${mag} bg`)
      assert.ok(contrastRatio(c, p.surface) >= 3, `${theme} m${mag} surface`)
    }
  })
}

test('rozet metni tum veri renklerinde okunur', () => {
  const cols = [
    '#ef5f6b', '#f5754a', '#f5b44a', '#2fd4c4',
    '#f97316', '#94a3b8', '#ef4444', '#64748b',
  ]
  for (const c of cols) assert.ok(contrastRatio(contrastText(c), c) >= 4.5, c)
})
```

- [ ] **Adım 2: Testi çalıştır — geçtiğini doğrula**

Çalıştır: `cd apps/web; node --experimental-strip-types --test tests/data-contrast.test.mjs`
Beklenen: PASS. (Palet Görev 3'te zaten doğru yazıldığı için bu test kırmızıya düşmez;
görevi olan şey **kilit**tir — ileride palet bozulursa yakalar.)

- [ ] **Adım 3: `npm test` zincirine ekle ve commit**

```bash
git add apps/web/tests/data-contrast.test.mjs apps/web/package.json
git commit -m "test: veri rengi tokenlari ve rozet metni kontrastini kilitle"
```

---

### Task 5: Tema durumu + ilk boyamada uygulama (FOUC yok)

**Files:**
- Modify: `apps/web/src/stores/appStore.ts:91-123` (tip), `:127-133` (varsayılan),
  `:207-212` (`partialize`), `:214-221` (`merge`)
- Modify: `apps/web/src/App.tsx`
- Modify: `apps/web/index.html` (`<head>` içine ön-betik)

**Interfaces:**
- Produces: `AppState.theme: Theme`, `AppState.setTheme(theme: Theme): void`,
  ve `appStore`'dan yeniden ihraç edilen `Theme` tipi.
  Görev 6, 7, 10, 11 tüketir.

- [ ] **Adım 1: Store'a tema alanı ekle**

`appStore.ts` import satırlarına:

```ts
import type { Theme } from '../lib/quake-color'
export type { Theme }
```

`AppState` tipine:

```ts
  theme: Theme
  setTheme: (theme: Theme) => void
```

İlk değerlere (`basemap: 'street'` yanına):

```ts
      // Varsayılan gece (kullanıcı kararı).
      theme: 'night',
```

Aksiyonlara (`setBasemap` yanına):

```ts
      setTheme: (theme) => set({ theme }),
```

`partialize`'a:

```ts
        theme: state.theme,
```

`merge` fonksiyonunda bilinmeyen değeri geceye düşür:

```ts
          theme: p.theme === 'day' ? 'day' : 'night',
```

- [ ] **Adım 2: `App.tsx`'e senkron effect ekle**

`import { lazy, Suspense } from 'react'` →
`import { lazy, Suspense, useEffect } from 'react'`

Bileşen gövdesine:

```tsx
  const theme = useAppStore((s) => s.theme)

  // Tema → DOM. Tek doğruluk kaynağı store; DOM onun yansıması.
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', theme === 'day' ? '#ede8dd' : '#0b0b0b')
  }, [theme])
```

- [ ] **Adım 3: `index.html`'e ön-betik ekle**

`<head>` içinde, **CSS bağlantısından önce**:

```html
    <!--
      İlk boyamadan önce temayı uygula: gündüz kullanıcısı bir kare bile gece
      görmez. zustand/persist formatı: {"state":{…},"version":0}
    -->
    <script>
      try {
        var raw = localStorage.getItem('globe.state')
        if (raw) {
          var saved = JSON.parse(raw)
          if (saved && saved.state && saved.state.theme === 'day') {
            document.documentElement.setAttribute('data-theme', 'day')
          }
        }
      } catch (e) {
        /* bozuk kayıt: gece varsayılanı ile devam */
      }
    </script>
```

- [ ] **Adım 4: Bozuk/aykırı kayıt davranışını elle doğrula**

Tarayıcı konsolunda sırayla:

```js
localStorage.setItem('globe.state', '{bozuk json')
location.reload()   // sayfa açılmalı, gece teması, konsolda hata fırlatmamalı

localStorage.setItem('globe.state', JSON.stringify({ state: { theme: 'dark' }, version: 0 }))
location.reload()   // bilinmeyen değer → gece'ye düşmeli

localStorage.setItem('globe.state', JSON.stringify({ state: { theme: 'day' }, version: 0 }))
location.reload()   // gündüz açılmalı, gece flaşı görünmemeli
```

Beklenen: üç durumda da sayfa açılır, tema doğru, konsolda hata yok.

- [ ] **Adım 5: Build geçtiğini doğrula**

```powershell
cd apps/web
$env:VITE_BASE_PATH = "/interactive-globe/"
$env:VITE_API_BASE  = "https://globe-api.globe-api.workers.dev"
npm run build
```
Beklenen: `tsc -b` hatasız, `vite build` tamamlanır.

- [ ] **Adım 6: Commit**

```bash
git add apps/web/src/stores/appStore.ts apps/web/src/App.tsx apps/web/index.html
git commit -m "feat: tema durumu, kalicilik ve ilk boyamada uygulama"
```

---

### Task 6: Üst çubukta tema şalteri + i18n

**Files:**
- Modify: `apps/web/src/components/TopBar.tsx:158` (dil grubunun üstü)
- Modify: `apps/web/src/i18n/locales/tr.json`, `en.json`

**Interfaces:**
- Consumes: `useAppStore((s) => s.theme)`, `s.setTheme` (Görev 5).
- Produces: i18n anahtarları `theme.label`, `theme.night`, `theme.day`.

- [ ] **Adım 1: i18n anahtarlarını ekle**

`tr.json` içinde `view` bloğunun **yanına**:

```json
  "theme": {
    "label": "Tema",
    "night": "Gece",
    "day": "Gündüz"
  },
```

`en.json` içinde karşılığı:

```json
  "theme": {
    "label": "Theme",
    "night": "Night",
    "day": "Day"
  },
```

- [ ] **Adım 2: `TopBar`'a grubu ekle**

Dil grubunun (`<div className="flex overflow-hidden rounded border border-border">`
bloğu) **üstüne**:

```tsx
        {/* Tema geçişi — mevcut HARİTA/TABLO ve dil gruplarıyla aynı desen.
            İki düğme + aria-pressed: tek düğmeli varyantta basılı durumun ne
            anlama geldiği belirsiz kalıyordu. */}
        <div
          role="group"
          aria-label={t('theme.label')}
          className="flex overflow-hidden rounded border border-border"
        >
          {(['night', 'day'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setTheme(mode)}
              aria-pressed={theme === mode}
              aria-label={t(`theme.${mode}`)}
              title={t(`theme.${mode}`)}
              className={`min-h-6 px-2 py-1 text-[11px] transition-colors ${
                theme === mode
                  ? 'bg-accent-soft text-accent'
                  : 'text-text-dim hover:text-text'
              }`}
            >
              {/* Dar ekranda yalnız ikon; aria-label tam metni taşıyor. */}
              <span aria-hidden="true">{mode === 'night' ? '☾' : '☀'}</span>
              <span className="ml-1 hidden sm:inline">{t(`theme.${mode}`)}</span>
            </button>
          ))}
        </div>
```

Bileşen gövdesine selector'ları ekle:

```tsx
  const theme = useAppStore((s) => s.theme)
  const setTheme = useAppStore((s) => s.setTheme)
```

- [ ] **Adım 3: Build + görsel doğrulama**

`cd apps/web; npm run build` hatasız olmalı. Sonra `npm run dev` ile 390 px genişlikte
ikon-only, geniş ekranda metinli olduğunu ve `aria-pressed` değerinin doğru düğmede
`true` olduğunu DevTools'ta doğrula.

- [ ] **Adım 4: Commit**

```bash
git add apps/web/src/components/TopBar.tsx apps/web/src/i18n/locales/tr.json apps/web/src/i18n/locales/en.json
git commit -m "feat: ust cubukta gece/gunduz salteri"
```

---

### Task 7: Cesium arka planı temayı izlesin

**Files:**
- Modify: `apps/web/src/components/GlobeView.tsx:224` ve bileşen gövdesine effect

**Interfaces:**
- Consumes: `useAppStore((s) => s.theme)`.

- [ ] **Adım 1: Sabit hex'i CSS değişkeninden oku**

`GlobeView.tsx:224` satırını değiştir:

```ts
    // Tema arka planı CSS'ten okunur (palet tek kaynak: index.css).
    viewer.scene.backgroundColor = Color.fromCssColorString(
      getComputedStyle(document.documentElement).getPropertyValue('--color-bg').trim() ||
        '#0b0b0b',
    )
```

- [ ] **Adım 2: Tema değişince yeniden uygula**

Bileşen gövdesine (`useEffect` zaten import edilmiş):

```tsx
  const theme = useAppStore((s) => s.theme)

  // Sahne arka planı tema değişince güncellenmeli: requestRenderMode açıkken
  // kendiliğinden yeniden çizilmez.
  useEffect(() => {
    const viewer = viewerRef.current
    if (!viewer || viewer.isDestroyed()) return
    viewer.scene.backgroundColor = Color.fromCssColorString(
      getComputedStyle(document.documentElement).getPropertyValue('--color-bg').trim() ||
        '#0b0b0b',
    )
    viewer.scene.requestRender()
  }, [theme])
```

- [ ] **Adım 3: Doğrula**

`npm run dev` → şaltere bas → küre dışındaki zemin renginin değiştiğini gör.
DevTools konsolunda 4xx olmamalı.

- [ ] **Adım 4: Commit**

```bash
git add apps/web/src/components/GlobeView.tsx
git commit -m "feat: Cesium sahne arka plani temayi izliyor"
```

---

### Task 8: Zaman çubuğu kaydırıcısını token'a bağla

**Files:**
- Modify: `apps/web/src/index.css` (`.timeline-range` sınıfı)
- Modify: `apps/web/src/components/TimelineBar.tsx:71-76`

- [ ] **Adım 1: Sınıfı CSS'e ekle**

`index.css` sonuna:

```css
/*
 * Zaman çubuğu kaydırıcısı.
 *
 * Neden CSS'te: gölge rengi daha önce Tailwind arbitrary value içinde sabit
 * rgba(47,212,196,.18) olarak yazılıydı; tema token'ı kullanamıyordu.
 */
.timeline-range {
  appearance: none;
  accent-color: var(--color-accent);
}
.timeline-range::-webkit-slider-thumb {
  appearance: none;
  height: 12px;
  width: 12px;
  border-radius: 9999px;
  background: var(--color-accent);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--color-accent) 18%, transparent);
}
.timeline-range::-moz-range-thumb {
  height: 12px;
  width: 12px;
  border: 0;
  border-radius: 9999px;
  background: var(--color-accent);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--color-accent) 18%, transparent);
}
```

- [ ] **Adım 2: Tailwind sınıflarını değiştir**

`TimelineBar.tsx:71-76` içindeki uzun `[&::-webkit-slider-thumb]` zincirini
şununla değiştir:

```tsx
            className="timeline-range h-1.5 w-full cursor-pointer rounded-full bg-surface-2"
```

- [ ] **Adım 3: Doğrula**

`npm run dev` → kaydırıcı gece kemik renginde, gündüz petrol renginde olmalı;
sürükleme çalışmalı; `aria-label` korunmalı.

- [ ] **Adım 4: Commit**

```bash
git add apps/web/src/index.css apps/web/src/components/TimelineBar.tsx
git commit -m "fix: zaman cubugu kaydiricisi tema tokeni kullaniyor"
```

---

### Task 9: Harita üstündeki atıf ve imleç çipi

**Files:**
- Modify: `apps/web/src/components/GlobeView.tsx:737-762`

- [ ] **Adım 1: Atıf satırına zemin çipi ver**

`GlobeView.tsx:739` sınıfını değiştir:

```tsx
        <div className="pointer-events-none absolute bottom-9 left-3 z-10 max-w-[52%] rounded-sm bg-bg/70 px-1.5 py-0.5 text-[9px] leading-tight text-text-dim backdrop-blur-sm">
```

> Gerekçe (ölçüldü): atıf metni zeminsizken gece+sokak altlığında **2.54:1**.
> Çip, hangi altlık açık/koyu olursa olsun okunurluğu garanti eder. Atıf **yasal
> zorunluluk** (Sentinel-2 = CC BY-NC-SA 4.0). `/85` opaklığı kaldırıldı.

- [ ] **Adım 2: İmleç çipini aynı zemine getir**

`GlobeView.tsx:745` sınıfında `bg-surface/80` → `bg-bg/80`:

```tsx
      <div className="pointer-events-none absolute bottom-3 left-3 z-10 rounded border border-border bg-bg/80 px-2 py-1 font-mono text-[11px] text-text-dim backdrop-blur">
```

> Neden `surface` değil `bg`: çip haritanın üstünde duruyor, panelin değil.

- [ ] **Adım 3: Hata bandı**

`GlobeView.tsx:760` sınıfında `bg-surface/85` → `bg-bg/85`.

- [ ] **Adım 4: Dört altlıkta elle doğrula**

`npm run dev` → her altlıkta (Uydu / Sentinel-2 / Koyu / Sokak) alt sol köşedeki atıf
metnini oku; gece ve gündüz temalarında tekrar et.

- [ ] **Adım 5: Commit**

```bash
git add apps/web/src/components/GlobeView.tsx
git commit -m "fix: harita ustu atif ve imlec cipi her altlikta okunur"
```

---

### Task 10: Deprem detay kartı + rozet metni

**Files:**
- Modify: `apps/web/src/components/QuakeDetailCard.tsx:1-13, 57-62`

**Interfaces:**
- Consumes: `contrastText` (Görev 1), `quakeColor`/`Theme` (Görev 2), `theme` (Görev 5).

- [ ] **Adım 1: Yerel `colorForMag` kopyasını kaldır, `quakeColor` kullan**

Dosyadaki `function colorForMag(...)` bloğunu **sil**; import ekle:

```ts
import { contrastText } from '../lib/contrast-text'
import { quakeColor } from '../lib/quake-color'
```

Bileşen gövdesine:

```tsx
  const theme = useAppStore((s) => s.theme)
```

`const color = colorForMag(quake.mag)` yerine:

```tsx
  const color = quakeColor(quake.mag, theme)
```

- [ ] **Adım 2: Rozet metnini türet**

`QuakeDetailCard.tsx:57-62` bloğunu:

```tsx
        <span
          className="grid h-9 w-9 shrink-0 place-items-center rounded font-mono text-[12px] font-bold"
          style={{ background: color, color: contrastText(color) }}
        >
```

> `text-bg` kaldırıldı: gündüz temasında bg krem olduğu için renkli zeminde
> okunmuyordu (ölçüldü: 1.49:1).

- [ ] **Adım 3: Görsel doğrula**

`npm run dev` → deprem işaretçisine tıkla → gece ve gündüzde rozet okunur olmalı.

- [ ] **Adım 4: Commit**

```bash
git add apps/web/src/components/QuakeDetailCard.tsx
git commit -m "fix: deprem rozeti metni zemine gore turetiliyor"
```

---

### Task 11: Yangın / kesinti kartları + özet + uydu noktaları

**Files:**
- Modify: `apps/web/src/components/FireDetailCard.tsx:48`
- Modify: `apps/web/src/components/OutageDetailCard.tsx:28`
- Modify: `apps/web/src/components/panels/EarthquakeSummary.tsx:9-15, 18, 28`
- Modify: `apps/web/src/components/panels/RightPanel.tsx:56-57`

**Interfaces:**
- Consumes: `--color-data-*` token'ları (Görev 3), `quakeColor`/`Theme` (Görev 2),
  `theme` (Görev 5).

- [ ] **Adım 1: Yangın kartı**

`FireDetailCard.tsx:48`:

```tsx
  const accent = isWildfire ? 'var(--color-data-warm)' : 'var(--color-data-muted)'
```

> Bugün `#f97316` / `#94a3b8` metin olarak kullanılıyor; gündüz yüzeyinde
> 2.46 / 2.25:1. Token'lar iki temada ≥4.5 veriyor.

- [ ] **Adım 2: Kesinti kartı**

`OutageDetailCard.tsx:28`:

```tsx
  const accent = outage.active ? 'var(--color-data-alert)' : 'var(--color-data-muted)'
```

- [ ] **Adım 3: Özet panelindeki kopyayı kaldır**

`EarthquakeSummary.tsx:9-15` içindeki `colorForMag` **silinir**; import ekle:

```ts
import { quakeColor, type Theme } from '../../lib/quake-color'
```

`buildBuckets` ikinci parametre olarak temayı alır:

```ts
function buildBuckets(minmag: number, theme: Theme) {
```

Fonksiyon gövdesindeki `return` satırında renk üretimi:

```ts
    return { lower, upper, label, color: quakeColor(isLast ? upper : lower, theme) }
```

Bileşende tema store'dan bir kez okunur ve çağrıya geçirilir (`useAppStore` bu dosyada
henüz import edilmiyor, eklenmeli):

```tsx
  const theme = useAppStore((s) => s.theme)
```

```ts
  const buckets = buildBuckets(minmag, theme)
```

> `upper` yalnızca ilk kovada `Infinity` olabilir ve o kova `isLast` değildir; yani
> `quakeColor` her zaman sonlu bir magnitüd alır. Birleştirme sırası ve etiketler
> mevcut davranışla aynı kalır.

- [ ] **Adım 4: Uydu noktaları**

`RightPanel.tsx:56-57`:

```ts
    { key: 'iss', label: 'ISS', present: Boolean(data.data.iss), color: 'var(--color-data-muted)' },
    { key: 'tiangong', label: 'TIANGONG', present: Boolean(data.data.tiangong), color: 'var(--color-data-warm)' },
```

- [ ] **Adım 5: Doğrula**

`npm run dev` → yangın ve kesinti işaretçilerine tıkla, iki temada etiket metnini oku.
Sol paneldeki deprem dağılım çubukları gündüz görünür olmalı.

- [ ] **Adım 6: Tam test + build**

```powershell
cd apps/web
npm test
npm run build
```
Beklenen: tüm testler PASS (watchlist + device + contrast + contrast-text +
quake-color + data-contrast), build hatasız.

- [ ] **Adım 7: Commit**

```bash
git add apps/web/src/components/FireDetailCard.tsx apps/web/src/components/OutageDetailCard.tsx apps/web/src/components/panels/EarthquakeSummary.tsx apps/web/src/components/panels/RightPanel.tsx
git commit -m "fix: yangin/kesinti/ozet/uydu renkleri iki temada okunur"
```

---

### Task 12: Yayın, canlı doğrulama, doküman senkronu

**Files:**
- Modify: `OTURUM_DEVRAN.md`, `OTURUM_KAYDI.md`, `TEZ.md` (§4.7, §4.8, şekil dizini)
- Modify: `figs/README.md`

- [ ] **Adım 1: Yayınla**

```bash
git push
```
GitHub Actions ~30-40 sn. Ardından:

```bash
git status --branch --short   # temiz + origin/main ile senkron
```

- [ ] **Adım 2: Canlıda doğrula (varsayma, ölç)**

- Gündüz tema seç → sayfayı yenile → **ilk kare gündüz** (gece flaşı yok)
- İki temada da şalter çalışıyor, `localStorage['globe.state']` içinde `theme` var
- Alt sol atıf satırı 4 altlıkta okunur
- Konsolda 4xx yok
- Lighthouse (gündüz modu, GPU'lu Chrome):

```powershell
$env:CHROME_PATH = "C:\Program Files\Google\Chrome\Application\chrome.exe"
npx lighthouse https://emirhanozturk3329-coder.github.io/interactive-globe/ --preset=desktop --chrome-flags="--headless=new --no-sandbox"
```
Beklenen: erişilebilirlik **100**. 100 değilse düzelt, raporu yazma.

- [ ] **Adım 3: Figürleri yenile**

- Mevcut 11 figür **gece** temasıyla yeniden alınır (`figs/README.md` prosedürü)
- **2 yeni figür**: `fig-12-gunduz-harita.png`, `fig-13-gunduz-tablo.png`
- `figs/README.md` tablosuna ekle

- [ ] **Adım 4: Dokümanları güncelle**

- `TEZ.md` §4.7 Erişilebilirlik: iki tema + 34 kontrast çifti
- `TEZ.md` §4.8 Performans: tema geçişinin maliyeti (CSS değişkeni, JS yok)
- `TEZ.md` Şekiller Dizini: 2 satır
- `OTURUM_DEVRAN.md`: yeni tuzaklar (`@theme` katman kuralı, rozet `text-bg` hatası,
  atıf kontrastı), değişen sayılar
- `OTURUM_KAYDI.md`: kararın hikâyesi (üç yön, altı palet, gözden geçiricinin bulduğu
  dört kontrast hatası)

- [ ] **Adım 5: Commit**

```bash
git add OTURUM_DEVRAN.md OTURUM_KAYDI.md TEZ.md figs/
git commit -m "docs: gece/gunduz temasi, olcumler ve yeni figurler"
git push
```

---

## Bağımlılık sırası

`1, 2` (saf fonksiyonlar) → `3` (palet) → `4` (kilit testi) → `5` (durum) →
`6, 7, 8, 9` (görsel) → `10, 11` (kartlar) → `12` (yayın).

Görev 1 ve 2 birbirinden bağımsız, paralel yürütülebilir.
Görev 6-9 birbirinden bağımsız (hepsi Görev 5'e bağlı), paralel yürütülebilir.
