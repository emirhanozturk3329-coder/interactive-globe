/**
 * buildSnapshot testleri — "uydurma veri yok" ilkesinin korunması.
 *
 * Bu fonksiyon modele verilen tek veri kaynağı. Boş veride ilgili satırı hiç
 * yazmamalı ki model o konuda konuşmasın. Sayılar da doğru aktarılmalı.
 */
import assert from 'node:assert/strict'
import test from 'node:test'

import { buildSnapshot } from '../src/providers/briefing.ts'

const NOW = Date.UTC(2026, 11, 6, 12, 0, 0)

const empty = { quakes: [], fires: [], outages: [], weather: [] }

const full = {
  quakes: [
    {
      id: 'a',
      mag: 6.2,
      place: 'Test A',
      time: NOW - 3600_000,
      updated: 0,
      lon: 0,
      lat: 0,
      depth: 10,
      url: '',
    },
    {
      id: 'b',
      mag: 3.1,
      place: 'Test B',
      time: NOW - 600_000,
      updated: 0,
      lon: 0,
      lat: 0,
      depth: 40,
      url: '',
    },
  ],
  fires: [
    {
      id: 'f',
      title: 'Fire',
      isWildfire: true,
      lon: 0,
      lat: 0,
      date: '',
      magnitude: 10,
      magnitudeUnit: 'acre',
      source: 'S',
      sourceUrl: '',
    },
  ],
  outages: [
    {
      id: 'o',
      locationCode: 'TR',
      locationName: 'Türkiye',
      lon: 0,
      lat: 0,
      cause: 'POWER_OUTAGE',
      type: 'NATIONWIDE',
      scope: null,
      description: null,
      startDate: '',
      endDate: null,
      active: true,
      linkedUrl: null,
    },
  ],
  weather: [
    {
      id: 'w',
      name: 'Ankara',
      lon: 0,
      lat: 0,
      temperature: 21,
      windSpeed: 5,
      windDirection: 90,
      weatherCode: 0,
      isDay: true,
    },
  ],
}

test('boş veri: deprem için "kayıt yok" yazılır', () => {
  const s = buildSnapshot(empty, 'tr', NOW)
  assert.match(s, /DEPREMLER: kayıt yok/)
})

test('boş veri: kesinti için "veri yok" yazılır', () => {
  const s = buildSnapshot(empty, 'tr', NOW)
  assert.match(s, /KESİNTİLER .*veri yok/)
})

test('boş veri: hava satırı HİÇ yazılmaz (uydurma sıcaklık olmasın)', () => {
  const s = buildSnapshot(empty, 'tr', NOW)
  assert.doesNotMatch(s, /HAVA/)
  assert.doesNotMatch(s, /°C/, 'sıcaklık değeri olmamalı')
})

test('boş veri: magnitüd değeri uydurulmaz', () => {
  const s = buildSnapshot(empty, 'tr', NOW)
  assert.doesNotMatch(s, /M\d/)
})

test('dolu veri: olay sayısı ve büyüklük dağılımı doğru', () => {
  const s = buildSnapshot(full, 'tr', NOW)
  assert.match(s, /2 olay/)
  assert.match(s, /M6\+: 1/)
  assert.match(s, /M<4: 1/)
})

test('dolu veri: en büyük deprem ve ortalama derinlik doğru', () => {
  const s = buildSnapshot(full, 'tr', NOW)
  assert.match(s, /En büyük: M6\.2/)
  assert.match(s, /ortalama derinlik 25 km/) // (10+40)/2
})

test('dolu veri: en yeni ayrıca raporlanır', () => {
  const s = buildSnapshot(full, 'tr', NOW)
  assert.match(s, /En yeni: M3\.1/)
})

test('dolu veri: yangın sayıları doğru', () => {
  const s = buildSnapshot(full, 'tr', NOW)
  assert.match(s, /1 olay \(1 gerçek yangın\)/)
})

test('dolu veri: devam eden kesinti işaretlenir', () => {
  const s = buildSnapshot(full, 'tr', NOW)
  assert.match(s, /1 devam ediyor/)
  assert.match(s, /\(sürüyor\)/)
})

test('İngilizce: anahtar alanlar İngilizce', () => {
  const s = buildSnapshot(full, 'en', NOW)
  assert.match(s, /EARTHQUAKES .*2 events/)
  assert.match(s, /avg depth 25 km/)
})

test('İngilizce boş veri: "no records" / "no data"', () => {
  const s = buildSnapshot(empty, 'en', NOW)
  assert.match(s, /EARTHQUAKES: no records/)
  assert.match(s, /OUTAGES .*no data/)
})

test('snapshot token bütçesine sığar (< 1200 karakter)', () => {
  assert.ok(buildSnapshot(full, 'tr', NOW).length < 1200)
})

test('dolu snapshot boş snapshot\'tan daha uzun (veri gerçekten eklenir)', () => {
  assert.ok(buildSnapshot(full, 'tr', NOW).length > buildSnapshot(empty, 'tr', NOW).length)
})
