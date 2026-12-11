import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Cesium statik dosyaları (Assets, Workers, Widgets, ThirdParty) `public/cesiumStatic` altında durur.
// `scripts/copy-cesium.mjs` bunları postinstall ve build öncesi kopyalar.
// CESIUM_BASE_URL bu klasörü işaret eder; aksi halde Cesium runtime'da 404 verir.
const cesiumBaseUrl = 'cesiumStatic'

// GitHub Pages alt yol desteği: repo adıyla yayınlanacaksa VITE_BASE_PATH ayarlanır.
const base = process.env.VITE_BASE_PATH ?? '/'

export default defineConfig({
  base,
  plugins: [react(), tailwindcss()],
  define: {
    CESIUM_BASE_URL: JSON.stringify(`${base}${cesiumBaseUrl}`),
  },
  build: {
    // Cesium hâlâ büyük tek bir async paket (~4.7 MB) ama artık İLK yüklemede inmiyor:
    // GlobeView React.lazy ile tembel yüklenir, arayüz iskeleti anında görünür.
    chunkSizeWarningLimit: 5000,
    // Kaynak haritaları: Lighthouse `valid-source-maps` denetimi geçsin diye açık.
    // Tarayıcı .map dosyalarını yalnızca DevTools açıkken indirir; ilk yüklemeye etkisi yok.
    sourcemap: true,
  },
  server: {
    // Geliştirme sırasında /api istekleri yerel Worker'a gider.
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8787',
        changeOrigin: true,
      },
    },
  },
})
