import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import { useTle } from '../../hooks/useTle'
import { useAppStore } from '../../stores/appStore'
import { BriefingPanel } from './BriefingPanel'
import { FinancePanel } from './FinancePanel'
import { NewsPanel } from './NewsPanel'
import { WatchlistPanel } from './WatchlistPanel'

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-b border-border">
      <h3 className="px-3 py-2 text-[10px] font-medium uppercase tracking-[0.16em] text-text-dim">
        {title}
      </h3>
      <div className="px-3 pb-3">{children}</div>
    </section>
  )
}

function SatellitesPanel() {
  const { t } = useTranslation()
  const on = useAppStore((s) => s.layers.satellites)
  const isLive = useAppStore((s) => s.timeWindow.live)

  if (!on) return null

  // Geçmiş mode: TLE epoch'u bugüne ait olduğu için konum anlamsız olur.
  if (!isLive) {
    return (
      <div className="rounded border border-dashed border-border px-2 py-2 text-center text-[10px] leading-relaxed text-text-dim">
        {t('satellites.liveOnly')}
      </div>
    )
  }

  return <SatelliteList />
}

function SatelliteList() {
  const { t } = useTranslation()
  const { data, isLoading, isError } = useTle()

  if (isLoading) return <div className="text-[11px] text-text-dim">{t('common.loading')}</div>

  if (isError || !data) {
    return (
      <div className="rounded border border-dashed border-border px-2 py-3 text-center text-[11px] text-text-dim">
        {t('common.error')}
      </div>
    )
  }

  const all = [
    { key: 'iss', label: 'ISS', present: Boolean(data.data.iss), color: 'var(--color-data-muted)' },
    { key: 'tiangong', label: 'TIANGONG', present: Boolean(data.data.tiangong), color: 'var(--color-data-warm)' },
  ]
  const rows = all.filter((row) => row.present)

  // Veri geldi ama hicbir uydu yoksa: tek satir aciklama.
  if (rows.length === 0) {
    return (
      <div className="rounded border border-dashed border-border px-2 py-2 text-center text-[10px] leading-relaxed text-text-dim">
        {t('satellites.unavailable')}
      </div>
    )
  }

  return (
    <ul className="space-y-1">
      {rows.map((row) => (
        <li key={row.key} className="flex items-center gap-2 text-[11px]">
          <span
            className="h-1.5 w-1.5 shrink-0 rounded-full"
            style={{ background: row.color }}
          />
          <span className="text-text">{row.label}</span>
          <span className="ml-auto text-[9px] uppercase tracking-wide text-text-dim">
            {t('satellites.live')}
          </span>
        </li>
      ))}
    </ul>
  )
}

export function RightPanel() {
  const { t } = useTranslation()
  const visible = useAppStore((s) => s.ui.rightPanel)
  const togglePanel = useAppStore((s) => s.togglePanel)

  return (
    <aside
      className={
        'relative z-10 flex w-64 shrink-0 flex-col border-l border-border bg-surface/85 backdrop-blur transition-transform ' +
        // `-mr-64`: gizliyken düzenden tamamen çıkar (bkz. LeftPanel'deki not).
        (visible ? '' : '-mr-64 translate-x-full')
      }
    >
      <div className="flex items-center justify-between border-b border-border px-3 py-2">
        <h2 className="text-[10px] font-medium uppercase tracking-[0.16em] text-text-dim">
          {t('tabs.live')}
        </h2>
        <button
          type="button"
          onClick={() => togglePanel('rightPanel')}
          className="text-[11px] text-text-dim hover:text-text"
          aria-label={t('common.close')}
        >
          &rsaquo;
        </button>
      </div>

      <div className="scroll-thin flex-1 overflow-y-auto">
        <Section title={t('panels.briefing.title')}>
          <BriefingPanel />
        </Section>

        <Section title={t('panels.watchlist.title')}>
          <WatchlistPanel />
        </Section>

        <Section title={t('panels.finance.title')}>
          <FinancePanel />
        </Section>

        <Section title={t('layers.satellites')}>
          <SatellitesPanel />
        </Section>

        <Section title={t('panels.news.title')}>
          <NewsPanel />
        </Section>
      </div>
    </aside>
  )
}
