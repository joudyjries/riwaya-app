import { useEffect, useState } from 'react'
import type { CustomerEvent, GuestMessage } from '@/features/customer/dashboard-types'
import { createMessageImage, type MessageStyle } from '@/features/customer/exports/message-image'
import { canvasBlob, downloadBlob, safeFilename } from '@/features/customer/exports/download'
import { useCustomerAction, useDashboardTranslation } from '@/features/customer/use-customer-workspace'

export default function MessageImageExport({ message, invitation }: { message: GuestMessage; invitation: CustomerEvent }) {
  const { t, language } = useDashboardTranslation(), run = useCustomerAction()
  const [style, setStyle] = useState<MessageStyle>('plum'), [format, setFormat] = useState<'square' | 'story'>('square')
  const [preview, setPreview] = useState<{ style: string; format: string; url: string; blob: Blob; fontSize: number }>()
  const [error, setError] = useState(false)
  const loading = !preview || preview.style !== style || preview.format !== format
  useEffect(() => {
    let active = true, objectUrl: string | undefined
    void createMessageImage(message, invitation, style, format, language).then(async (result) => { const blob = await canvasBlob(result.canvas); objectUrl = URL.createObjectURL(blob); if (active) setPreview({ style, format, url: objectUrl, blob, fontSize: result.fontSize }); else URL.revokeObjectURL(objectUrl) }).catch(() => { if (active) setError(true) })
    return () => { active = false; if (objectUrl) URL.revokeObjectURL(objectUrl) }
  }, [message, invitation, style, format, language])
  return <div className="cw-form"><div className="cw-form-grid"><label>{t('p2.imageStyle')}<select value={style} onChange={(event) => { setError(false); setStyle(event.target.value as MessageStyle) }}>{(['plum', 'ivory', 'rose'] as const).map((value) => <option value={value} key={value}>{t(`p2.${value}`)}</option>)}</select></label><label>{t('p2.imageFormat')}<select value={format} onChange={(event) => { setError(false); setFormat(event.target.value as 'square' | 'story') }}><option value="square">{t('p2.square')}</option><option value="story">{t('p2.story')}</option></select></label></div>{error ? <p className="cw-inline-warning" role="alert">{t('p2.downloadError')}</p> : loading ? <div className="cw-skeleton" style={{ height: 240 }} aria-label={t('loading')} role="status" /> : <img className="cw-message-image-preview" src={preview.url} width="1080" height={format === 'story' ? 1920 : 1080} alt={t('p2.saveImage')} />}{preview && preview.fontSize < 28 && <p className="cw-note">{t('p2.longImage')}</p>}{message.isPrivate && <p className="cw-note">{t('p2.privateNote')}</p>}<button className="cw-button cw-button--gold" type="button" disabled={loading || error} onClick={() => preview && void run(() => downloadBlob(preview.blob, safeFilename(`${invitation.event.title[language]}-${message.guestName}-${style}-${format}`) + '.png'), 'p2.downloaded')}>{t('p2.downloadPng')}</button></div>
}
