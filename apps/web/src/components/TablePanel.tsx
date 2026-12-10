import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { useEarthquakes, useTimeWindow } from '../hooks/useEarthquakes'
import { useFires } from '../hooks/useFires'
import { useOutages } from '../hooks/useOutages'
import { useWeather } from '../hooks/useWeather'
import { flyToPoint } from '../lib/camera'
import { useAppStore, type LayerId } from '../stores/appStore'

/**
 * Erişilebilir tablo görünümü.
 *
 * Neden gerekli: uygulamanın ana içeriği 3D Cesium haritası; bu bir WebGL
 * canvas'ıdır ve ekran okuyucu ile klavye kullanıcısı için HİÇBİR bilgi
 * taşımaz (Lighthouse bunu ölçmez, çünkü teknik olarak hata değildir).
 * Bu görünüm aynı veriyi HTML tabloları olarak sunar:
 *  - gerçek <table> / <caption> / <th scope="col">
 *  - klavyeyle gezilebilir satır işlemleri ("haritada göster")
 *  - canlı bölge duyurusu (aria-live) satır sayısı için
 *
 * Harita görünümü varsayılan kalır; bu görünüm üst çubuktaki düğmeyle açılır.
 */

type TabId = 'earthquakes' | 'fires' | 'outages' | 'weather'

/** Bir seferde gösterilecek en fazla satır (uzun aralıklarda tablo devasa olmasın). */
const MAX_ROWS = 200

function useTabVisibility() {
  const layers = useAppStore((s) => s.layers)
  const tabs: { id: TabId; available: boolean }[] = [
    { id: 'earthquakes', available: true },
    { id: 'fires', available: layers.fires },
    { id: 'outages', available: layers.outages },
    { id: 'weather', available: layers.weather },
  ]
  return tabs
}

/** Ortak "haritada göster" düğmesi — haritaya geçip noktaya uçar. */
function ShowOnMap({ lon, lat }: { lon: number; lat: number }) {
  const { t } = useTranslation()
  const setView = useAppStore((s) => s.setView)

  return (
    <button
      type="button"
      onClick={() => {
        setView('map')
        flyToPoint(lon, lat, 900_000, 1.2)
      }}
      className="rounded border border-border px-1.5 py-0.5 text-[10px] text-text-dim transition-colors hover:border-accent-dim hover:text-accent"
    >
      {t('table.showOnMap')}
    </button>
  )
}

function Empty({ text }: { text: string }) {
  return (
    <p className="rounded border border-dashed border-border px-3 py-6 text-center text-[12px] text-text-dim">
      {text}
    </p>
  )
}

function Loading() {
  const { t } = useTranslation()
  return <p className="px-3 py-6 text-center text-[12px] text-text-dim">{t('common.loading')}</p>
}

