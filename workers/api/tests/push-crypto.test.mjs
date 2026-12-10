/**
 * Web Push şifreleme testleri.
 *
 * Amaç: encryptPayload'un ürettiği aes128gcm gövdesini RFC 8188/8291'e göre
 * BAĞIMSIZ olarak çözebilmek. Çözülüyorsa şifreleme doğrudur; çözülmüyorsa
 * gerçek tarayıcılar da (Chrome/Firefox) mesajı gösteremez.
 */
import assert from 'node:assert/strict'
import test from 'node:test'

import {
  b64urlToBytes,
  bytesToB64url,
  encryptPayload,
  generateVapidKeys,
  vapidAuthHeader,
} from '../src/lib/push.ts'

const te = new TextEncoder()
const td = new TextDecoder()

function concat(...parts) {
  const total = parts.reduce((n, p) => n + p.length, 0)
  const out = new Uint8Array(total)
  let at = 0
  for (const p of parts) {
    out.set(p, at)
    at += p.length
  }
  return out
}

/**
 * Kayıt çözücü: aes128gcm gövdesini açar (RFC 8188).
 * Şifreleme kodundan BAĞIMSIZ yazıldı ki test gerçekten anlamlı olsun.
 */
async function decryptPayload(body, uaPrivate, uaPublic) {
  const salt = body.slice(0, 16)
  const rs = new DataView(body.buffer, body.byteOffset + 16, 4).getUint32(0)
  const idLen = body[20]
  const serverPublicRaw = body.slice(21, 21 + idLen)
  const ciphertext = body.slice(21 + idLen)

  assert.equal(rs, 4096, 'kayıt boyutu 4096 olmalı')

  // ECDH: tarayıcı özel anahtarı + sunucu public anahtarı
  const serverPublic = await crypto.subtle.importKey(
    'raw',
    serverPublicRaw,
    { name: 'ECDH', namedCurve: 'P-256' },
    false,
    [],
  )
  const ecdhSecret = new Uint8Array(
    await crypto.subtle.deriveBits({ name: 'ECDH', public: serverPublic }, uaPrivate, 256),
  )

  const authSecret = arguments[3]
  const authInfo = concat(te.encode('WebPush: info\0'), uaPublic, serverPublicRaw)
  const prkKey = await crypto.subtle.importKey('raw', authSecret, 'HKDF', false, ['deriveBits'])
  const ikm = new Uint8Array(
    await crypto.subtle.deriveBits(
      { name: 'HKDF', hash: 'SHA-256', salt: ecdhSecret, info: authInfo },
      prkKey,
      256,
    ),
  )

  const ikmKey = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits'])
  const cek = new Uint8Array(
    await crypto.subtle.deriveBits(
      { name: 'HKDF', hash: 'SHA-256', salt, info: te.encode('Content-Encoding: aes128gcm\0') },
      ikmKey,
      128,
    ),
  )
  const nonce = new Uint8Array(
    await crypto.subtle.deriveBits(
      { name: 'HKDF', hash: 'SHA-256', salt, info: te.encode('Content-Encoding: nonce\0') },
      ikmKey,
      96,
    ),
  )

  const aesKey = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['decrypt'])
  const plain = new Uint8Array(
    await crypto.subtle.decrypt({ name: 'AES-GCM', iv: nonce }, aesKey, ciphertext),
  )

  // Son bayt dolgu ayırıcısıdır (0x02); içeriği ondan önce.
  let end = plain.length - 1
  while (end >= 0 && plain[end] === 0) end--
  assert.equal(plain[end], 2, 'son kayıt 0x02 ile işaretli olmalı')
  return plain.slice(0, end)
}

test('base64url gidiş-dönüş', () => {
  const bytes = new Uint8Array([0, 1, 2, 250, 251, 252, 253, 254, 255])
  assert.deepEqual(Array.from(b64urlToBytes(bytesToB64url(bytes))), Array.from(bytes))
})

test('şifrelenen mesaj bağımsız çözücüyle açılabiliyor', async () => {
  // Tarayıcı tarafını taklit et: P-256 anahtar çifti + auth secret
  const ua = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, [
    'deriveBits',
  ])
  const uaPublicRaw = new Uint8Array(await crypto.subtle.exportKey('raw', ua.publicKey))
  const authSecret = crypto.getRandomValues(new Uint8Array(16))

  const payload = te.encode(JSON.stringify({ title: 'Test', body: 'M5.2 deprem' }))
  const body = await encryptPayload(payload, bytesToB64url(uaPublicRaw), bytesToB64url(authSecret))

  const plain = await decryptPayload(body, ua.privateKey, uaPublicRaw, authSecret)
  assert.deepEqual(JSON.parse(td.decode(plain)), { title: 'Test', body: 'M5.2 deprem' })
})

test('gövde yapısı RFC 8188 başlığına uyuyor', async () => {
  const ua = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, [
    'deriveBits',
  ])
  const uaPublicRaw = new Uint8Array(await crypto.subtle.exportKey('raw', ua.publicKey))
  const auth = crypto.getRandomValues(new Uint8Array(16))

  const body = await encryptPayload(te.encode('x'), bytesToB64url(uaPublicRaw), bytesToB64url(auth))

  assert.equal(body[20], 65, 'keyid uzunluğu 65 (uncompressed P-256)')
  assert.ok(body.length > 21 + 65, 'şifreli veri var')
})

test('her şifreleme farklı çıktı üretir (salt/anahtar rastgele)', async () => {
  const ua = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, [
    'deriveBits',
  ])
  const uaPublicRaw = new Uint8Array(await crypto.subtle.exportKey('raw', ua.publicKey))
  const auth = crypto.getRandomValues(new Uint8Array(16))

  const a = await encryptPayload(te.encode('x'), bytesToB64url(uaPublicRaw), bytesToB64url(auth))
  const b = await encryptPayload(te.encode('x'), bytesToB64url(uaPublicRaw), bytesToB64url(auth))

  assert.notDeepEqual(Array.from(a), Array.from(b))
})

test('VAPID anahtar çifti geçerli (public 65 bayt, private 32 bayt)', async () => {
  const keys = await generateVapidKeys()
  assert.equal(b64urlToBytes(keys.publicKey).length, 65)
  assert.equal(b64urlToBytes(keys.privateKey).length, 32)
})

test('VAPID Authorization başlığı ES256 JWT içeriyor', async () => {
  const keys = await generateVapidKeys()
  const header = await vapidAuthHeader(
    'https://fcm.googleapis.com/fcm/send/abc123',
    keys.publicKey,
    keys.privateKey,
    'mailto:test@example.com',
  )

  assert.match(header, /^vapid t=[\w-]+\.[\w-]+\.[\w-]+, k=[\w-]+$/)

  const jwt = header.match(/t=([^,]+)/)[1]
  const [h, p, s] = jwt.split('.')
  const head = JSON.parse(td.decode(b64urlToBytes(h)))
  const body = JSON.parse(td.decode(b64urlToBytes(p)))

  assert.equal(head.alg, 'ES256')
  assert.equal(head.typ, 'JWT')
  assert.equal(body.aud, 'https://fcm.googleapis.com', 'aud = endpoint origin')
  assert.equal(body.sub, 'mailto:test@example.com')
  assert.ok(body.exp > Math.floor(Date.now() / 1000), 'exp gelecekte')
  assert.equal(b64urlToBytes(s).length, 64, 'ES256 imzası 64 bayt (r||s)')
})
