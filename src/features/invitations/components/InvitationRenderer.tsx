import { useEffect, useMemo } from 'react'
import { trackInvitationEvent } from '@/services/mock-interactions.service'

import { loadTemplateAdapter } from '@/features/invitations/registry'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { invitationFeatureSchema, type InvitationFeature } from '@/types/invitation'
import type { InvitationRenderData } from '@/types/invitation-engine'
import { Skeleton } from '@/components/ui'
import { AddToCalendar, CountdownTimer, EventDetails, EventHero, EventTimeline, Guestbook, InvitationFooter, InvitationMessage, LocationMap, MemoryBanner, MusicPlayer, OpeningExperience, PhotoGallery, RsvpForm, SharingActions, VideoSection } from './invitation-sections'

interface InvitationRendererProps {
  data: InvitationRenderData
  token?: string
  preview?: boolean
}

function RenderError() {
  const { t } = useTranslation()
  return <div className="grid min-h-screen place-items-center bg-brand-dark px-5 text-center text-ivory"><p className="text-sm text-ivory/60">{t('invitationEngine.preview.adapterUnavailable')}</p></div>
}

export function InvitationRenderer({ data, token, preview = false }: InvitationRendererProps) {
  useEffect(() => { if (!preview && (data.theme.openingEffect === 'none' || window.matchMedia('(prefers-reduced-motion: reduce)').matches)) void trackInvitationEvent(data.id, 'invitation_opened', { once: true, mode: data.accessMode }) }, [data.id, data.accessMode, data.theme.openingEffect, preview])
  const { data: adapter, isLoading } = useQuery({ queryKey: ['invitation-template-adapter', data.template.id], queryFn: () => loadTemplateAdapter(data.template) })
  const tokens = adapter?.getVisualTokens(data.template) ?? data.visual
  const featureSet = useMemo(() => new Set<InvitationFeature>(data.enabledFeatures.filter((feature) => invitationFeatureSchema.safeParse(feature).success)), [data.enabledFeatures])
  const visible = (id: string) => data.sections.some((section) => section.id === id && section.visible)
  if (isLoading) return <div className="grid min-h-screen place-items-center bg-brand-dark p-6"><Skeleton className="h-[70vh] w-full max-w-3xl rounded-panel bg-white/10" /></div>
  if (!adapter) return <RenderError />
  const language = data.theme.language
  const style = {
    '--invitation-accent': tokens.accentHex,
    '--invitation-accent-soft': tokens.accentSoftHex,
    fontFamily: language === 'ar' ? '"Marhey", sans-serif' : undefined,
  } as React.CSSProperties
  return <div className={`${tokens.shellClass} min-h-screen overflow-x-hidden ${tokens.bodyClass}`} style={style} dir={language === 'ar' ? 'rtl' : 'ltr'}>
    {!preview && data.theme.openingEffect !== 'none' && <OpeningExperience data={data} tokens={tokens} preview={preview} onOpen={() => void trackInvitationEvent(data.id, 'invitation_opened', { once: true, preview, mode: data.accessMode })} />}
    <div className="transition-opacity duration-700">
      <EventHero data={data} tokens={tokens} preview={preview} guest={data.guest} />
      <MemoryBanner data={data} tokens={tokens} preview={preview} />
      {visible('story') && <InvitationMessage data={data} tokens={tokens} preview={preview} />}
      {visible('details') && <EventDetails data={data} tokens={tokens} preview={preview} />}
      {featureSet.has('countdown') && data.lifecycleStatus !== 'memory_mode' && <CountdownTimer data={data} tokens={tokens} preview={preview} />}
      {visible('timeline') && featureSet.has('event_timeline') && <EventTimeline data={data} tokens={tokens} preview={preview} />}
      {visible('gallery') && featureSet.has('photo_gallery') && <PhotoGallery data={data} tokens={tokens} preview={preview} />}
      <VideoSection data={data} tokens={tokens} preview={preview} />
      {featureSet.has('music_player') && <MusicPlayer data={data} tokens={tokens} preview={preview} />}
      {visible('location') && featureSet.has('location_map') && <LocationMap data={data} tokens={tokens} preview={preview} />}
      {featureSet.has('add_to_calendar') && data.lifecycleStatus !== 'memory_mode' && <AddToCalendar data={data} tokens={tokens} preview={preview} />}
      {visible('rsvp') && featureSet.has('rsvp') && data.lifecycleStatus !== 'memory_mode' && <RsvpForm data={data} tokens={tokens} preview={preview} guest={data.guest} token={token} />}
      {data.allowGuestbook && featureSet.has('guestbook') && <Guestbook data={data} tokens={tokens} preview={preview} guest={data.guest} token={token} />}
      <SharingActions data={data} tokens={tokens} preview={preview} token={token} />
      {visible('footer') && <InvitationFooter data={data} tokens={tokens} preview={preview} />}
    </div>
  </div>
}

export function InvitationLoading() {
  return <div className="grid min-h-screen place-items-center bg-brand-dark p-6"><Skeleton className="h-[70vh] w-full max-w-3xl rounded-panel bg-white/10" /></div>
}
