import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import { useAppStore } from '../../stores/appStore'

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

function EmptyState({ text }: { text: string }) {
  return (
    <div className="rounded border border-dashed border-border px-2 py-3 text-center text-[11px] text-text-dim">
      {text}
    </div>
  )
}

export function RightPanel() {
  const { t } = useTranslation()
  const visible = useAppStore((s) => s.ui.rightPanel)
  const togglePanel = useAppStore((s) => s.togglePanel)

  const currenciesLabel = t('panels.finance.currencies')
  const plannedLabel = t('common.planned')

  return (
    <aside
      className={
        'relative z-10 flex w-64 shrink-0 flex-col border-l border-border bg-surface/85 backdrop-blur transition-transform ' +
        (visible ? '' : 'translate-x-full')
      }
    >
      <div className="flex items-center justify-between border-b border-border px-3 py-2">
        <span className="text-[10px] font-medium uppercase tracking-[0.16em] text-text-dim">
          {t('tabs.live')}
        </span>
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
          <EmptyState text={t('panels.briefing.empty')} />
        </Section>

        <Section title={t('panels.finance.title')}>
          <div className="space-y-2">
            <div className="text-[10px] uppercase tracking-wide text-text-dim">
              {currenciesLabel}
            </div>
            <EmptyState text={plannedLabel} />
          </div>
        </Section>

        <Section title={t('panels.news.title')}>
          <EmptyState text={t('panels.news.empty')} />
        </Section>
      </div>
    </aside>
  )
}
