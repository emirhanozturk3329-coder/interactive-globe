/**
 * Watchlist saf mantığı için birim testleri.
 *
 * lib/watchlist.ts bilinçli olarak hiçbir uygulama modülüne bağımlı değil,
 * bu yüzden Node ile doğrudan çalıştırılabilir.
 *
 * Çalıştırma:
 *   node --experimental-strip-types tests/watchlist.test.mjs
 */
import assert from 'node:assert/strict'
import test from 'node:test'

import {
  REGIONS,
  evaluateRules,
  inRegion,
  matchesRule,
  MAX_SEEN_PER_RULE,
} from '../src/lib/watchlist.ts'

const q = (id, mag, lat, lon, place = id) => ({
  id,
  mag,
  lat,
  lon,
  place,
  time: Date.UTC(2026, 11, 6),
})

const rule = (over = {}) => ({
  id: 'r1',
  region: 'turkey',
  minMag: 4,
  enabled: true,
  createdAt: 0,
  ...over,
})

test('inRegion: Türkiye kutusu içi/dışı', () => {
  assert.equal(inRegion(39.0, 35.0, 'turkey'), true) // Ankara civarı
  assert.equal(inRegion(41.0, 29.0, 'turkey'), true) // İstanbul
  assert.equal(inRegion(51.5, -0.1, 'turkey'), false) // Londra
  assert.equal(inRegion(48.8, 2.3, 'europe'), true) // Paris
  assert.equal(inRegion(-33.9, 151.2, 'europe'), false) // Sidney
})

test('inRegion: dünya her yeri kapsar', () => {
  assert.equal(inRegion(0, 0, 'world'), true)
  assert.equal(inRegion(-89, 179, 'world'), true)
})

test('matchesRule: eşik magnitüdü dahil', () => {
  const r = rule({ minMag: 4 })
  assert.equal(matchesRule(q('a', 4.0, 39, 35), r), true)
  assert.equal(matchesRule(q('b', 3.9, 39, 35), r), false)
  assert.equal(matchesRule(q('c', 6.1, 39, 35), r), true)
})

test('matchesRule: bölge dışı eşik üstü olsa da eşleşmez', () => {
  const r = rule({ region: 'turkey', minMag: 4 })
  assert.equal(matchesRule(q('x', 7.0, 38.0, -122.0), r), false) // Kaliforniya
})

test('matchesRule: NaN magnitüd eşleşmez', () => {
  assert.equal(matchesRule(q('nan', Number.NaN, 39, 35), rule()), false)
})

test('evaluateRules: ilk gözlem taban çizgisi kurar, uyarı ÜRETMEZ', () => {
  const rules = [rule()]
  const quakes = [q('a', 5.0, 39, 35), q('b', 4.2, 40, 30)]
  const { alerts, seen } = evaluateRules(rules, quakes, {})

  assert.equal(alerts.length, 0, 'ilk açılışta bildirim yağmamalı')
  assert.deepEqual(seen.r1.sort(), ['a', 'b'])
})

test('evaluateRules: ikinci gözlemde yalnızca YENİ olay uyarı üretir', () => {
  const rules = [rule()]
  const first = evaluateRules(rules, [q('a', 5.0, 39, 35)], {})
  const second = evaluateRules(
    rules,
    [q('a', 5.0, 39, 35), q('c', 4.6, 38, 33)],
    first.seen,
  )

  assert.equal(second.alerts.length, 1)
  assert.equal(second.alerts[0].count, 1)
  assert.equal(second.alerts[0].fresh[0].id, 'c')
})

test('evaluateRules: aynı olay tekrar tekrar uyarı vermez', () => {
  const rules = [rule()]
  const s0 = evaluateRules(rules, [q('a', 5.0, 39, 35)], {}).seen
  const s1 = evaluateRules(rules, [q('a', 5.0, 39, 35)], s0)
  const s2 = evaluateRules(rules, [q('a', 5.0, 39, 35)], s1.seen)

  assert.equal(s1.alerts.length, 0)
  assert.equal(s2.alerts.length, 0)
})

