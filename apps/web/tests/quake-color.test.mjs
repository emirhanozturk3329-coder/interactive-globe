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