function EarthquakeTable() {
  const { t, i18n } = useTranslation()
  const { data, isLoading, isError } = useEarthquakes()
  const items = data?.data ?? []

  if (isLoading) return <Loading />
  if (isError) return <Empty text={t('common.error')} />
  if (items.length === 0) return <Empty text={t('summary.empty')} />

  const rows = items.slice(0, MAX_ROWS)
  const fmt = new Intl.DateTimeFormat(i18n.language, { dateStyle: 'short', timeStyle: 'short' })

  return (
    <>
      <table className="w-full border-collapse text-left text-[12px]">
        <caption className="px-1 pb-2 text-left text-[11px] text-text-dim">
          {t('table.quakeCaption', { count: items.length, shown: rows.length })}
        </caption>
        <thead>
          <tr className="border-b border-border-strong">
            <th scope="col" className="px-2 py-1.5 font-medium text-text-dim">
              {t('quake.magnitude')}
            </th>
            <th scope="col" className="px-2 py-1.5 font-medium text-text-dim">
              {t('table.place')}
            </th>
            <th scope="col" className="px-2 py-1.5 font-medium text-text-dim">
              {t('quake.depth')}
            </th>
            <th scope="col" className="px-2 py-1.5 font-medium text-text-dim">
              {t('quake.time')}
            </th>
            <th scope="col" className="px-2 py-1.5 font-medium text-text-dim">
              <span className="sr-only">{t('table.actions')}</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((q) => (
            <tr key={q.id} className="border-b border-border/50 hover:bg-surface-2/60">
              <th scope="row" className="px-2 py-1.5 font-mono font-semibold text-accent">
                {q.mag.toFixed(1)}
              </th>
              <td className="px-2 py-1.5 text-text">{q.place}</td>
              <td className="px-2 py-1.5 font-mono text-text-dim">{q.depth.toFixed(0)} km</td>
              <td className="px-2 py-1.5 text-text-dim">{fmt.format(new Date(q.time))}</td>
              <td className="px-2 py-1.5 text-right">
                <ShowOnMap lon={q.lon} lat={q.lat} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {items.length > MAX_ROWS && (
        <p className="px-1 py-1.5 text-[10px] text-text-dim">
          {t('table.truncated', { shown: MAX_ROWS, total: items.length })}
        </p>
      )}
    </>
  )
}

function FireTable() {
  const { t, i18n } = useTranslation()
  const { data, isLoading, isError } = useFires()
  const items = data?.data ?? []

  if (isLoading) return <Loading />
  if (isError) return <Empty text={t('common.error')} />
  if (items.length === 0) return <Empty text={t('table.noFires')} />

  const rows = items.slice(0, MAX_ROWS)
  const fmt = new Intl.DateTimeFormat(i18n.language, { dateStyle: 'short' })

  return (
    <table className="w-full border-collapse text-left text-[12px]">
      <caption className="px-1 pb-2 text-left text-[11px] text-text-dim">
        {t('table.fireCaption', { count: items.length })}
      </caption>
      <thead>
        <tr className="border-b border-border-strong">
          <th scope="col" className="px-2 py-1.5 font-medium text-text-dim">
            {t('table.title')}
          </th>
          <th scope="col" className="px-2 py-1.5 font-medium text-text-dim">
            {t('table.type')}
          </th>
          <th scope="col" className="px-2 py-1.5 font-medium text-text-dim">
            {t('fire.date')}
          </th>
          <th scope="col" className="px-2 py-1.5 font-medium text-text-dim">
            <span className="sr-only">{t('table.actions')}</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((f) => (
          <tr key={f.id} className="border-b border-border/50 hover:bg-surface-2/60">
            <th scope="row" className="px-2 py-1.5 font-normal text-text">
              {f.title}
            </th>
            <td className="px-2 py-1.5 text-text-dim">
              {f.isWildfire ? t('fire.typeWildfire') : t('fire.typePrescribed')}
            </td>
            <td className="px-2 py-1.5 text-text-dim">
              {Number.isNaN(Date.parse(f.date)) ? '—' : fmt.format(new Date(f.date))}
            </td>
            <td className="px-2 py-1.5 text-right">
              <ShowOnMap lon={f.lon} lat={f.lat} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function OutageTable() {
  const { t, i18n } = useTranslation()
  const { data, isLoading, isError } = useOutages()
  const items = data?.data ?? []

  if (isLoading) return <Loading />
  if (isError) return <Empty text={t('common.error')} />
  if (items.length === 0) return <Empty text={t('table.noOutages')} />

  const rows = items.slice(0, MAX_ROWS)
  const fmt = new Intl.DateTimeFormat(i18n.language, { dateStyle: 'short' })

  return (
    <>
      <table className="w-full border-collapse text-left text-[12px]">
        <caption className="px-1 pb-2 text-left text-[11px] text-text-dim">
          {t('table.outageCaption', { count: items.length })}
        </caption>
        <thead>
          <tr className="border-b border-border-strong">
            <th scope="col" className="px-2 py-1.5 font-medium text-text-dim">
              {t('table.country')}
            </th>
            <th scope="col" className="px-2 py-1.5 font-medium text-text-dim">
              {t('outage.cause')}
            </th>
            <th scope="col" className="px-2 py-1.5 font-medium text-text-dim">
              {t('outage.type')}
            </th>
            <th scope="col" className="px-2 py-1.5 font-medium text-text-dim">
              {t('outage.started')}
            </th>
            <th scope="col" className="px-2 py-1.5 font-medium text-text-dim">
              <span className="sr-only">{t('table.actions')}</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((o) => (
            <tr key={o.id} className="border-b border-border/50 hover:bg-surface-2/60">
              <th scope="row" className="px-2 py-1.5 font-normal text-text">
                {o.locationName}
              </th>
              <td className="px-2 py-1.5 text-text-dim">
                {t(`outage.causes.${o.cause}`, { defaultValue: o.cause })}
              </td>
              <td className="px-2 py-1.5 text-text-dim">
                {t(`outage.types.${o.type}`, { defaultValue: o.type })}
              </td>
              <td className="px-2 py-1.5 text-text-dim">
                {Number.isNaN(Date.parse(o.startDate)) ? '—' : fmt.format(new Date(o.startDate))}
              </td>
              <td className="px-2 py-1.5 text-right">
                <ShowOnMap lon={o.lon} lat={o.lat} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="px-1 py-1.5 text-[10px] text-text-dim">{t('outage.countryCenter')}</p>
    </>
  )
}

function WeatherTable() {
  const { t, i18n } = useTranslation()
  const { data, isLoading, isError } = useWeather()
  const items = data?.data ?? []

  if (isLoading) return <Loading />
  if (isError) return <Empty text={t('common.error')} />
  if (items.length === 0) return <Empty text={t('table.noWeather')} />

  const rows = [...items].sort((a, b) => (b.temperature ?? -99) - (a.temperature ?? -99))
  const num = (v: number | null, unit: string) =>
    v == null ? '—' : `${v.toLocaleString(i18n.language, { maximumFractionDigits: 0 })}${unit}`

  return (
    <table className="w-full border-collapse text-left text-[12px]">
      <caption className="px-1 pb-2 text-left text-[11px] text-text-dim">
        {t('table.weatherCaption', { count: items.length })}
      </caption>
      <thead>
        <tr className="border-b border-border-strong">
          <th scope="col" className="px-2 py-1.5 font-medium text-text-dim">
            {t('table.city')}
          </th>
          <th scope="col" className="px-2 py-1.5 font-medium text-text-dim">
            {t('table.temperature')}
          </th>
          <th scope="col" className="px-2 py-1.5 font-medium text-text-dim">
            {t('table.wind')}
          </th>
          <th scope="col" className="px-2 py-1.5 font-medium text-text-dim">
            <span className="sr-only">{t('table.actions')}</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((w) => (
          <tr key={w.id} className="border-b border-border/50 hover:bg-surface-2/60">
            <th scope="row" className="px-2 py-1.5 font-normal text-text">
              {w.name}
            </th>
            <td className="px-2 py-1.5 font-mono text-text">{num(w.temperature, '°C')}</td>
            <td className="px-2 py-1.5 text-text-dim">{num(w.windSpeed, ' km/s')}</td>
            <td className="px-2 py-1.5 text-right">
              <ShowOnMap lon={w.lon} lat={w.lat} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export function TablePanel() {
  const { t } = useTranslation()
  const tabs = useTabVisibility()
  const range = useTimeWindow()
  const viewUserSet = useAppStore((s) => s.viewUserSet)

  // Açık sekme kapalı bir katmana denk gelirse ilk uygun sekmeye düş.
  const [tab, setTab] = useState<TabId>('earthquakes')
  const active: TabId = tabs.find((x) => x.id === tab && x.available)?.id ?? 'earthquakes'

  return (
    <div className="scroll-thin h-full overflow-y-auto bg-bg">
      <div className="mx-auto max-w-4xl px-4 py-4">
        <h2 className="text-[13px] font-semibold text-text-strong">{t('table.title')}</h2>
        <p className="mt-1 text-[11px] leading-relaxed text-text-dim">{t('table.intro')}</p>

        {/* Zayıf cihazda tablo otomatik açıldıysa 3D'nin varlığını hatırlat. */}
        {!viewUserSet && (
          <p className="mt-1 text-[10px] leading-relaxed text-accent/90">{t('table.mapHint')}</p>
        )}

        {/* Sekmeler — gerçek tab semantiği (aria-selected + role=tab) */}
        <div
          role="tablist"
          aria-label={t('table.title')}
          className="mt-3 flex flex-wrap gap-1 border-b border-border"
        >
          {tabs.map(({ id, available }) => (
            <button
              key={id}
              role="tab"
              type="button"
              aria-selected={active === id}
              aria-controls={`table-panel-${id}`}
              id={`table-tab-${id}`}
              disabled={!available}
              onClick={() => setTab(id)}
              className={
                'min-h-6 rounded-t border-b-2 px-3 py-1.5 text-[11px] transition-colors ' +
                (active === id
                  ? 'border-accent text-accent'
                  : available
                    ? 'border-transparent text-text-dim hover:text-text'
                    : 'cursor-not-allowed border-transparent text-text-dim opacity-40')
              }
              title={available ? undefined : t('table.layerOff')}
            >
              {t(`layers.${id as LayerId}`)}
            </button>
          ))}
        </div>

        {/* Canlı duyuru: sekme değişince ekran okuyucu içeriği okusun */}
        <div
          role="tabpanel"
          id={`table-panel-${active}`}
          aria-labelledby={`table-tab-${active}`}
          aria-live="polite"
          className="pt-3"
        >
          {active === 'earthquakes' && <EarthquakeTable />}
          {active === 'fires' && <FireTable />}
          {active === 'outages' && <OutageTable />}
          {active === 'weather' && <WeatherTable />}
        </div>

        <p className="mt-4 border-t border-border pt-2 text-[10px] leading-snug text-text-dim">
          {range.live ? t('timeline.windowLive', { span: t('timeline.span' + (range.spanDays === 1 ? '24h' : range.spanDays === 7 ? '7d' : range.spanDays === 30 ? '30d' : '1y')) }) : t('table.historyNote')}
        </p>
      </div>
    </div>
  )
}
