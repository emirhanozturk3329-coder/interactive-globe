/**
 * `color-scheme` cascade testi.
 *
 * Neden: `[data-theme='day'] { color-scheme: light }` ile `:root { color-scheme: dark }`
 * AYNI özgüllükte (0,1,0) ve ikisi de katmansız. Kazananı yalnızca kaynak sırası
 * belirler. `:root` sonra yazılırsa gündüz modunda koyu kazanır ve yerel <select>
 * açılır listesi, kaydırma çubuğu, form kontrolleri koyu kalır.
 *
 * Bu test gerçek cascade'i modeller: her `color-scheme` bildirimini bulur,
 * seçicinin özgüllüğünü hesaplar, en yüksek olanı (eşitlikte sonuncuyu) seçer.
 */

import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const css = readFileSync(join(here, '..', 'src', 'index.css'), 'utf8')

/** Yorumları çıkar (yorum içindeki örnek kurallar sayılmasın). */
const stripComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '')

/** Bir seçicinin özgüllüğünü kaba ama yeterli biçimde hesaplar: [id, class/attr, element]. */
function specificity(selector) {
  const sel = selector.trim()
  if (sel === '*' || sel === '') return [0, 0, 0]

  const ids = (sel.match(/#[\w-]+/g) ?? []).length
  // Sınıf, öznitelik, pseudo-class (:root, :not(...) içi ayrıca sayılır)
  const classes =
    (sel.match(/\.[\w-]+/g) ?? []).length +
    (sel.match(/\[[^\]]+\]/g) ?? []).length +
    (sel.match(/:(?!:)[\w-]+/g) ?? []).length
  // `:not(...)` parantezi içindekiler de özgüllüğe katılır
  const notInner = (sel.match(/:not\(([^)]*)\)/g) ?? []).join(' ')
  const innerClasses =
    (notInner.match(/\.[\w-]+/g) ?? []).length +
    (notInner.match(/\[[^\]]+\]/g) ?? []).length
  const innerElements = (notInner.match(/(^|[\s(>+~])([a-z][\w-]*)/g) ?? []).length

  const elements =
    (sel.match(/(^|[\s>+~])([a-z][\w-]*)/g) ?? []).length + innerElements

  return [ids, classes + innerClasses, elements]
}

const cmp = (a, b) => {
  for (let i = 0; i < 3; i++) {
    if (a[i] !== b[i]) return a[i] - b[i]
  }
  return 0
}

/**
 * `color-scheme` için day modunda kazanan değeri döndürür.
 * Day modunda <html> üzerinde `data-theme="day"` vardır; `html`/`:root` eşleşir,
 * `[data-theme='day']` eşleşir, `[data-theme='night']` eşleşmez.
 */
function winningColorScheme() {
  const clean = stripComments(css)
  const decls = []

  // Blokları kabaca gez: "seçici { ... }" (tek seviye; @theme/@layer içi ayrıca düzleştirilir)
  const flat = clean
    .replace(/@layer[^{]*\{/g, '')
    .replace(/@theme\s*\{/g, '')
    .replace(/\}/g, '}\n')

  const blockRe = /([^{}\n][^{}]*)\{([^{}]*)\}/g
  let m
  let order = 0
  while ((m = blockRe.exec(flat)) !== null) {
    const selector = m[1].trim()
    const body = m[2]
    const cs = body.match(/color-scheme\s*:\s*([\w-]+)/)
    if (cs) {
      decls.push({ selector, value: cs[1], order: order++ })
    }
  }

  const matches = (selector) => {
    const s = selector.trim()
    // :not([data-theme='day']) — day modunda eşleşmez
    if (/:not\(\s*\[data-theme=['"]day['"]\]\s*\)/.test(s)) return false
    // [data-theme='night'] — day modunda eşleşmez
    if (/\[data-theme=['"]night['"]\]/.test(s)) return false
    return true
  }

  const applicable = decls.filter((d) => matches(d.selector))
  assert.ok(applicable.length > 0, 'hiç color-scheme bildirimi bulunamadı')

  applicable.sort((a, b) => cmp(specificity(a.selector), specificity(b.selector)) || a.order - b.order)
  return applicable[applicable.length - 1].value
}

test('gündüz modunda color-scheme light kazanır', () => {
  assert.equal(winningColorScheme(), 'light')
})
