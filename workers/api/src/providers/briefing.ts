/**
 * AI brifingi — Cloudflare Workers AI.
 *
 * Neden Workers AI: ayrı hesap/anahtar gerekmiyor, mevcut Cloudflare hesabının
 * `AI` binding'i ile çalışıyor. Ücretsiz katman günde 10.000 neuron
 * (bir brifing ~50-90 neuron → günde 100+ brifing).
 *
 * TASARIM KURALI (AGENTS.md): uydurma metrik yok. Modele yalnızca bizim
 * topladığımız gerçek veriler verilir ve "verilmeyen bilgiyi uydurma" talimatı
 * açıkça yazılır.
 */

import type { FireEvent } from './fires'
import type { OutageEvent } from './radar'
import type { Earthquake } from './usgs'
import type { WeatherPoint } from './weather'

/** Model kimliği — Workers AI kataloğundan. Türkçe kalitesi için 70B sınıfı. */
export const BRIEFING_MODEL = '@cf/meta/llama-3.3-70b-instruct-fp8-fast'

export type BriefingLang = 'tr' | 'en'

export type Briefing = {
  /** Modelin ürettiği kısa brifing metni (düz metin, madde işaretli). */
  text: string
  /** Modele verilen veri özeti — hata ayıklama ve şeffaflık için istemcide gösterilebilir. */
  snapshot: string
}

type AiResponse = { response?: string }

function nf(lang: BriefingLang, value: number, digits = 1): string {
  return value.toLocaleString(lang === 'tr' ? 'tr-TR' : 'en-US', {
    maximumFractionDigits: digits,
  })
}

function hoursAgo(iso: string | number, now: number): number {
  const at = typeof iso === 'number' ? iso : Date.parse(iso)
  return Math.max(0, Math.round((now - at) / 3_600_000))
}

/**
 * Veriyi modele verilecek KISA metne çevirir.
 * Tam listeler değil, istatistik: 8K token/dk benzeri sınırlara sığsın diye.
 */
export function buildSnapshot(
  data: {
    quakes: Earthquake[]
    fires: FireEvent[]
    outages: OutageEvent[]
    weather: WeatherPoint[]
  },
  lang: BriefingLang,
  now = Date.now(),
): string {
  const tr = lang === 'tr'
  const lines: string[] = []

  lines.push(`${tr ? 'Zaman' : 'Time'}: ${new Date(now).toISOString()}`)

  // --- Depremler ---
  const q = data.quakes
  if (q.length === 0) {
    lines.push(tr ? 'DEPREMLER: kayıt yok' : 'EARTHQUAKES: no records')
  } else {
    const buckets = { m6: 0, m5: 0, m4: 0, m3: 0 }
    for (const e of q) {
      if (e.mag >= 6) buckets.m6++
      else if (e.mag >= 5) buckets.m5++
      else if (e.mag >= 4) buckets.m4++
      else buckets.m3++
    }
    const largest = q.reduce((a, b) => (b.mag > a.mag ? b : a))
    const latest = q.reduce((a, b) => (b.time > a.time ? b : a))
    const avgDepth = q.reduce((s, e) => s + e.depth, 0) / q.length

    lines.push(
      `${tr ? 'DEPREMLER' : 'EARTHQUAKES'} (M2.5+, ${tr ? 'son 24 saat' : 'last 24h'}): ` +
        `${q.length} ${tr ? 'olay' : 'events'} | M6+: ${buckets.m6}, M5-5.9: ${buckets.m5}, ` +
        `M4-4.9: ${buckets.m4}, M<4: ${buckets.m3} | ` +
        `${tr ? 'ortalama derinlik' : 'avg depth'} ${nf(lang, avgDepth, 0)} km`,
    )
    lines.push(
      `  ${tr ? 'En büyük' : 'Largest'}: M${largest.mag.toFixed(1)} — ${largest.place} ` +
        `(${hoursAgo(largest.time, now)} ${tr ? 'saat önce' : 'h ago'})`,
    )
    if (latest.id !== largest.id) {
      lines.push(
        `  ${tr ? 'En yeni' : 'Latest'}: M${latest.mag.toFixed(1)} — ${latest.place} ` +
          `(${hoursAgo(latest.time, now)} ${tr ? 'saat önce' : 'h ago'})`,
      )
    }
  }

  // --- Yangınlar ---
  const f = data.fires
  const wildfires = f.filter((x) => x.isWildfire)
  lines.push(
    `${tr ? 'YANGINLAR' : 'WILDFIRES'} (${tr ? 'açık olaylar' : 'open events'}): ` +
      `${f.length} ${tr ? 'olay' : 'events'} (${wildfires.length} ${tr ? 'gerçek yangın' : 'wildfires'})`,
  )

  // --- İnternet kesintileri ---
  const o = data.outages
  if (o.length === 0) {
    lines.push(
      tr ? 'KESİNTİLER (son 30 gün): veri yok' : 'OUTAGES (last 30d): no data',
    )
  } else {
    const active = o.filter((x) => x.active).length
    lines.push(
      `${tr ? 'KESİNTİLER' : 'OUTAGES'} (${tr ? 'son 30 gün' : 'last 30d'}): ` +
        `${o.length} ${tr ? 'olay' : 'events'}, ${active} ${tr ? 'devam ediyor' : 'ongoing'}`,
    )
    for (const ev of o.slice(0, 3)) {
      lines.push(
        `  - ${ev.locationName}: ${ev.cause} / ${ev.type}` +
          (ev.endDate ? '' : tr ? ' (sürüyor)' : ' (ongoing)'),
      )
    }
  }

  // --- Hava ---
  const w = data.weather.filter((x) => x.temperature != null)
  if (w.length > 0) {
    const sorted = [...w].sort((a, b) => (b.temperature ?? 0) - (a.temperature ?? 0))
    const hottest = sorted.slice(0, 2)
    const coldest = sorted.slice(-2).reverse()
    const fmt = (p: WeatherPoint) => `${p.name} ${nf(lang, p.temperature ?? 0, 0)}°C`
    lines.push(
      `${tr ? 'HAVA' : 'WEATHER'} (${w.length} ${tr ? 'şehir' : 'cities'}): ` +
        `${tr ? 'en sıcak' : 'hottest'} ${hottest.map(fmt).join(', ')} | ` +
        `${tr ? 'en soğuk' : 'coldest'} ${coldest.map(fmt).join(', ')}`,
    )
  }

  return lines.join('\n')
}

