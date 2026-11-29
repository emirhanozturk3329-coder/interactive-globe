/**
 * Finans saglayicisi: doviz (Frankfurter) + kripto (CoinPaprika).
 *
 * Not: CoinGecko, Kraken ve Coinbase bu agdan erisilemiyor (TLS engeli),
 * bu yuzden anahtarsiz calisan CoinPaprika secildi. Cache ile aylik kotanin
 * cok altinda kalinir.
 */

import { fetchJson } from '../cache'

export type Quote = {
  symbol: string
  label: string
  value: number
  changePct?: number
}

export type FinanceResponse = {
  currencies: Quote[]
  crypto: Quote[]
  base: string
  updatedAt: string
}

type FrankfurterLatest = { base: string; date: string; rates: Record<string, number> }

type CoinPaprikaTicker = {
  id: string
  symbol: string
  quotes: Record<string, { price: number; percent_change_24h?: number }>
}

const CURRENCY_LABELS: Record<string, string> = {
  USD: 'USD/TRY',
  EUR: 'EUR/TRY',
  GBP: 'GBP/TRY',
  JPY: 'JPY/TRY',
}

const CRYPTO: { id: string; symbol: string }[] = [
  { id: 'btc-bitcoin', symbol: 'BTC' },
  { id: 'eth-ethereum', symbol: 'ETH' },
]

async function fetchCryptoQuote(id: string, symbol: string): Promise<Quote | null> {
  try {
    const data = await fetchJson<CoinPaprikaTicker>(
      `https://api.coinpaprika.com/v1/tickers/${id}?quotes=USD`,
    )
    const usd = data.quotes?.USD
    if (!usd) return null
    return {
      symbol,
      label: symbol,
      value: usd.price,
      changePct: usd.percent_change_24h,
    }
  } catch {
    return null
  }
}

export async function fetchFinance(): Promise<FinanceResponse> {
  const [fx, cryptoResults] = await Promise.all([
    fetchJson<FrankfurterLatest>(
      'https://api.frankfurter.dev/v1/latest?base=TRY&symbols=USD,EUR,GBP,JPY',
    ),
    Promise.all(CRYPTO.map((c) => fetchCryptoQuote(c.id, c.symbol))),
  ])

  // Frankfurter "1 TRY = X USD" verir; kullaniciya "1 USD = ? TRY" gostermek icin ters cevrilir.
  const currencies: Quote[] = Object.entries(fx.rates)
    .filter(([code]) => CURRENCY_LABELS[code])
    .map(([code, rate]) => ({
      symbol: code,
      label: CURRENCY_LABELS[code],
      value: rate > 0 ? Number((1 / rate).toFixed(4)) : 0,
    }))

  const crypto = cryptoResults.filter((q): q is Quote => q !== null)

  return {
    base: 'TRY',
    currencies,
    crypto,
    updatedAt: new Date().toISOString(),
  }
}
