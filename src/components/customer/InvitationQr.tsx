import { useEffect, useState } from 'react'
import { createQrCanvas, invitationPublicUrl } from '@/features/customer/exports/invitation-actions'
import { canvasBlob, downloadBlob, safeFilename } from '@/features/customer/exports/download'
import { canShareInvitation } from '@/features/customer/dashboard-calculations'
import type { CustomerEvent } from '@/features/customer/dashboard-types'
import { useCustomerAction, useDashboardTranslation } from '@/features/customer/use-customer-workspace'
export default function InvitationQr({ invitation }: { invitation: CustomerEvent }) {
  const { t, language } = useDashboardTranslation(), run = useCustomerAction()
  const address = invitationPublicUrl(invitation.slug ?? '')
  const [image, setImage] = useState<{ url: string; blob: Blob }>(), [error, setError] = useState(false)
  useEffect(() => { let active = true, objectUrl: string | undefined; void createQrCanvas(address.url).then(async (canvas) => { const blob = await canvasBlob(canvas); objectUrl = URL.createObjectURL(blob); if (active) setImage({ url: objectUrl, blob }); else URL.revokeObjectURL(objectUrl) }).catch(() => { if (active) setError(true) }); return () => { active = false; if (objectUrl) URL.revokeObjectURL(objectUrl) } }, [address.url])
  if (!canShareInvitation(invitation)) return <p className="cw-note">{t('unavailable')}</p>
  return <div className="cw-form">{error ? <p className="cw-inline-warning">{t('p2.downloadError')}</p> : image ? <img className="cw-real-qr" src={image.url} width="300" height="300" alt={t('p2.qr')} /> : <div className="cw-skeleton" style={{ height: 160 }} aria-label={t('loading')} role="status" />}{address.local && <p className="cw-note">{t('p2.localQr')}</p>}<button className="cw-button cw-button--outline" type="button" disabled={!image || error} onClick={() => image && void run(() => downloadBlob(image.blob, safeFilename(`${invitation.event.title[language]}-${address.local ? 'LOCAL-' : ''}QR`) + '.png'), 'p2.downloaded')}>{t('p2.downloadQr')}</button></div>
}