function systemPrompt(lang: BriefingLang): string {
  if (lang === 'tr') {
    return [
      'Sen bir veri görselleştirme uygulamasının brifing asistanısın.',
      'Sana yalnızca uygulamanın gerçek veri özeti verilir.',
      'KURALLAR:',
      '1) Yalnızca verilen veriyi kullan. Verilmeyen bir sayı, olay veya tahmin UYDURMA.',
      '2) Veri bir konuda yoksa o konuda yorum yapma.',
      '3) 3-4 kısa madde yaz. Her madde tek cümle, en fazla 20 kelime.',
      '4) Her madde "- " ile başlasın. Başlık, selamlama, kapanış yazma.',
      '5) Abartma ve yorum katma; sayıları doğrudan aktar.',
      '6) Yanıtı SADECE Türkçe yaz.',
    ].join('\n')
  }
  return [
    'You are the briefing assistant of a data visualization app.',
    'You are given only the app\u2019s real data summary.',
    'RULES:',
    '1) Use only the given data. Do NOT invent numbers, events or predictions.',
    '2) If a topic has no data, say nothing about it.',
    '3) Write 3-4 short bullets. One sentence each, max 20 words.',
    '4) Each bullet starts with "- ". No title, greeting or closing.',
    '5) Do not exaggerate or editorialize; report the numbers as given.',
    '6) Answer ONLY in English.',
  ].join('\n')
}

/** Modelin döndürdüğü metni temizler (fazla boşluk, tırnak, markdown başlıkları). */
function clean(text: string): string {
  return text
    .replace(/^```[a-z]*$/gim, '')
    .replace(/^#{1,6}\s*/gm, '')
    .replace(/^\*{1,2}(.+?)\*{1,2}$/gm, '$1')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, 1200)
}

/**
 * Workers AI ile brifing üretir.
 * @throws Hata mesajı `Upstream ` ile başlarsa API 502 döner.
 */
export async function generateBriefing(
  ai: Ai,
  snapshot: string,
  lang: BriefingLang,
): Promise<string> {
  let result: AiResponse

  try {
    result = (await ai.run(BRIEFING_MODEL as never, {
      messages: [
        { role: 'system', content: systemPrompt(lang) },
        { role: 'user', content: snapshot },
      ],
      max_tokens: 320,
      temperature: 0.3,
    } as never)) as AiResponse
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    throw new Error(`Upstream Workers AI basarisiz: ${message}`)
  }

  const text = clean(result?.response ?? '')
  if (!text) {
    throw new Error('Upstream Workers AI bos yanit dondurdu.')
  }
  return text
}
