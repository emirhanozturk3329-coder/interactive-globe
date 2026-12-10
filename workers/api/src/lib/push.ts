/**
 * Web Push (VAPID + RFC 8291 şifreleme) — harici bağımlılık olmadan.
 *
 * Neden elle: `web-push` gibi paketler Node'a özgü API'ler kullanıyor; Worker
 * ortamında `crypto.subtle` ile yapmak hem daha küçük hem de Workers'ın
 * kendi API'siyle uyumlu. Kod miktarı ~120 satır, karşılığında 0 KB bağımlılık.
 *
 * Doğruluk: RFC 8291 (Message Encryption for Web Push) + RFC 8188 (aes128gcm)
 * + RFC 8292 (VAPID). Test: tests/push-crypto.test.mjs (aes128gcm çözme turu).
 *
 * Not: Bu modül Node testlerinde de çalışır (crypto.subtle Node 15+ içinde var).
 */

const te = new TextEncoder()

/** base64url → Uint8Array */
export function b64urlToBytes(s: string): Uint8Array {
  const pad = s.length % 4 === 0 ? '' : '='.repeat(4 - (s.length % 4))
  const b64 = (s + pad).replace(/-/g, '+').replace(/_/g, '/')
  const bin = atob(b64)
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out
}

/** Uint8Array → base64url (dolgu yok) */
export function bytesToB64url(bytes: Uint8Array): string {
  let bin = ''
  for (const b of bytes) bin += String.fromCharCode(b)
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function concat(...parts: Uint8Array[]): Uint8Array {
  const total = parts.reduce((n, p) => n + p.length, 0)
  const out = new Uint8Array(total)
  let at = 0
  for (const p of parts) {
    out.set(p, at)
    at += p.length
  }
  return out
}

export type PushSubscription = {
  endpoint: string
  keys: { p256dh: string; auth: string }
}

/**
 * RFC 8291 uyarınca bir push mesajını şifreler.
 * Dönen gövde doğrudan `fetch(endpoint, { body })` olarak gönderilir.
 */
export async function encryptPayload(
  payload: Uint8Array,
  p256dhB64: string,
  authB64: string,
): Promise<Uint8Array> {
  const uaPublic = b64urlToBytes(p256dhB64) // 65 bayt, uncompressed P-256
  const authSecret = b64urlToBytes(authB64) // 16 bayt

  // 1) Sunucu (biz) geçici ECDH anahtarı üretiriz.
  const serverKeys = (await crypto.subtle.generateKey(
    { name: 'ECDH', namedCurve: 'P-256' } as never,
    true,
    ['deriveBits'],
  )) as unknown as CryptoKeyPair
  const serverPublicRaw = new Uint8Array(
    (await crypto.subtle.exportKey('raw', serverKeys.publicKey)) as ArrayBuffer,
  )

  // 2) Tarayıcının public anahtarı ile ECDH ortak sırrı.
  const uaPublicKey = await crypto.subtle.importKey(
    'raw',
    uaPublic,
    { name: 'ECDH', namedCurve: 'P-256' } as never,
    false,
    [],
  )
  const ecdhSecret = new Uint8Array(
    await crypto.subtle.deriveBits(
      // Workers tip tanımı `public` yerine `$public` bekliyor (DOM ile aynı çalışır).
      { name: 'ECDH', public: uaPublicKey } as unknown as SubtleCryptoDeriveKeyAlgorithm,
      serverKeys.privateKey,
      256,
    ),
  )

  // 3) auth_secret ile PRK türet (HKDF-Extract).
  const authInfo = concat(te.encode('WebPush: info\0'), uaPublic, serverPublicRaw)
  const prkKey = await crypto.subtle.importKey('raw', authSecret, 'HKDF', false, ['deriveBits'])
  const ikm = new Uint8Array(
    await crypto.subtle.deriveBits(
      { name: 'HKDF', hash: 'SHA-256', salt: ecdhSecret, info: authInfo },
      prkKey,
      256,
    ),
  )

  // 4) aes128gcm için salt + CEK + nonce.
  const salt = crypto.getRandomValues(new Uint8Array(16))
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

  // 5) AES-128-GCM ile şifrele. RFC 8188: son kayıt 0x02 ile işaretlenir.
  const aesKey = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt'])
  const record = concat(payload, new Uint8Array([2]))
  const ciphertext = new Uint8Array(
    await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, aesKey, record),
  )

  // 6) aes128gcm başlığı: salt(16) | rs(4) | idlen(1) | keyid(65)
  const rs = new Uint8Array(4)
  new DataView(rs.buffer).setUint32(0, 4096)
  const idLen = new Uint8Array([serverPublicRaw.length])

  return concat(salt, rs, idLen, serverPublicRaw, ciphertext)
}

