/**
 * Cron (arka plan bildirim) mantığı testleri — sahte KV + enjekte edilen fetcher.
 *
 * Gerçek push gönderimi test edilmez (ağ gerekir); test edilenler:
 *  - abone yoksa deprem çekmeden durum ilerletme
 *  - eşleşme → gönderim çağrısı
 *  - 404/410 → ölü abone temizliği
 *  - hata → durum İLERLEMEZ (deprem kaçmasın)
 */
import assert from 'node:assert/strict'
import test from 'node:test'

import { bytesToB64url, generateVapidKeys } from '../src/lib/push.ts'
import { runOutagePushCheck } from '../src/lib/push-cron.ts'

/** Basit sahte KV — gerçek KV gibi `get(key, 'json')` destekler. */
function fakeKV(initial = {}) {
  const store = new Map(Object.entries(initial))
  return {
    async get(key, type) {
      if (!store.has(key)) return null
      const raw = store.get(key)
      // Gerçek KV `get(key, 'json')` çağrısında ayrıştırılmış nesne döndürür.
      if (type === 'json') {
        try {
          return JSON.parse(raw)
        } catch {
          return null
        }
      }
      return raw
    },
    async put(key, value) {
      store.set(key, value)
    },
    async delete(key) {
      store.delete(key)
    },
    _store: store,
  }
}

const NOW = Date.UTC(2026, 11, 10, 12, 0, 0)

const quake = (id, mag, lat, lon, time) => ({
  id,
  mag,
  lat,
  lon,
  place: 'test',
  time,
})

/** Push servisi çağrılarını yakalamak için fetch sahtelemesi. */
function stubFetch(status = 201) {
  const original = globalThis.fetch
  const calls = []
  globalThis.fetch = async (url) => {
    calls.push(String(url))
    return new Response(null, { status })
  }
  return {
    calls,
    restore: () => {
      globalThis.fetch = original
    },
  }
}

/**
 * Gerçek bir tarayıcı aboneliği üretir.
 *
 * Şifreleme gerçek P-256 anahtarı gerektirir; sahte base64 dizesi `importKey`
 * aşamasında hata verir (bu yüzden burada gerçek anahtar üretiyoruz).
 */
async function makeRealSub(overrides = {}) {
  const pair = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, [
    'deriveBits',
  ])
  const raw = new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey))
  const auth = crypto.getRandomValues(new Uint8Array(16))

  return {
    endpoint: 'https://fcm.googleapis.com/fcm/send/abc',
    keys: { p256dh: bytesToB64url(raw), auth: bytesToB64url(auth) },
    rules: [{ region: 'turkey', minMag: 4 }],
    lang: 'tr',
    createdAt: 1,
    ...overrides,
  }
}

const subWithRealKeys = await makeRealSub()

/** Gerçek VAPID anahtar çifti — imzalama geçerli bir P-256 anahtarı ister. */
const vapidKeys = await generateVapidKeys()

const envWithVapid = (kv) => ({
  CACHE: kv,
  VAPID_PUBLIC_KEY: vapidKeys.publicKey,
  VAPID_PRIVATE_KEY: vapidKeys.privateKey,
  VAPID_SUBJECT: 'mailto:test@example.com',
})

const state10MinAgo = () =>
  JSON.stringify({ lastCheckMs: NOW - 10 * 60 * 1000, lastRunAt: '', lastSent: 0 })

test('abone yoksa deprem çekilmez, durum yine de ilerler', async () => {
  const kv = fakeKV()
  let fetchCalls = 0
  const fetchQuakes = async () => {
    fetchCalls++
    return []
  }

  const result = await runOutagePushCheck({ CACHE: kv }, fetchQuakes, NOW)

  assert.equal(result.ok, true)
  assert.equal(fetchCalls, 0, 'abone yokken deprem çekilmemeli')

  const state = JSON.parse(kv._store.get('push:state:v1'))
  assert.equal(state.lastCheckMs, NOW)
})

test('eşleşen deprem -> push gönderilir', async () => {
  const kv = fakeKV({
    'push:subs:v1': JSON.stringify([subWithRealKeys]),
    'push:state:v1': state10MinAgo(),
  })
  const stub = stubFetch(201)

  try {
    const result = await runOutagePushCheck(
      envWithVapid(kv),
      async () => [quake('q1', 5.0, 39.0, 35.0, NOW - 60_000)],
      NOW,
    )

    assert.equal(result.checked, 1)
    assert.equal(result.matchedSubs, 1)
    assert.equal(result.sent, 1)
    assert.equal(stub.calls.length, 1, 'push servisine 1 istek')
    assert.ok(stub.calls[0].includes('fcm.googleapis.com'))
  } finally {
    stub.restore()
  }
})

