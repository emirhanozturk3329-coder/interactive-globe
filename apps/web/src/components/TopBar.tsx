import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'

import { SUPPORTED_LANGS, type Lang } from '../i18n'
import { getHealth } from '../services/api'
import { useAppStore, type BasemapId } from '../stores/appStore'

function ApiStatus() {
  const { t } = useTranslation()
  const { data, isError, isLoading } = useQuery({
    queryKey: ['health'],
    queryFn: getHealth,
    refetchInterval: 60_000,
    retry: 1,
  })

  const state = isLoading ? 'checking' : isError ? 'offline' : 'online'
  const dot =
    state === 'online' ? 'bg-ok' : state === 'offline' ? 'bg-danger' : 'bg-warn'

  return (
    <div className="flex items-center gap-1.5 text-[11px] text-text-dim">
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
      <span className="uppercase tracking-wider">{t('status.api')}</span>
      <span className="text-text">{t(`status.${state}`)}</span>
      {data && (
        // opacity-60 metni 2.78:1'e düşürüyordu (WCAG altı). text-dim tam = 5.54:1.
        <span className="font-mono text-text-dim">v{data.data.version}</span>
      )}
    </div>
  )
}

export function TopBar() {
  const { t, i18n } = useTranslation()
  const basemap = useAppStore((s) => s.basemap)
  const setBasemap = useAppStore((s) => s.setBasemap)
  const view = useAppStore((s) => s.view)
  const setView = useAppStore((s) => s.setView)
  const leftOpen = useAppStore((s) => s.ui.leftPanel)
  const rightOpen = useAppStore((s) => s.ui.rightPanel)
  const togglePanel = useAppStore((s) => s.togglePanel)

  const changeLang = (lng: Lang) => void i18n.changeLanguage(lng)
  const theme = useAppStore((s) => s.theme)
  const setTheme = useAppStore((s) => s.setTheme)

  return (
    <header className="relative z-20 flex h-12 shrink-0 items-center gap-4 border-b border-border bg-surface/90 px-3 backdrop-blur">
      <div className="flex items-center gap-2">
        <span className="grid h-6 w-6 place-items-center rounded bg-accent-soft text-accent">
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6">
            <circle cx="12" cy="12" r="9" />
            <path d="M3 12h18M12 3c2.6 3 2.6 15 0 18M12 3c-2.6 3-2.6 15 0 18" />
          </svg>
        </span>
        <div className="leading-none">
          <h1 className="text-[13px] font-semibold text-text-strong">{t('app.title')}</h1>
          <div className="mt-0.5 text-[10px] text-text-dim">{t('app.subtitle')}</div>
        </div>
      </div>

      {/*
        Panel açma/kapama düğmeleri — üst çubukta KALICI.
        Önceden tek yol panelın kendi ✕ düğmesiydi; panel kapanınca düğme de
        gidiyordu ve geri açmanın yolu YOKTU. Dar ekranda paneller kapalı
        başladığı için katman listesi tamamen erişilemez oluyordu.
      */}
      <div role="group" aria-label={t('panels.toggleLabel')} className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          onClick={() => togglePanel('leftPanel')}
          aria-pressed={leftOpen}
          title={t('panels.toggleLeft')}
          className={`grid h-6 w-6 place-items-center rounded border transition-colors ${
            leftOpen
              ? 'border-accent/50 bg-accent-soft text-accent'
              : 'border-border text-text-dim hover:text-text'
          }`}
        >
          <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.6">
            <rect x="1.5" y="2.5" width="13" height="11" rx="1.5" />
            <path d="M5.5 2.5v11" />
          </svg>
        </button>

        <button
          type="button"
          onClick={() => togglePanel('rightPanel')}
          aria-pressed={rightOpen}
          title={t('panels.toggleRight')}
          className={`grid h-6 w-6 place-items-center rounded border transition-colors ${
            rightOpen
              ? 'border-accent/50 bg-accent-soft text-accent'
              : 'border-border text-text-dim hover:text-text'
          }`}
        >
          <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.6">
            <rect x="1.5" y="2.5" width="13" height="11" rx="1.5" />
            <path d="M10.5 2.5v11" />
          </svg>
        </button>
      </div>

      {/*
        Tema geçişi — mevcut HARİTA/TABLO ve dil gruplarıyla aynı desen
        (iki düğme + aria-pressed); tek düğmeli varyantta basılı durumun ne
        anlama geldiği belirsiz kalıyordu.

        NEDEN BURADA, sağ grupta DEĞİL: 390 px'te sağ grup (API durumu +
        HARİTA/TABLO + altlık + dil) zaten doluydu; tema 50 px daha ekleyince
        üst çubuk taşıyor (ölçüldü: scrollWidth 653 / clientWidth 390) ve şalter
        ekran dışında kalıyordu. Panel düğmelerinin yanında dar ekranda yer var.
        Dar ekranda yalnız ikon görünür; aria-label tam metni taşır.
      */}
      <div
        role="group"
        aria-label={t('theme.label')}
        className="flex shrink-0 overflow-hidden rounded border border-border"
      >
        {(['night', 'day'] as const).map((mode) => (
          <button
            key={mode}
            type="button"
            onClick={() => setTheme(mode)}
            aria-pressed={theme === mode}
            aria-label={t(`theme.${mode}`)}
            title={t(`theme.${mode}`)}
            className={`grid min-h-6 min-w-6 place-items-center px-1 text-[11px] transition-colors ${
              theme === mode
                ? 'bg-accent-soft text-accent'
                : 'text-text-dim hover:text-text'
            }`}
          >
            <span aria-hidden="true">{mode === 'night' ? '☾' : '☀'}</span>
          </button>
        ))}
      </div>

      <nav className="ml-1 hidden items-center gap-1 md:flex">
        <span className="rounded bg-accent-soft px-2 py-1 text-[10px] font-medium uppercase tracking-[0.14em] text-accent">
          {t('tabs.overview')}
        </span>
        <span className="rounded px-2 py-1 text-[10px] uppercase tracking-[0.14em] text-text-dim">
          {t('tabs.live')}
        </span>
      </nav>

      <div className="ml-auto flex items-center gap-3">
        <ApiStatus />

        {/* Harita ↔ tablo geçişi. Tablo görünümü ekran okuyucu/klavye içindir. */}
        <div
          role="group"
          aria-label={t('view.label')}
          className="flex overflow-hidden rounded border border-border"
        >
          {(['map', 'table'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setView(mode)}
              aria-pressed={view === mode}
              className={`min-h-6 px-2 py-1 text-[10px] uppercase tracking-wide transition-colors ${
                view === mode
                  ? 'bg-accent-soft text-accent'
                  : 'text-text-dim hover:text-text'
              }`}
            >
              {t(`view.${mode}`)}
            </button>
          ))}
        </div>

        <label
          htmlFor="basemap-select"
          className="flex items-center gap-1.5 text-[11px] text-text-dim"
        >
          <span className="hidden sm:inline">{t('basemap.label')}</span>
          <select
            id="basemap-select"
            value={basemap}
            onChange={(e) => setBasemap(e.target.value as BasemapId)}
            // Ekran okuyucuda etiket metni gizli olsa da okunsun (mobilde span gizleniyor).
            aria-label={t('basemap.label')}
            className="rounded border border-border bg-surface-2 px-1.5 py-1 text-[11px] text-text outline-none focus:border-accent-dim"
          >
            <option value="satellite">{t('basemap.satellite')}</option>
            <option value="sentinel">{t('basemap.sentinel')}</option>
            <option value="dark">{t('basemap.dark')}</option>
            <option value="street">{t('basemap.street')}</option>
          </select>
        </label>

        <div className="flex overflow-hidden rounded border border-border">
          {SUPPORTED_LANGS.map((lng) => (
            <button
              key={lng}
              type="button"
              onClick={() => changeLang(lng)}
              className={`px-2 py-1 text-[11px] uppercase transition-colors ${
                i18n.language === lng
                  ? 'bg-accent-soft text-accent'
                  : 'text-text-dim hover:text-text'
              }`}
            >
              {lng}
            </button>
          ))}
        </div>
      </div>
    </header>
  )
}
