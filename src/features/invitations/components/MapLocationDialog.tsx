import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { Crosshair, LocateFixed, MapPin, Search, X } from 'lucide-react'
import type { Map as LeafletMap, Marker } from 'leaflet'
import { useTranslation } from 'react-i18next'
import { getMapPickerConfig, makeMapUrl, parseMapPoint, reversePlace, searchPlaces, type MapPoint, type PlaceLocation } from '@/services/map-location.service'
import 'leaflet/dist/leaflet.css'
import '../event-details.css'

interface MapLocationDialogProps {
  venue: string
  address: string
  mapUrl: string
  onChoose: (place: PlaceLocation) => void
  onClose: () => void
}

export function MapLocationDialog({ venue, address, mapUrl, onChoose, onClose }: MapLocationDialogProps) {
  const { t, i18n } = useTranslation()
  const dialog = useRef<HTMLDialogElement>(null)
  const closeButton = useRef<HTMLButtonElement>(null)
  const canvas = useRef<HTMLDivElement>(null)
  const map = useRef<LeafletMap | null>(null)
  const marker = useRef<Marker | null>(null)
  const placeMarker = useRef<((point: MapPoint) => void) | null>(null)
  const [initialPoint] = useState(() => parseMapPoint(mapUrl))
  const request = useRef<AbortController | null>(null)
  const version = useRef(0)
  const mounted = useRef(false)
  const [ready, setReady] = useState(false)
  const [busy, setBusy] = useState(false)
  const [query, setQuery] = useState(venue || address)
  const [selection, setSelection] = useState<PlaceLocation | null>(() => initialPoint ? { ...initialPoint, id: 'saved', name: venue, address } : null)
  const [results, setResults] = useState<PlaceLocation[]>([])
  const [message, setMessage] = useState('')
  const [tileIssue, setTileIssue] = useState(false)

  useEffect(() => {
    const element = dialog.current
    if (!element) return
    mounted.current = true
    const htmlOverflow = document.documentElement.style.overflow
    const bodyOverflow = document.body.style.overflow
    document.documentElement.style.overflow = 'hidden'
    document.body.style.overflow = 'hidden'
    element.showModal()
    closeButton.current?.focus({ preventScroll: true })
    return () => {
      mounted.current = false
      request.current?.abort()
      element.close()
      document.documentElement.style.overflow = htmlOverflow
      document.body.style.overflow = bodyOverflow
    }
  }, [])

  const choosePoint = useCallback(async (point: MapPoint) => {
    const ticket = ++version.current
    request.current?.abort()
    const controller = new AbortController()
    request.current = controller
    const timer = window.setTimeout(() => controller.abort(), 10000)
    placeMarker.current?.(point)
    setResults([])
    setSelection({ ...point, id: 'pin', name: '', address: '' })
    setMessage('')
    setBusy(true)
    try {
      const place = await reversePlace(point, i18n.language, controller.signal)
      if (mounted.current && ticket === version.current && place) setSelection({ ...place, ...point })
    } catch {
      if (mounted.current && ticket === version.current) setMessage(t('wizard.eventDetails.mapLookupFailed'))
    } finally {
      clearTimeout(timer)
      if (mounted.current && ticket === version.current) setBusy(false)
    }
  }, [i18n.language, t])

  useEffect(() => {
    let disposed = false
    let resize: ResizeObserver | undefined
    let instance: LeafletMap | undefined
    void Promise.all([import('leaflet'), getMapPickerConfig()]).then(([L, config]) => {
      if (disposed || !canvas.current) return
      instance = L.map(canvas.current, { zoomControl: true, scrollWheelZoom: true }).setView(initialPoint ? [initialPoint.lat, initialPoint.lng] : config.center, initialPoint ? 16 : config.zoom)
      map.current = instance
      L.tileLayer(config.tileUrl, { maxZoom: 19, noWrap: true, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors' })
        .on('tileerror', () => { if (!disposed) setTileIssue(true) })
        .on('tileload', () => { if (!disposed) setTileIssue(false) }).addTo(instance)
      const icon = L.divIcon({ className: 'event-map-pin', html: '<span></span>', iconSize: [30, 38], iconAnchor: [15, 38] })
      placeMarker.current = (point) => {
        if (marker.current) marker.current.setLatLng(point)
        else {
          const pin = L.marker(point, { icon, draggable: true, autoPan: true, title: t('wizard.eventDetails.selectedLocation') }).addTo(instance!)
          pin.on('dragend', () => { const p = pin.getLatLng().wrap(); void choosePoint({ lat: p.lat, lng: p.lng }) })
          marker.current = pin
        }
      }
      if (initialPoint) placeMarker.current(initialPoint)
      instance.on('click', (event) => { const p = event.latlng.wrap(); void choosePoint({ lat: p.lat, lng: p.lng }) })
      resize = new ResizeObserver(() => instance?.invalidateSize({ pan: false }))
      resize.observe(canvas.current)
      instance.invalidateSize()
      setReady(true)
    }).catch(() => { if (!disposed) setMessage(t('wizard.eventDetails.mapUnavailable')) })
    return () => {
      disposed = true
      resize?.disconnect()
      instance?.remove()
      map.current = null
      marker.current = null
      placeMarker.current = null
    }
  }, [choosePoint, initialPoint, t])

  async function search(event: FormEvent) {
    event.preventDefault()
    if (query.trim().length < 2 || busy) return
    const ticket = ++version.current
    request.current?.abort()
    const controller = new AbortController()
    request.current = controller
    const timer = window.setTimeout(() => controller.abort(), 10000)
    setBusy(true)
    setMessage('')
    setResults([])
    try {
      const center = map.current?.getCenter().wrap()
      const focus = center ? { lat: center.lat, lng: center.lng, zoom: map.current?.getZoom() ?? 12 } : undefined
      const places = await searchPlaces(query, i18n.language, controller.signal, focus)
      if (mounted.current && ticket === version.current) {
        setResults(places)
        if (!places.length) setMessage(t('wizard.eventDetails.noPlaces'))
      }
    } catch {
      if (mounted.current && ticket === version.current) setMessage(t('wizard.eventDetails.mapSearchFailed'))
    } finally {
      clearTimeout(timer)
      if (mounted.current && ticket === version.current) setBusy(false)
    }
  }

  function chooseResult(place: PlaceLocation) {
    version.current++
    request.current?.abort()
    setBusy(false)
    setSelection(place)
    setResults([])
    setMessage('')
    setQuery(place.name || query)
    placeMarker.current?.(place)
    map.current?.setView([place.lat, place.lng], 17, { animate: false })
  }

  function locate() {
    if (!navigator.geolocation) { setMessage(t('wizard.eventDetails.locationDenied')); return }
    const ticket = ++version.current
    request.current?.abort()
    setBusy(true)
    setMessage(t('wizard.eventDetails.locating'))
    navigator.geolocation.getCurrentPosition((position) => {
      if (!mounted.current || ticket !== version.current) return
      const point = { lat: position.coords.latitude, lng: position.coords.longitude }
      setMessage('')
      map.current?.setView([point.lat, point.lng], 17, { animate: false })
      void choosePoint(point)
    }, () => { if (mounted.current && ticket === version.current) { setBusy(false); setMessage(t('wizard.eventDetails.locationDenied')) } }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 })
  }

  return (
    <dialog className="event-map-dialog" ref={dialog} aria-labelledby="event-map-title" onCancel={(event) => { event.preventDefault(); onClose() }} onClick={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <div className="event-map-shell">
        <header><div><MapPin aria-hidden="true" size={19} /><h2 id="event-map-title">{t('wizard.eventDetails.chooseLocation')}</h2></div><button ref={closeButton} type="button" onClick={onClose} aria-label={t('common.close')}><X aria-hidden="true" size={20} /></button></header>
        <div className="event-map-layout">
          <form className="event-map-search" onSubmit={(event) => { void search(event) }}>
            <input type="search" value={query} onChange={(event) => { setQuery(event.target.value); setResults([]) }} placeholder={t('wizard.eventDetails.searchPlace')} aria-label={t('wizard.eventDetails.searchPlace')} />
            <button type="submit" disabled={!ready || busy || query.trim().length < 2} aria-label={t('wizard.eventDetails.search')}><Search aria-hidden="true" size={19} /></button>
          </form>
          <div className="event-map-tools">
            <button type="button" disabled={!ready || busy} onClick={locate}><LocateFixed aria-hidden="true" size={17} />{t('wizard.eventDetails.myLocation')}</button>
            <button type="button" disabled={!ready || busy} onClick={() => { const point = map.current?.getCenter().wrap(); if (point) void choosePoint({ lat: point.lat, lng: point.lng }) }}><Crosshair aria-hidden="true" size={17} />{t('wizard.eventDetails.selectCenter')}</button>
          </div>
          <div className="event-map-view">
            <div className="event-map-canvas" ref={canvas} aria-label={t('wizard.eventDetails.mapHint')} />
            {!ready && <p className="event-map-loading" role="status">{t('common.loading')}</p>}
            {results.length > 0 && <ul className="event-map-results" aria-label={t('wizard.eventDetails.searchResults')}>{results.map((place, index) => <li key={place.id + '-' + index}><button type="button" onClick={() => chooseResult(place)}><strong>{place.name || t('wizard.eventDetails.selectedLocation')}</strong><span>{place.address}</span></button></li>)}</ul>}
          </div>
          <div className="event-map-selection">
            {!selection && <p className="event-map-hint">{t('wizard.eventDetails.mapHint')}</p>}
            {selection && <div className="event-map-selected"><strong>{selection.name || t('wizard.eventDetails.selectedLocation')}</strong><p>{selection.address || selection.lat.toFixed(5) + ', ' + selection.lng.toFixed(5)}</p></div>}
            {busy && <p role="status">{t('wizard.eventDetails.findingAddress')}</p>}
            {message && <p className="event-map-message" role="status">{message}</p>}
            {tileIssue && <p className="event-map-message" role="status">{t('wizard.eventDetails.mapUnavailable')}</p>}
            {selection && <a className="event-map-external" href={makeMapUrl(selection)} target="_blank" rel="noopener noreferrer">{t('wizard.eventDetails.openLocation')}</a>}
            <button className="button button-gold" type="button" disabled={!selection || busy} onClick={() => { if (selection) onChoose(selection) }}>{t('wizard.eventDetails.useLocation')}</button>
          </div>
        </div>
      </div>
    </dialog>
  )
}
