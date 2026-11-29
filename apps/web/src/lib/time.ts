/**
 * "12 dk önce" / "2 sa önce" biçiminde göreli zaman.
 * Intl.RelativeTimeFormat kullanır, yani seçili dile (TR/EN) uyar.
 */
export function formatRelative(pastMs: number, lang: string): string {
  const diff = pastMs - Date.now()
  const rtf = new Intl.RelativeTimeFormat(lang, { numeric: 'auto' })

  const minutes = Math.round(diff / 60_000)
  if (Math.abs(minutes) < 60) return rtf.format(minutes, 'minute')

  const hours = Math.round(diff / 3_600_000)
  if (Math.abs(hours) < 24) return rtf.format(hours, 'hour')

  return rtf.format(Math.round(diff / 86_400_000), 'day')
}
