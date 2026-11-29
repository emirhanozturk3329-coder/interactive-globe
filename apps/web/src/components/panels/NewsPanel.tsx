import { useTranslation } from 'react-i18next'

import { useNews } from '../../hooks/useNews'

export function NewsPanel() {
  const { t } = useTranslation()
  const { data, isLoading, isError } = useNews('world')
  const items = data?.data ?? []

  if (isLoading) {
    return <div className="text-[11px] text-text-dim">{t('common.loading')}</div>
  }

  if (isError) {
    return (
      <div className="rounded border border-dashed border-border px-2 py-3 text-center text-[11px] text-text-dim">
        {t('common.error')}
      </div>
    )
  }

  return (
    <ul className="space-y-2">
      {items.slice(0, 8).map((item) => (
        <li key={item.link}>
          <a
            href={item.link}
            target="_blank"
            rel="noreferrer"
            className="block text-[11px] leading-snug text-text transition-colors hover:text-accent"
          >
            {item.title}
          </a>
          <div className="mt-0.5 text-[9px] uppercase tracking-wide text-text-dim">
            {item.source}
            {item.publishedAt &&
              ` · ${new Date(item.publishedAt).toLocaleTimeString(undefined, {
                hour: '2-digit',
                minute: '2-digit',
              })}`}
          </div>
        </li>
      ))}
    </ul>
  )
}
