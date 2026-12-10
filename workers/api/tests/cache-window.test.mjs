/**
 * Cache penceresi testleri.
 *
 * Bu mantık KV yazma sayısını belirliyor; ücretsiz plan günde 1.000 yazma.
 * Regresyon (eski hata): anahtar ham milisaniyeydi → zaman çubuğundaki her
 * hareket yeni anahtar üretiyordu (~20.400 olası anahtar).
 *
 * Çalıştırma: cd workers/api && npm test
 */
import assert from 'node:assert/strict'
import test from 'node:test'

import { earthquakeCacheWindow, MIN_PRECISE_MAG } from '../src/lib/cache-window.ts'

const DAY = 24 * 60 * 60 * 1000
const utc = (y, m, d) => Date.UTC(y, m - 1, d)
const NOW = utc(2026, 12, 10)

const win = (over = {}) =>
  earthquakeCacheWindow({
    from: utc(2020, 1, 15),
    to: utc(2020, 1, 16),
    minmag: 2.5,
    limit: 2000,
    now: NOW,
    ...over,
  })

test('arşiv: pencere aya yuvarlanır', () => {
  const w = win()
  assert.equal(w.archive, true)
  assert.equal(w.isLive, false)
  assert.equal(w.cacheFrom, utc(2020, 1, 1), 'ayın ilk günü')
  assert.equal(w.cacheTo, utc(2020, 2, 1) - 1, 'ayın son milisaniyesi')
  assert.equal(w.needsFilter, true)
})

test('arşiv: tek bir ay içindeki TÜM günler aynı anahtarı paylaşır', () => {
  const a = win({ from: utc(2020, 1, 1), to: utc(2020, 1, 2) })
  const b = win({ from: utc(2020, 1, 15), to: utc(2020, 1, 16) })
  const c = win({ from: utc(2020, 1, 31), to: utc(2020, 2, 1) - 1 })

  assert.equal(a.cacheFrom, b.cacheFrom)
  assert.equal(b.cacheFrom, c.cacheFrom)
  assert.equal(a.cacheTo, b.cacheTo)
  assert.equal(b.cacheTo, c.cacheTo)
})

test('arşiv: farklı aylar farklı anahtar üretir', () => {
  const jan = win({ from: utc(2020, 1, 15), to: utc(2020, 1, 16) })
  const feb = win({ from: utc(2020, 2, 15), to: utc(2020, 2, 16) })
  assert.notEqual(jan.cacheFrom, feb.cacheFrom)
})

test('arşiv: aylık pencere USGS limitini kullanır (veri kesilmesin)', () => {
  const w = win()
  assert.equal(w.cacheLimit, 20000)
})

test('arşiv + düşük magnitüd: aylık pencere KULLANILMAZ', () => {
  // minmag < 2.5'te bir ayda 20.000'den fazla olay olabilir → veri kesilirdi.
  const w = win({ minmag: MIN_PRECISE_MAG - 0.1 })
  assert.equal(w.needsFilter, false, 'hassas mod')
  assert.equal(w.cacheFrom, utc(2020, 1, 15), 'pencere değişmemeli')
  assert.equal(w.cacheTo, utc(2020, 1, 16))
  assert.equal(w.cacheLimit, 2000)
})

test('arşiv TTL: 7 gün', () => {
  assert.equal(win().ttlSeconds, 7 * 24 * 60 * 60)
})

test('canlı: 5 dakikalık kovaya yuvarlanır', () => {
  const from = NOW - DAY
  const to = NOW
  const w = win({ from, to })
  assert.equal(w.isLive, true)
  assert.equal(w.archive, false)
  assert.equal(w.cacheFrom % (5 * 60 * 1000), 0, '5 dk katı')
  assert.equal(w.cacheTo % (5 * 60 * 1000), 0)
  assert.ok(w.cacheFrom <= from, 'kovası istenen aralığı kapsar')
  assert.ok(w.cacheTo >= to)
})

test('canlı: hizalı pencere filtresiz geçer', () => {
  const to = Math.floor(NOW / (5 * 60 * 1000)) * (5 * 60 * 1000)
  const from = to - DAY
  const w = win({ from, to })
  assert.equal(w.needsFilter, false)
})

test('canlı TTL: 5 dakika', () => {
  const w = win({ from: NOW - DAY, to: NOW })
  assert.equal(w.ttlSeconds, 300)
})

test('son 7 günün geçmişi: hassas mod, TTL 1 saat', () => {
  // Arşiv eşiği 7 gün; 3 gün öncesi arşiv DEĞİL, canlı da değil.
  const to = NOW - 3 * DAY
  const from = to - DAY
  const w = win({ from, to })
  assert.equal(w.isLive, false)
  assert.equal(w.archive, false)
  assert.equal(w.needsFilter, false)
  assert.equal(w.cacheFrom, from)
  assert.equal(w.cacheTo, to)
  assert.equal(w.ttlSeconds, 3600)
})

test('regresyon: ham ms anahtarı ARTIK kullanılmıyor', () => {
  // Eski davranış: arşivde cacheFrom === from (ham ms) → her gün yeni anahtar.
  const w = win({ from: utc(2020, 1, 15), to: utc(2020, 1, 16) })
  assert.notEqual(w.cacheFrom, utc(2020, 1, 15), 'ham ms olmamalı')
})

test('bir ay içinde gün gün gezinmek ayda en fazla 2 anahtar üretir', () => {
  // Asıl risk buydu: klavyeyle gün gün ilerlemek. 30 gün → 30 değil 1-2 yazma.
  // Ay sınırını geçen son gün (31 Oca → 1 Şub) ikinci bir çift üretir:
  // pencere (Ocak, Şubat) olur. Veri kaybetmemek için pencere geniş tutuluyor;
  // 1 yerine 2 anahtar kabul edildi (kota açısından fark etmez).
  const keys = new Set()
  for (let d = utc(2020, 1, 1); d < utc(2020, 2, 1); d += DAY) {
    const w = win({ from: d, to: d + DAY })
    keys.add(`${w.cacheFrom}:${w.cacheTo}`)
  }
  assert.ok(keys.size <= 2, `${keys.size} anahtar üretildi, en fazla 2 bekleniyordu`)
})

test('tam süpürme (1970→2026) ~20.400 yerine ~1.400 anahtar', () => {
  // Not: ay sınırını geçen günler ikinci bir (ay, sonraki ay) çifti üretir;
  // bu yüzden tam süpürmede ay sayısının ~2 katı anahtar oluşur. Asıl kazanç
  // yukarıdaki testte: günlük gezinme ayda 1 yazmaya iniyor.
  const start = utc(1970, 1, 1)
  const end = utc(2026, 12, 1)
  const keys = new Set()
  for (let d = start; d < end; d += DAY) {
    const w = win({ from: d, to: d + DAY })
    keys.add(`${w.cacheFrom}:${w.cacheTo}`)
  }
  const gunSayisi = Math.round((end - start) / DAY)
  assert.ok(keys.size < gunSayisi / 10, `benzersiz anahtar ${keys.size} yetersiz azalma`)
  assert.ok(keys.size <= 1500, `anahtar sayısı ${keys.size} beklenenden yüksek`)
})
