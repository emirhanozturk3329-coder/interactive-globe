import { useTranslation } from 'react-i18next'

import { useFinance } from '../../hooks/useFinance'
import type { Quote } from '../../services/api'

function QuoteRow({ quote, currency }: { quote: Quote; currency: string }) {
  const change = quote.changePct
  const positive = (change ?? 0) >= 0

  return (
    <div className="flex items-baseline justify-between gap-2 py-0.5">
      <span className="text-[11px] font-medium text-text-dim">{quote.label}</span>
      <div className="flex items-baseline gap-1.5">
        <span className="font-mono text-[11px] text-text">
          {quote.value.toLocaleString(undefined, {
            maximumFractionDigits: quote.value < 10 ? 4 : 2,
            minimumFractionDigits: 2,
          })}
          {currency === 'TRY' && <span className="ml-0.5 text-[9px] opacity-60">₺</span>}
        </span>
        {change != null && (
          <span
            className={`font-mono text-[10px] ${positive ? 'text-ok' : 'text-danger'}`}
          >
            {positive ? '+' : ''}
            {change.toFixed(2)}%
          </span>
        )}
      </div>
    </div>
  )
}

export function FinancePanel() {
  const { t } = useTranslation()
  const { data, isLoading, isError } = useFinance()
  const payload = data?.data

  if (isLoading) {
    return <div className="text-[11px] text-text-dim">{t('common.loading')}</div>
  }

  if (isError || !payload) {
    return (
      <div className="rounded border border-dashed border-border px-2 py-3 text-center text-[11px] text-text-dim">
        {t('common.error')}
      </div>
    )
  }

  return (
    <div className="space-y-2.5">
      <div>
        <div className="mb-1 text-[10px] uppercase tracking-wide text-text-dim">
          {t('panels.finance.currencies')}
        </div>
        <div className="divide-y divide-border/60">
          {payload.currencies.map((quote) => (
            <QuoteRow key={quote.symbol} quote={quote} currency="TRY" />
          ))}
        </div>
      </div>

      {payload.crypto.length > 0 && (
        <div>
          <div className="mb-1 text-[10px] uppercase tracking-wide text-text-dim">
            {t('panels.finance.crypto')}
          </div>
          <div className="divide-y divide-border/60">
            {payload.crypto.map((quote) => (
              <QuoteRow key={quote.symbol} quote={quote} currency="USD" />
            ))}
          </div>
        </div>
      )}

      <div className="text-right text-[9px] text-text-dim">
        {new Date(payload.updatedAt).toLocaleTimeString(undefined, {
          hour: '2-digit',
          minute: '2-digit',
        })}
      </div>
    </div>
  )
}
