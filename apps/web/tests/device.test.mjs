import assert from 'node:assert/strict'
import test from 'node:test'

import {
  MOBILE_MAX_WIDTH,
  WEAK_CORE_COUNT,
  initialView,
  isLowEndDevice,
} from '../src/lib/device.ts'

test('geniş ekran + güçlü cihaz → harita', () => {
  assert.equal(isLowEndDevice({ width: 1920, cores: 8 }), false)
  assert.equal(initialView({ width: 1920, cores: 8 }), 'map')
})

test('küçük ekran → tablo', () => {
  assert.equal(isLowEndDevice({ width: MOBILE_MAX_WIDTH - 1, cores: 8 }), true)
  assert.equal(initialView({ width: 390, cores: 8 }), 'table')
})

test('tam eşik (900 px) harita tarafında kalır', () => {
  assert.equal(isLowEndDevice({ width: MOBILE_MAX_WIDTH, cores: 8 }), false)
})

test('az çekirdek → tablo', () => {
  assert.equal(isLowEndDevice({ width: 1920, cores: WEAK_CORE_COUNT - 1 }), true)
  assert.equal(initialView({ width: 1920, cores: 2 }), 'table')
})

test('çekirdek bilinmiyorsa bu kriter atlanır', () => {
  assert.equal(isLowEndDevice({ width: 1920, cores: undefined }), false)
  assert.equal(isLowEndDevice({ width: 1920, cores: 0 }), false)
})

test('saveData → tablo', () => {
  assert.equal(isLowEndDevice({ width: 1920, cores: 8, saveData: true }), true)
})

test('prefers-reduced-data → tablo', () => {
  assert.equal(isLowEndDevice({ width: 1920, cores: 8, prefersReducedData: true }), true)
})

test('yavaş bağlantı (2g/3g/slow-2g) → tablo', () => {
  for (const t of ['slow-2g', '2g', '3g']) {
    assert.equal(isLowEndDevice({ width: 1920, cores: 8, effectiveType: t }), true, t)
  }
})

test('4g bağlantı tek başına tablo gerektirmez', () => {
  assert.equal(isLowEndDevice({ width: 1920, cores: 8, effectiveType: '4g' }), false)
})
