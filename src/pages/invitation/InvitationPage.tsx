import { useEffect } from 'react'
import { Link, useParams } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { LockKeyhole, RefreshCw, ShieldAlert } from 'lucide-react'

import { InvitationLoading, InvitationRenderer } from '@/features/invitations/components/InvitationRenderer'
import { getPersonalInvitation, getPublicInvitation, recordInvitationVisit } from '@/services/invitation-engine.service'
import { SeoMeta } from '@/components/shared'
import { Button } from '@/components/ui'
import type { InvitationResolution } from '@/services/invitation-engine.service'
import { useInvitationDataStore } from '@/stores/invitation-data.store'

function AccessState({ resolution }: { resolution: Exclude<InvitationResolution, { kind: 'ready' }> }) {
  const { t } = useTranslation()
  const title = resolution.kind === 'unavailable' ? t(`invitationEngine.lifecycle.${resolution.status}.title`) : t(resolution.message)
  const description = resolution.kind === 'unavailable' ? t(`invitationEngine.lifecycle.${resolution.status}.description`) : t(resolution.message)
  const Icon = resolution.kind === 'password_required' ? LockKeyhole : ShieldAlert
  return <main className="grid min-h-screen place-items-center bg-brand-dark px-5 py-20 text-center text-ivory"><div className="max-w-md"><div className="mx-auto grid size-16 place-items-center rounded-full border border-brand-gold/50 text-brand-champagne"><Icon size={25} /></div><h1 className="mt-6 font-display text-4xl">{title}</h1><p className="mt-4 text-sm leading-7 text-ivory/60">{description}</p><div className="mt-8 flex flex-wrap justify-center gap-3"><Link className="button button-gold" to="/">{t('errors.backHome')}</Link><Button variant="ghost" onClick={() => window.location.reload()} leadingIcon={<RefreshCw size={15} />}>{t('errors.refresh')}</Button></div></div></main>
}

export default function InvitationPage() {
  const { slug, token } = useParams()
  const personal = Boolean(token)
  const revision = useInvitationDataStore((state) => state.revision)
  const { data: resolution, isLoading } = useQuery({ queryKey: ['central-invitation', slug, token, revision], queryFn: () => personal ? getPersonalInvitation(slug ?? '', token ?? '') : getPublicInvitation(slug ?? ''), enabled: Boolean(slug), placeholderData: (previous) => previous })
  useEffect(() => {
    if (resolution?.kind === 'ready') void recordInvitationVisit({ invitationId: resolution.data.id, mode: personal ? 'personal' : 'public', guestId: personal ? resolution.data.guest?.id : undefined })
  }, [personal, resolution])
  if (isLoading || !resolution) return <InvitationLoading />
  if (resolution.kind !== 'ready') return <AccessState resolution={resolution} />
  const title = resolution.data.event.title.ar
  return <><SeoMeta title={title} description={resolution.data.event.invitationText.ar} image={resolution.data.media.find((item) => item.kind === 'image')?.url} /><InvitationRenderer data={resolution.data} token={token} /></>
}