/** VAPID `Authorization` başlığı üretir (RFC 8292, ES256). */
export async function vapidAuthHeader(
  endpoint: string,
  publicKeyB64: string,
  privateKeyB64: string,
  subject: string,
): Promise<string> {
  const audience = new URL(endpoint).origin
  const exp = Math.floor(Date.now() / 1000) + 12 * 60 * 60 // 12 saat

  const header = { typ: 'JWT', alg: 'ES256' }
  const payload = { aud: audience, exp, sub: subject }

  const enc = (o: unknown) => bytesToB64url(te.encode(JSON.stringify(o)))
  const unsigned = `${enc(header)}.${enc(payload)}`

  // ES256: private key = 32 bayt ham skaler (JWK "d").
  const jwk: JsonWebKey = {
    kty: 'EC',
    crv: 'P-256',
    x: bytesToB64url(b64urlToBytes(publicKeyB64).slice(1, 33)),
    y: bytesToB64url(b64urlToBytes(publicKeyB64).slice(33, 65)),
    d: privateKeyB64,
  }
  const key = await crypto.subtle.importKey(
    'jwk',
    jwk,
    { name: 'ECDSA', namedCurve: 'P-256' },
    false,
    ['sign'],
  )

  const sig = new Uint8Array(
    await crypto.subtle.sign(
      { name: 'ECDSA', hash: 'SHA-256' },
      key,
      te.encode(unsigned),
    ),
  )

  const jwt = `${unsigned}.${bytesToB64url(sig)}`
  return `vapid t=${jwt}, k=${publicKeyB64}`
}

/** Push servisine şifreli mesaj gönderir. */
export async function sendPush(
  sub: PushSubscription,
  payload: unknown,
  vapid: { publicKey: string; privateKey: string; subject: string },
): Promise<{ ok: boolean; status: number }> {
  const body = await encryptPayload(te.encode(JSON.stringify(payload)), sub.keys.p256dh, sub.keys.auth)
  const authorization = await vapidAuthHeader(
    sub.endpoint,
    vapid.publicKey,
    vapid.privateKey,
    vapid.subject,
  )

  const res = await fetch(sub.endpoint, {
    method: 'POST',
    headers: {
      Authorization: authorization,
      'Content-Encoding': 'aes128gcm',
      'Content-Type': 'application/octet-stream',
      TTL: '3600',
      Urgency: 'normal',
    },
    body,
  })

  return { ok: res.ok, status: res.status }
}

/** VAPID anahtar çifti üretir (bir kez; sonra wrangler secret olarak saklanır). */
export async function generateVapidKeys(): Promise<{ publicKey: string; privateKey: string }> {
  const pair = (await crypto.subtle.generateKey(
    { name: 'ECDSA', namedCurve: 'P-256' } as never,
    true,
    ['sign'],
  )) as unknown as CryptoKeyPair
  const pub = new Uint8Array((await crypto.subtle.exportKey('raw', pair.publicKey)) as ArrayBuffer)
  const jwk = (await crypto.subtle.exportKey('jwk', pair.privateKey)) as JsonWebKey
  return { publicKey: bytesToB64url(pub), privateKey: String(jwk.d) }
}
