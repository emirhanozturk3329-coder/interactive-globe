/**
 * VAPID anahtar çifti üretir (bir kez çalıştırılır).
 *
 * Çıktıyı `wrangler secret put` ile yükle veya `.dev.vars`'a yaz.
 * Anahtarlar DEĞİŞTİRİLİRSE tüm mevcut push abonelikleri geçersiz olur
 * (tarayıcılar eski public key ile abone olduğu için).
 *
 * Çalıştırma:
 *   cd workers/api && node --experimental-strip-types scripts/gen-vapid.mjs
 */
import { generateVapidKeys } from '../src/lib/push.ts'

const { publicKey, privateKey } = await generateVapidKeys()

console.log('VAPID anahtar çifti üretildi.\n')
console.log('--- .dev.vars (yerel geliştirme) ---')
console.log(`VAPID_PUBLIC_KEY=${publicKey}`)
console.log(`VAPID_PRIVATE_KEY=${privateKey}`)
console.log('VAPID_SUBJECT=mailto:emirhanozturk3329@gmail.com')
console.log('\n--- üretim (wrangler secret) ---')
console.log(`npx wrangler secret put VAPID_PUBLIC_KEY   # ${publicKey}`)
console.log('npx wrangler secret put VAPID_PRIVATE_KEY  # (yukarıdaki private değer)')
console.log('npx wrangler secret put VAPID_SUBJECT')