test('evaluateRules: birden çok yeni olay tek uyarıda toplanır', () => {
  const rules = [rule()]
  const s0 = evaluateRules(rules, [], {}).seen
  const { alerts } = evaluateRules(rules, [q('a', 4.1, 39, 35), q('b', 5.3, 38, 33)], s0)

  assert.equal(alerts.length, 1)
  assert.equal(alerts[0].count, 2)
  assert.equal(alerts[0].strongest.id, 'b', 'en güçlü olay raporlanmalı')
})

test('evaluateRules: devre dışı kural değerlendirilmez', () => {
  const rules = [rule({ enabled: false })]
  const { alerts, seen } = evaluateRules(rules, [q('a', 6.0, 39, 35)], {})
  assert.equal(alerts.length, 0)
  assert.equal(seen.r1, undefined)
})

test('evaluateRules: birden çok kural birbirinden bağımsız', () => {
  const rules = [
    rule({ id: 'tr', region: 'turkey', minMag: 4 }),
    rule({ id: 'am', region: 'americas', minMag: 5 }),
  ]
  const quakes = [q('a', 4.5, 39, 35), q('b', 5.5, 38, -122)]
  const s0 = evaluateRules(rules, quakes, {}).seen
  assert.deepEqual(s0.tr, ['a'])
  assert.deepEqual(s0.am, ['b'])

  const { alerts } = evaluateRules(rules, [...quakes, q('c', 6.0, 40, 30)], s0)
  assert.equal(alerts.length, 1)
  assert.equal(alerts[0].ruleId, 'tr')
})

test('evaluateRules: iç içe bölgeler aynı olayı iki kez yakalar (bilinen davranış)', () => {
  // Türkiye kutusu Avrupa kutusunun içindedir. Bu yüzden bir Türkiye depremi
  // hem "Türkiye" hem "Avrupa" kuralına takılır. Arayüz yalnızca en güçlü
  // uyarıyı gösterdiği için kullanıcı tek bildirim görür; ama store'da iki
  // uyarı oluşur. Sınır kutuları yaklaşık olduğu için bu kabul edilmiş bir
  // durumdur (bkz. REGIONS üstündeki not).
  const rules = [
    rule({ id: 'tr', region: 'turkey', minMag: 5 }),
    rule({ id: 'eu', region: 'europe', minMag: 5 }),
  ]
  const s0 = evaluateRules(rules, [], {}).seen
  const { alerts } = evaluateRules(rules, [q('a', 6.0, 39, 35)], s0)

  assert.equal(alerts.length, 2)
  assert.deepEqual(alerts.map((a) => a.ruleId).sort(), ['eu', 'tr'])
})

test('evaluateRules: uyarılar en güçlü olay sırasına göre', () => {
  const rules = [
    rule({ id: 'r1', region: 'world', minMag: 3 }),
    rule({ id: 'r2', region: 'turkey', minMag: 3 }),
  ]
  const s0 = evaluateRules(rules, [], {}).seen
  const { alerts } = evaluateRules(
    rules,
    [q('weak', 3.2, 39, 35), q('strong', 6.8, 39, 35)],
    s0,
  )
  assert.equal(alerts.length, 2)
  // İki kural da aynı iki olayı yakalar; en güçlü M6.8 her ikisinde de başta.
  assert.equal(alerts[0].strongest.id, 'strong')
  assert.equal(alerts[1].strongest.id, 'strong')
})

test('evaluateRules: seen listesi sınırı aşmaz', () => {
  const rules = [rule({ region: 'world', minMag: 1 })]
  const many = Array.from({ length: MAX_SEEN_PER_RULE + 60 }, (_, i) =>
    q(`q${i}`, 2, 0, 0),
  )
  const s0 = evaluateRules(rules, many, {}).seen
  assert.equal(s0.r1.length, MAX_SEEN_PER_RULE)
})

test('REGIONS: her bölge geçerli bir kutu', () => {
  for (const [id, b] of Object.entries(REGIONS)) {
    assert.ok(b.minLat >= -90 && b.maxLat <= 90, `${id} enlem aralığı`)
    assert.ok(b.minLon >= -180 && b.maxLon <= 180, `${id} boylam aralığı`)
    assert.ok(b.maxLat > b.minLat, `${id} dikey sıralama`)
    assert.ok(b.maxLon > b.minLon, `${id} yatay sıralama`)
  }
})
