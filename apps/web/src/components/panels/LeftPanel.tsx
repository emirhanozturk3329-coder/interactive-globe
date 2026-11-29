import { useTranslation } from 'react-i18next'

import { useAppStore, type LayerId } from '../../stores/appStore'

const LAYER_ORDER: LayerId[] = [
  'earthquakes',
  'satellites',
  'flights',
  'fires',
  'weather',
  'outages',
]

/** Faz 1'de gerçekten veri bağlanacak katmanlar. Diğerleri "planlandı" olarak işaretlenir. */
const READY_LAYERS: LayerId[] = ['earthquakes', 'satellites']

function LayerRow({ layer }: { layer: LayerId }) {
  const { t } = useTranslation()
  const enabled = useAppStore((s) => s.layers[layer])
  const toggleLayer = useAppStore((s) => s.toggleLayer)
  const ready = READY_LAYERS.includes(layer)

  return (
    <button
      type="button"
      onClick={() => toggleLayer(layer)}
      className={`group flex w-full items-center gap-2 rounded px-2 py-1.5 text-left transition-colors ${
        enabled ? 'bg-accent-soft/60' : 'hover:bg-surface-2'
      }`}
    >
      <span
        className={`grid h-4 w-4 shrink-0 place-items-center rounded-sm border ${
          enabled
            ? 'border-accent bg-accent/20 text-accent'
            : 'border-border-strong text-transparent'
        }`}
      >
        <svg viewBox="0 0 12 12" className="h-2.5 w-2.5" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M2 6.5 4.5 9 10 3.5" />
        </svg>
      </span>

      <span className={`flex-1 text-[12px] ${enabled ? 'text-text' : 'text-text-dim'}`}>
        {t(`layers.${layer}`)}
      </span>

      {!ready && (
        <span className="rounded bg-surface-2 px-1 py-0.5 text-[9px] uppercase tracking-wide text-text-dim">
          {t('common.planned')}
        </span>
      )}
    </button>
  )
}

export function LeftPanel() {
  const { t } = useTranslation()
  const visible = useAppStore((s) => s.ui.leftPanel)
  const togglePanel = useAppStore((s) => s.togglePanel)

  return (
    <aside
      className={`relative z-10 flex w-52 shrink-0 flex-col border-r border-border bg-surface/85 backdrop-blur transition-transform ${
        visible ? '' : '-translate-x-full'
      }`}
    >
      <div className="flex items-center justify-between border-b border-border px-3 py-2">
        <h2 className="text-[10px] font-medium uppercase tracking-[0.16em] text-text-dim">
          {t('layers.title')}
        </h2>
        <button
          type="button"
          onClick={() => togglePanel('leftPanel')}
          className="text-[11px] text-text-dim hover:text-text"
          aria-label={t('common.close')}
        >
          ‹
        </button>
      </div>

      <div className="scroll-thin flex-1 space-y-0.5 overflow-y-auto p-2">
        {LAYER_ORDER.map((layer) => (
          <LayerRow key={layer} layer={layer} />
        ))}
      </div>

      <div className="border-t border-border px-3 py-2">
        <div className="mb-1 text-[9px] uppercase tracking-wide text-text-dim">
          {t('legend.magnitude')}
        </div>
        <div className="space-y-0.5">
          {[
            { label: '6.0+', color: '#ef5f6b' },
            { label: '5.0+', color: '#f5754a' },
            { label: '4.0+', color: '#f5b44a' },
            { label: '< 4.0', color: '#2fd4c4' },
          ].map((item) => (
            <div key={item.label} className="flex items-center gap-1.5">
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ background: item.color }}
              />
              <span className="font-mono text-[10px] text-text-dim">{item.label}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="border-t border-border px-3 py-2 text-[10px] text-text-dim">
        {t('timeline.placeholder')}
      </div>
    </aside>
  )
}