test('eşleşmeyen deprem -> push gönderilmez', async () => {
  const kv = fakeKV({
    'push:subs:v1': JSON.stringify([subWithRealKeys]),
    'push:state:v1': state10MinAgo(),
  })
  const stub = stubFetch(201)

  try {
    // Kaliforniya — Türkiye kutusu dışında
    const result = await runOutagePushCheck(
      envWithVapid(kv),
      async () => [quake('q1', 5.0, 35.0, -120.0, NOW - 60_000)],
      NOW,
    )
    assert.equal(result.matchedSubs, 0)
    assert.equal(result.sent, 0)
    assert.equal(stub.calls.length, 0)
  } finally {
    stub.restore()
  }
})

test('eşik altı deprem -> push gönderilmez', async () => {
  const kv = fakeKV({
    'push:subs:v1': JSON.stringify([subWithRealKeys]),
    'push:state:v1': state10MinAgo(),
  })
  const stub = stubFetch(201)

  try {
    const result = await runOutagePushCheck(
      envWithVapid(kv),
      async () => [quake('q1', 3.0, 39.0, 35.0, NOW - 60_000)],
      NOW,
    )
    assert.equal(result.matchedSubs, 0)
    assert.equal(stub.calls.length, 0)
  } finally {
    stub.restore()
  }
})

test('pencere dışı (eski) deprem -> push gönderilmez', async () => {
  const kv = fakeKV({
    'push:subs:v1': JSON.stringify([subWithRealKeys]),
    'push:state:v1': state10MinAgo(),
  })
  const stub = stubFetch(201)

  try {
    // 1 saat önce olmuş ama pencere 10 dk (+ 5 dk örtüşme)
    const result = await runOutagePushCheck(
      envWithVapid(kv),
      async () => [quake('old', 6.0, 39.0, 35.0, NOW - 60 * 60 * 1000)],
      NOW,
    )
    assert.equal(result.matchedSubs, 0, 'eski deprem yeni sayılmamalı')
  } finally {
    stub.restore()
  }
})

test('410 dönen abonelik temizlenir', async () => {
  const kv = fakeKV({
    'push:subs:v1': JSON.stringify([subWithRealKeys]),
    'push:state:v1': state10MinAgo(),
  })
  const stub = stubFetch(410)

  try {
    const result = await runOutagePushCheck(
      envWithVapid(kv),
      async () => [quake('q1', 5.0, 39.0, 35.0, NOW - 60_000)],
      NOW,
    )
    assert.equal(result.pruned, 1)
    const subs = JSON.parse(kv._store.get('push:subs:v1'))
    assert.equal(subs.length, 0, 'ölü abone silinmeli')
  } finally {
    stub.restore()
  }
})

test('deprem çekme hatası -> durum İLERLEMEZ (deprem kaçmasın)', async () => {
  const kv = fakeKV({
    'push:subs:v1': JSON.stringify([subWithRealKeys]),
    'push:state:v1': state10MinAgo(),
  })
  const before = JSON.parse(kv._store.get('push:state:v1')).lastCheckMs

  const result = await runOutagePushCheck(
    envWithVapid(kv),
    async () => {
      throw new Error('Upstream 500')
    },
    NOW,
  )

  assert.equal(result.ok, false)
  const after = JSON.parse(kv._store.get('push:state:v1')).lastCheckMs
  assert.equal(after, before, 'durum değişmemeli')
})

test('VAPID yoksa gönderim yapılmaz', async () => {
  const kv = fakeKV({
    'push:subs:v1': JSON.stringify([subWithRealKeys]),
    'push:state:v1': state10MinAgo(),
  })

  const result = await runOutagePushCheck(
    { CACHE: kv },
    async () => [quake('q1', 5.0, 39.0, 35.0, NOW - 60_000)],
    NOW,
  )

  assert.equal(result.ok, false)
  assert.match(result.error, /VAPID/)
})

test('aynı deprem birden çok kurala takılsa da TEK push gider', async () => {
  const sub = await makeRealSub({
    rules: [
      { region: 'turkey', minMag: 4 },
      { region: 'europe', minMag: 2.5 }, // Türkiye kutusu Avrupa'nın içinde
    ],
  })
  const kv = fakeKV({ 'push:subs:v1': JSON.stringify([sub]), 'push:state:v1': state10MinAgo() })
  const stub = stubFetch(201)

  try {
    const result = await runOutagePushCheck(
      envWithVapid(kv),
      async () => [quake('q1', 5.0, 39.0, 35.0, NOW - 60_000)],
      NOW,
    )
    assert.equal(result.sent, 1)
    assert.equal(stub.calls.length, 1, 'abone başına tek push')
  } finally {
    stub.restore()
  }
})

test('KV yoksa hata döner (çökmez)', async () => {
  const result = await runOutagePushCheck({}, async () => [], NOW)
  assert.equal(result.ok, false)
  assert.match(result.error, /KV/)
})
