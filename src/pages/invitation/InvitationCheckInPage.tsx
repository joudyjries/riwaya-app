import { useEffect, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, useParams, useSearchParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import { Camera, Check, QrCode } from 'lucide-react'

import { getPublicInvitation, checkInInvitationGuest } from '@/services/invitation-engine.service'
import { SeoMeta } from '@/components/shared'
import { Button, Input } from '@/components/ui'
import { InvitationLoading } from '@/features/invitations/components/InvitationRenderer'

interface BarcodeDetectorLike {
  detect: (source: HTMLVideoElement) => Promise<Array<{ rawValue: string }>>
}

interface WindowWithBarcodeDetector extends Window {
  BarcodeDetector?: new (options?: { formats?: string[] }) => BarcodeDetectorLike
}

export default function InvitationCheckInPage() {
  const { slug } = useParams()
  const [searchParams] = useSearchParams()
  const { t } = useTranslation()
  const { data: resolution, isLoading } = useQuery({ queryKey: ['central-invitation-checkin', slug], queryFn: () => getPublicInvitation(slug ?? ''), enabled: Boolean(slug) })
  const [token, setToken] = useState(searchParams.get('token') ?? '')
  const [manualName, setManualName] = useState('')
  const [status, setStatus] = useState<'idle' | 'saving' | 'success' | 'error'>('idle')
  const [message, setMessage] = useState('')
  const [scanner, setScanner] = useState<'idle' | 'ready' | 'unsupported'>('idle')
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const scanFrameRef = useRef<number | undefined>(undefined)
  useEffect(() => () => { streamRef.current?.getTracks().forEach((track) => track.stop()); if (scanFrameRef.current) window.cancelAnimationFrame(scanFrameRef.current) }, [])
  if (isLoading || !resolution) return <InvitationLoading />
  if (resolution.kind !== 'ready') return <main className="grid min-h-screen place-items-center bg-brand-dark px-5 text-center text-ivory"><div><p>{t(resolution.message)}</p><Link className="button button-gold mt-6" to="/">{t('errors.backHome')}</Link></div></main>
  const data = resolution.data
  const openCamera = async () => {
    const Detector = (window as WindowWithBarcodeDetector).BarcodeDetector
    if (!Detector || !navigator.mediaDevices?.getUserMedia) { setScanner('unsupported'); return }
    try {
      streamRef.current = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false })
      if (videoRef.current) { videoRef.current.srcObject = streamRef.current; await videoRef.current.play() }
      setScanner('ready')
      const detector = new Detector({ formats: ['qr_code'] })
      const scan = async () => {
        if (!videoRef.current || !streamRef.current?.active) return
        try {
          const result = await detector.detect(videoRef.current)
          const rawValue = result[0]?.rawValue
          if (rawValue) {
            const marker = '/g/'
            setToken(rawValue.includes(marker) ? rawValue.split(marker).pop() ?? rawValue : rawValue)
            streamRef.current.getTracks().forEach((track) => track.stop())
            setScanner('idle')
            return
          }
        } catch { /* Continue scanning; camera errors are surfaced only when the stream cannot start. */ }
        scanFrameRef.current = window.requestAnimationFrame(() => { void scan() })
      }
      scanFrameRef.current = window.requestAnimationFrame(() => { void scan() })
    } catch { setScanner('unsupported') }
  }
  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); setStatus('saving'); setMessage('')
    try { const result = await checkInInvitationGuest({ invitationId: data.id, personalToken: token || undefined, manualName: manualName || undefined }); setStatus('success'); setMessage(result.alreadyCheckedIn ? t('invitationEngine.checkIn.already') : t('invitationEngine.checkIn.success')) } catch (error) { setStatus('error'); setMessage(error instanceof Error ? error.message : t('invitationEngine.checkIn.error')) }
  }
  return <><SeoMeta title={t('invitationEngine.checkIn.title')} description={t('invitationEngine.checkIn.description')} /><main className="min-h-screen bg-brand-dark px-5 py-20 text-ivory"><div className="mx-auto max-w-md"><div className="text-center"><QrCode className="mx-auto text-brand-champagne" size={35} /><p className="mt-4 text-xs font-bold uppercase tracking-[0.25em] text-brand-champagne">{t('invitationEngine.checkIn.eyebrow')}</p><h1 className="mt-4 font-display text-4xl">{t('invitationEngine.checkIn.title')}</h1><p className="mt-4 text-sm leading-7 text-ivory/60">{t('invitationEngine.checkIn.description')}</p></div><div className="mt-8 rounded-card border border-white/10 bg-white/5 p-5"><button className="flex w-full items-center justify-center gap-2 rounded-md border border-brand-gold/50 px-4 py-3 text-sm font-bold text-brand-champagne" type="button" onClick={openCamera}><Camera size={16} />{t('invitationEngine.checkIn.camera.open')}</button>{scanner !== 'idle' && <div className="mt-4 overflow-hidden rounded-md border border-white/10 bg-black"><video ref={videoRef} className="aspect-video w-full" playsInline muted />{scanner === 'ready' && <p className="p-3 text-center text-xs text-brand-champagne">{t('invitationEngine.checkIn.camera.scanHint')}</p>}{scanner === 'unsupported' && <p className="p-3 text-center text-xs text-red-200">{t('invitationEngine.checkIn.camera.unsupported')}</p>}</div>}<form className="mt-6 space-y-4" onSubmit={submit}><Input label={t('invitationEngine.checkIn.manualName')} value={manualName} onChange={(event) => setManualName(event.target.value)} /><Input label={t('invitationEngine.checkIn.token')} value={token} onChange={(event) => setToken(event.target.value)} /><Button className="w-full" variant="gold" type="submit" loading={status === 'saving'}>{t('invitationEngine.checkIn.submit')}</Button></form>{message && <p className={`mt-4 flex items-center justify-center gap-2 text-center text-sm ${status === 'error' ? 'text-red-200' : 'text-brand-champagne'}`} role="status">{status === 'success' && <Check size={15} />}{message}</p>}</div><Link className="mt-6 block text-center text-sm text-ivory/55 underline" to={`/invite/${slug}`}>{t('common.back')}</Link></div></main></>
}
