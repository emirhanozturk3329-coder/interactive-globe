/**
 * Service worker kaydı (PWA kurulabilirliği).
 *
 * Geliştirmede kaydedilmez: HMR ve önbellek çakışıp eski dosyaların servis
 * edilmesine yol açar. Üretim derlemesinde devreye girer.
 */
export function registerServiceWorker(): void {
  if (import.meta.env.DEV) return
  if (!('serviceWorker' in navigator)) return

  window.addEventListener('load', () => {
    const url = `${import.meta.env.BASE_URL}sw.js`
    void navigator.serviceWorker.register(url).catch((error: unknown) => {
      // Kayıt başarısız olursa uygulama normal çalışmaya devam eder.
      console.warn('[pwa] service worker kaydedilemedi:', String(error))
    })
  })
}
