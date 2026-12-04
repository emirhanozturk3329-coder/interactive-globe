import * as Cesium from 'cesium'

import type { WeatherPoint } from '../services/api'

/**
 * Hava durumu katmanı (Open-Meteo).
 *
 * 22 referans şehir için sıcaklık etiketi. Renk sıcaklığa göre:
 * mavi (soğuk) → yeşil → sarı → kırmızı (sıcak).
 */

/** Entity id öneki — tıklama işleyicisi bu önekle ayırt eder. */
export const WEATHER_ID_PREFIX = 'weather-'

/** WMO hava durumu kodunu kısa simgeye çevirir. */
function weatherIcon(code: number | null): string {
  if (code == null) return '•'
  if (code === 0) return '☀'
  if (code <= 2) return '🌤'
  if (code === 3) return '☁'
  if (code >= 45 && code <= 48) return '🌫'
  if (code >= 51 && code <= 67) return '🌧'
  if (code >= 71 && code <= 77) return '🌨'
  if (code >= 80 && code <= 82) return '🌦'
  if (code >= 95) return '⛈'
  return '•'
}

/** Sıcaklığa göre renk (buz mavisi → kırmızı). */
function colorForTemp(temp: number | null): Cesium.Color {
  if (temp == null) return Cesium.Color.fromCssColorString('#94a3b8')
  if (temp <= -10) return Cesium.Color.fromCssColorString('#60a5fa')
  if (temp <= 0) return Cesium.Color.fromCssColorString('#93c5fd')
  if (temp <= 10) return Cesium.Color.fromCssColorString('#34d399')
  if (temp <= 20) return Cesium.Color.fromCssColorString('#fbbf24')
  if (temp <= 30) return Cesium.Color.fromCssColorString('#fb923c')
  return Cesium.Color.fromCssColorString('#ef4444')
}

export type WeatherLayer = {
  update: (items: WeatherPoint[]) => void
  setVisible: (visible: boolean) => void
  destroy: () => void
}

export function createWeatherLayer(viewer: Cesium.Viewer): WeatherLayer {
  const dataSource = new Cesium.CustomDataSource('weather')
  void viewer.dataSources.add(dataSource)

  return {
    update(items) {
      dataSource.entities.removeAll()

      for (const point of items) {
        const color = colorForTemp(point.temperature)
        const tempText = point.temperature != null ? `${Math.round(point.temperature)}°` : '—'
        const icon = weatherIcon(point.weatherCode)

        dataSource.entities.add({
          id: `${WEATHER_ID_PREFIX}${point.id}`,
          name: point.name,
          position: Cesium.Cartesian3.fromDegrees(point.lon, point.lat, 0),
          point: {
            pixelSize: 8,
            color: color.withAlpha(0.9),
            outlineColor: Cesium.Color.WHITE.withAlpha(0.6),
            outlineWidth: 1.5,
            heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
            disableDepthTestDistance: 0,
          },
          label: {
            text: `${icon} ${tempText}`,
            font: '600 11px Inter, system-ui, sans-serif',
            fillColor: color,
            showBackground: true,
            backgroundColor: Cesium.Color.fromCssColorString('#0c1524').withAlpha(0.8),
            backgroundPadding: new Cesium.Cartesian2(4, 2),
            pixelOffset: new Cesium.Cartesian2(0, -18),
            // Etiketler yalnızca yakınlaşınca görünsün (kalabalık olmasın).
            distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 8_000_000),
            disableDepthTestDistance: 0,
          },
          description: `
            <div style="font-family:system-ui;font-size:12px;line-height:1.5">
              <b>${point.name}</b><br/>
              Sıcaklık: ${point.temperature ?? '—'} °C<br/>
              Rüzgar: ${point.windSpeed ?? '—'} km/s
              ${point.windDirection != null ? ` (${Math.round(point.windDirection)}°)` : ''}
            </div>`,
        })
      }
    },

    setVisible(visible) {
      dataSource.show = visible
    },

    destroy() {
      void viewer.dataSources.remove(dataSource, true)
    },
  }
}
