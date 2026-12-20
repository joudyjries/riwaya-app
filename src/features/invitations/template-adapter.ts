import type { InvitationTemplate } from '@/types/template'
import { templateConfigurationSchema, type InvitationFeature, type TemplateConfiguration } from '@/types/invitation'

import { defaultInvitationSections, occasionWizardConfigs } from './data'

const featureMap: Record<string, InvitationFeature> = {
  rsvp: 'rsvp',
  countdown: 'countdown',
  music: 'music_player',
  gallery: 'photo_gallery',
  'guest-management': 'personalized_links',
}

const additionalFeaturesByTemplate: Record<string, InvitationFeature[]> = {
  'template-01': ['event_timeline', 'location_map', 'add_to_calendar'],
  'template-02': ['location_map', 'add_to_calendar'],
  'template-09': ['event_timeline', 'location_map', 'add_to_calendar'],
  'template-10': ['location_map', 'add_to_calendar'],
  'template-11': ['event_timeline', 'location_map', 'add_to_calendar'],
  'template-14': ['location_map', 'add_to_calendar'],
  'template-15': ['event_timeline', 'location_map', 'add_to_calendar'],
}

export interface TemplateAdapter {
  getConfiguration: (template: InvitationTemplate) => TemplateConfiguration
  supportsCustomizedExternalPreview: (template: InvitationTemplate) => boolean
}

function uniqueFeatures(features: InvitationFeature[]) {
  return [...new Set(features)]
}

export const invitationTemplateAdapter: TemplateAdapter = {
  getConfiguration(template) {
    const occasion = occasionWizardConfigs[template.categoryIds[0]]
    const mappedFeatures = template.features.flatMap((feature) => featureMap[feature] ?? [])
    const supportedFeatures = uniqueFeatures([...mappedFeatures, ...(additionalFeaturesByTemplate[template.id] ?? [])])
    const sections = defaultInvitationSections.map((section) => ({
      ...section,
      visible: section.id !== 'timeline' || supportedFeatures.includes('event_timeline'),
    }))

    return templateConfigurationSchema.parse({
      templateId: template.id,
      occasionIds: template.categoryIds,
      requiredFields: ['hostNames', 'title', 'date', 'time', 'venue', 'invitationText'],
      optionalFields: occasion.fields.filter((field) => !['hostNames', 'title', 'date', 'time', 'venue', 'invitationText'].includes(field)),
      supportedFonts: ['naskh', 'cormorant', 'manrope', 'playfair'],
      availableColors: template.colors,
      sections,
      supportedFeatures,
      livePreview: false,
      previewMode: template.status === 'ready' ? 'local' : 'concept',
      allowSectionReordering: template.status === 'ready',
      allowSectionVisibility: template.status === 'ready',
      allowImageUpload: true,
      allowMusicUpload: supportedFeatures.includes('music_player'),
    })
  },
  supportsCustomizedExternalPreview() {
    return false
  },
}

export function getTemplateConfiguration(template: InvitationTemplate) {
  return invitationTemplateAdapter.getConfiguration(template)
}
