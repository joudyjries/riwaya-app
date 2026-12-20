import { useQuery } from '@tanstack/react-query'
import { useSearchParams, useParams, Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import { LockKeyhole } from 'lucide-react'

import { InvitationLoading, InvitationRenderer } from '@/features/invitations/components/InvitationRenderer'
import { getInvitationPreview } from '@/services/invitation-engine.service'
import { SeoMeta } from '@/components/shared'

export default function InvitationPreviewPage() {
  const { slug } = useParams()
  const [searchParams] = useSearchParams()
  const { t } = useTranslation()
  const key = searchParams.get('key') ?? ''
  const { data: resolution, isLoading } = useQuery({ queryKey: ['central-invitation-preview', slug, key], queryFn: () => getInvitationPreview(slug ?? '', key), enabled: Boolean(slug) })
  if (isLoading || !resolution) return <InvitationLoading />
  if (resolution.kind !== 'ready') return <main className="grid min-h-screen place-items-center bg-brand-dark px-5 py-20 text-center text-ivory"><div className="max-w-md"><LockKeyhole className="mx-auto text-brand-champagne" size={32} /><h1 className="mt-5 font-display text-4xl">{t('invitationEngine.preview.title')}</h1><p className="mt-4 text-sm leading-7 text-ivory/60">{t(resolution.message)}</p><Link className="button button-gold mt-8" to="/">{t('errors.backHome')}</Link></div></main>
  return <><SeoMeta title={t('invitationEngine.preview.title')} description={t('invitationEngine.preview.description')} image={resolution.data.media.find((item) => item.kind === 'image')?.url} /><div className="fixed inset-x-0 top-0 z-[60] border-b border-brand-gold/30 bg-brand-dark/95 px-4 py-2 text-center text-xs text-brand-champagne backdrop-blur-md">{t('invitationEngine.preview.interactionsDisabled')}</div><InvitationRenderer data={resolution.data} preview /></>
}
