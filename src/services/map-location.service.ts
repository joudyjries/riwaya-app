export interface MapPoint { lat: number; lng: number }
export interface PlaceLocation extends MapPoint { id: string; name: string; address: string }
export interface MapPickerConfig { tileUrl: string; geocoderUrl: string; center: [number, number]; zoom: number }

const defaults: MapPickerConfig = {
  tileUrl: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
  geocoderUrl: 'https://photon.komoot.io',
  center: [34.8, 38.9],
  zoom: 6,
}
let configuration: Promise<MapPickerConfig> | undefined
const cache = new Map<string, PlaceLocation[]>()
let nextRequestAt = 0

export function isMapPoint(point: MapPoint): boolean {
  return Number.isFinite(point.lat) && Number.isFinite(point.lng) && Math.abs(point.lat) <= 90 && Math.abs(point.lng) <= 180
}

export function makeMapUrl(point: MapPoint) {
  return 'https://www.google.com/maps/search/?' + new URLSearchParams({ api: '1', query: point.lat.toFixed(6) + ',' + point.lng.toFixed(6) }).toString()
}

export function parseMapPoint(value: string): MapPoint | null {
  try {
    const url = new URL(value)
    const pair = url.searchParams.get('query') ?? url.searchParams.get('q')
    const match = pair?.match(/^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/)
      ?? url.pathname.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/)
      ?? url.hash.match(/map=\d+\/(-?\d+(?:\.\d+)?)\/(-?\d+(?:\.\d+)?)/)
    const point = match ? { lat: Number(match[1]), lng: Number(match[2]) } : { lat: Number(url.searchParams.get('mlat')), lng: Number(url.searchParams.get('mlon')) }
    if (!match && (!url.searchParams.has('mlat') || !url.searchParams.has('mlon'))) return null
    return isMapPoint(point) ? point : null
  } catch { return null }
}

export function safeMapLink(value: string, venue: string, address: string) {
  try {
    const url = new URL(value)
    if (url.protocol === 'https:' || url.protocol === 'http:') return url.toString()
  } catch { /* Build a search link for a manually entered address. */ }
  return 'https://www.google.com/maps/search/?' + new URLSearchParams({ api: '1', query: [venue, address].filter(Boolean).join(', ') }).toString()
}

export function getMapPickerConfig() {
  configuration ??= fetch('/map-config.json').then(async (response) => {
    if (!response.ok) return defaults
    const raw = await response.json() as Partial<MapPickerConfig>
    const https = (value: unknown) => typeof value === 'string' && value.startsWith('https://')
    const center = Array.isArray(raw.center) && raw.center.length === 2 && isMapPoint({ lat: raw.center[0], lng: raw.center[1] }) ? raw.center : defaults.center
    return {
      tileUrl: https(raw.tileUrl) ? raw.tileUrl! : defaults.tileUrl,
      geocoderUrl: https(raw.geocoderUrl) ? raw.geocoderUrl! : defaults.geocoderUrl,
      center,
      zoom: typeof raw.zoom === 'number' && raw.zoom >= 2 && raw.zoom <= 18 ? raw.zoom : defaults.zoom,
    }
  }).catch(() => defaults)
  return configuration
}

function text(value: unknown) { return typeof value === 'string' ? value.trim().slice(0, 250) : '' }

function parsePlaces(raw: unknown, language: string): PlaceLocation[] {
  if (!raw || typeof raw !== 'object' || !('features' in raw) || !Array.isArray(raw.features)) throw new Error('Invalid map response')
  return raw.features.slice(0, 8).flatMap((feature: unknown) => {
    if (!feature || typeof feature !== 'object') return []
    const item = feature as { geometry?: { coordinates?: unknown[] }; properties?: Record<string, unknown> }
    const coordinates = item.geometry?.coordinates
    if (!coordinates || typeof coordinates[0] !== 'number' || typeof coordinates[1] !== 'number') return []
    const point = { lat: coordinates[1], lng: coordinates[0] }
    if (!isMapPoint(point)) return []
    const p = item.properties ?? {}
    const street = [text(p.street), text(p.housenumber)].filter(Boolean).join(' ')
    const city = [text(p.postcode), text(p.city) || text(p.county)].filter(Boolean).join(' ')
    const name = text(p.name) || text(p.street) || text(p.city)
    const parts = [name, street, text(p.district), city, text(p.state), text(p.country)].filter(Boolean)
    const address = [...new Set(parts)].join(language === 'ar' ? '، ' : ', ').slice(0, 800)
    return [{ ...point, id: String(p.osm_id ?? point.lat + ',' + point.lng), name, address }]
  })
}

async function waitForSlot(signal: AbortSignal) {
  const now = Date.now()
  const at = Math.max(now, nextRequestAt)
  nextRequestAt = at + 1100
  if (signal.aborted) throw new DOMException('Aborted', 'AbortError')
  if (at === now) return
  await new Promise<void>((resolve, reject) => {
    const abort = () => { clearTimeout(timer); reject(new DOMException('Aborted', 'AbortError')) }
    const timer = window.setTimeout(() => { signal.removeEventListener('abort', abort); resolve() }, at - now)
    signal.addEventListener('abort', abort, { once: true })
  })
}

async function geocode(path: 'api/' | 'reverse', parameters: Record<string, string>, language: string, signal: AbortSignal) {
  const config = await getMapPickerConfig()
  const url = new URL(path, config.geocoderUrl.replace(/\/?$/, '/'))
  Object.entries(parameters).forEach(([key, value]) => url.searchParams.set(key, value))
  // Use the provider's local place names for Arabic and its English index otherwise.
  if (language === 'en') url.searchParams.set('lang', 'en')
  const key = url.toString() + ':' + language
  const existing = cache.get(key)
  if (existing) return existing
  await waitForSlot(signal)
  if (signal.aborted) throw new DOMException('Aborted', 'AbortError')
  const response = await fetch(url, { signal, headers: { Accept: 'application/json', 'Accept-Language': language === 'ar' ? 'ar' : 'en' } })
  if (!response.ok) throw new Error('Map search unavailable')
  const places = parsePlaces(await response.json(), language)
  if (cache.size >= 128) cache.delete(cache.keys().next().value!)
  cache.set(key, places)
  return places
}

export function searchPlaces(query: string, language: string, signal: AbortSignal, focus?: MapPoint & { zoom: number }) {
  const parameters: Record<string, string> = { q: query.trim(), limit: '5' }
  if (focus && isMapPoint(focus)) {
    parameters.lat = focus.lat.toFixed(5)
    parameters.lon = focus.lng.toFixed(5)
    parameters.zoom = String(Math.max(2, Math.min(18, focus.zoom)))
    parameters.location_bias_scale = '0.2'
  }
  return geocode('api/', parameters, language, signal)
}

export async function reversePlace(point: MapPoint, language: string, signal: AbortSignal) {
  const places = await geocode('reverse', { lat: point.lat.toFixed(6), lon: point.lng.toFixed(6), limit: '1' }, language, signal)
  return places[0] ?? null
}
