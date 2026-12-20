import { useMemo } from 'react'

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
    {!preview && data.theme.openingEffect !== 'none' && <OpeningExperience data={data} tokens={tokens} onOpen={() => undefined} />}
    <div className="transition-opacity duration-700">
      <EventHero data={data} tokens={tokens} guest={data.guest} />
      <MemoryBanner data={data} tokens={tokens} />
      {visible('story') && <InvitationMessage data={data} tokens={tokens} />}
      {visible('details') && <EventDetails data={data} tokens={tokens} />}
      {featureSet.has('countdown') && data.lifecycleStatus !== 'memory_mode' && <CountdownTimer data={data} tokens={tokens} />}
      {visible('timeline') && featureSet.has('event_timeline') && <EventTimeline data={data} tokens={tokens} />}
      {visible('gallery') && featureSet.has('photo_gallery') && <PhotoGallery data={data} tokens={tokens} />}
      <VideoSection data={data} tokens={tokens} />
      {featureSet.has('music_player') && <MusicPlayer data={data} tokens={tokens} />}
      {visible('location') && featureSet.has('location_map') && <LocationMap data={data} tokens={tokens} />}
      {featureSet.has('add_to_calendar') && data.lifecycleStatus !== 'memory_mode' && <AddToCalendar data={data} tokens={tokens} />}
      {visible('rsvp') && featureSet.has('rsvp') && data.lifecycleStatus !== 'memory_mode' && <RsvpForm data={data} tokens={tokens} guest={data.guest} token={token} preview={preview} />}
      {data.allowGuestbook && featureSet.has('guestbook') && <Guestbook data={data} tokens={tokens} guest={data.guest} token={token} preview={preview} />}
      <SharingActions data={data} tokens={tokens} token={token} />
      {visible('footer') && <InvitationFooter data={data} tokens={tokens} />}
    </div>
  </div>
}

export function InvitationLoading() {
  return <div className="grid min-h-screen place-items-center bg-brand-dark p-6"><Skeleton className="h-[70vh] w-full max-w-3xl rounded-panel bg-white/10" /></div>
}
