/**
 * Radar ülke-kodu çıkarma testleri.
 *
 * Neden önemli: Radar iki ayrı kırılımda olay veriyor.
 *  - ÜLKE düzeyi  → `locations: ["PF"]` dolu
 *  - ASN düzeyi   → `locations` BOŞ, ülke `asnsDetails[].location.code` içinde
 * Bu yedek olmadan olayların yaklaşık yarısı haritada görünmüyordu.
 */
import assert from 'node:assert/strict'
import test from 'node:test'

import { outageCountryCodes } from '../src/lib/outage-country.ts'

test('ülke düzeyi olay: locations kullanılır', () => {
  const codes = outageCountryCodes({ locations: ['PF'], asnsDetails: [] })
  assert.deepEqual(codes, ['PF'])
})

test('birden çok ülke tekilleştirilir', () => {
  const codes = outageCountryCodes({ locations: ['TR', 'TR', 'DE'] })
  assert.deepEqual(codes.sort(), ['DE', 'TR'])
})

test('küçük harfli kodlar büyütülür', () => {
  assert.deepEqual(outageCountryCodes({ locations: ['tr'] }), ['TR'])
})

test('ASN düzeyi olay: locations boş → asnsDetails ülkesi', () => {
  // Gerçek vaka: Movistar Kolombiya (AS3816) — locations boş geliyordu.
  const codes = outageCountryCodes({
    locations: [],
    asnsDetails: [
      {
        asn: '3816',
        name: 'COLOMBIA TELECOMUNICACIONES',
        location: { code: 'CO', name: 'Colombia' },
      },
    ],
  })
  assert.deepEqual(codes, ['CO'])
})

test('ASN listesindeki birden çok ülke tekilleştirilir', () => {
  const codes = outageCountryCodes({
    locations: [],
    asnsDetails: [
      { asn: '1', name: 'A', location: { code: 'US', name: 'United States' } },
      { asn: '2', name: 'B', location: { code: 'US', name: 'United States' } },
      { asn: '3', name: 'C', location: { code: 'CA', name: 'Canada' } },
    ],
  })
  assert.deepEqual(codes.sort(), ['CA', 'US'])
})

test('locations doluysa ASN ülkesi kullanılmaz (öncelik)', () => {
  const codes = outageCountryCodes({
    locations: ['FR'],
    asnsDetails: [{ asn: '1', name: 'X', location: { code: 'US', name: 'US' } }],
  })
  assert.deepEqual(codes, ['FR'])
})

test('hiçbir ülke yoksa boş dizi', () => {
  assert.deepEqual(outageCountryCodes({}), [])
  assert.deepEqual(outageCountryCodes({ locations: [], asnsDetails: [] }), [])
})

test('geçersiz kodlar (2 harf değil) elenir', () => {
  assert.deepEqual(outageCountryCodes({ locations: ['USA', '', '1A', 'TR'] }), ['TR'])
})

test('ASN detayında location yoksa atlanır', () => {
  const codes = outageCountryCodes({
    asnsDetails: [
      { asn: '1', name: 'A' },
      { asn: '2', name: 'B', location: { code: 'DE', name: 'Germany' } },
    ],
  })
  assert.deepEqual(codes, ['DE'])
})
