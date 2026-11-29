/**
 * Haber saglayicisi: RSS beslemeleri (anahtar gerekmez).
 * GNews gibi servisler gunluk 100 istek siniri koydugu icin, sinirsiz calisan
 * RSS + basit ayristirma (parse) tercih edildi. Worker'da DOMParser yok,
 * bu yuzden hafif bir regex ayristirici kullanilir.
 */

export type NewsItem = {
  title: string
  link: string
  source: string
  publishedAt: string | null
}

export type NewsTopic = 'world' | 'technology' | 'science'

const FEEDS: Record<NewsTopic, { url: string; source: string }> = {
  world: { url: 'https://feeds.bbci.co.uk/news/world/rss.xml', source: 'BBC World' },
  technology: { url: 'https://feeds.bbci.co.uk/news/technology/rss.xml', source: 'BBC Tech' },
  science: { url: 'https://feeds.bbci.co.uk/news/science_and_environment/rss.xml', source: 'BBC Science' },
}

function decodeEntities(input: string): string {
  return input
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
}

function stripTags(input: string): string {
  return decodeEntities(input.replace(/<[^>]*>/g, '')).trim()
}

function extract(itemXml: string, tag: string): string | null {
  const match = itemXml.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, 'i'))
  if (!match) return null
  const raw = match[1]
  const cdata = raw.match(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/)
  return stripTags(cdata ? cdata[1] : raw)
}

export async function fetchNews(topic: NewsTopic, limit = 12): Promise<NewsItem[]> {
  const feed = FEEDS[topic] ?? FEEDS.world
  const res = await fetch(feed.url, { headers: { Accept: 'application/rss+xml,text/xml' } })
  if (!res.ok) throw new Error(`RSS ${res.status} (${feed.source})`)

  const xml = await res.text()
  const items = xml.match(/<item[\s\S]*?<\/item>/gi) ?? []

  return items
    .slice(0, limit)
    .map((itemXml) => ({
      title: extract(itemXml, 'title') ?? '',
      link: extract(itemXml, 'link') ?? '',
      source: feed.source,
      publishedAt: extract(itemXml, 'pubDate'),
    }))
    .filter((item) => item.title && item.link)
}
