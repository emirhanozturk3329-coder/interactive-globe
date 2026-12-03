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
    // Cesium tek büyük paket (~5 MB). Parçalara bölmek ilk yüklemeyi hızlandırır:
    // tarayıcı küçük paketleri paralel indirir ve uygulama kodunu daha erken çalıştırır.
    chunkSizeWarningLimit: 1500,
    rollupOptions: {
      output: {
        // FONKSİYON kullanılıyor (nesne değil): rolldown/vite 8'de nesne biçimi
        // kütüphane adlarını doğru eşleştirmiyor.
        manualChunks(id) {
          if (!id.includes('node_modules')) return
          if (id.includes('cesium') || id.includes('@cesium')) return 'cesium'
          if (id.includes('react') || id.includes('scheduler')) return 'react'
          if (id.includes('i18next')) return 'i18n'
          if (id.includes('recharts') || id.includes('d3-')) return 'charts'
          return 'vendor'
        },
      },
    },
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
