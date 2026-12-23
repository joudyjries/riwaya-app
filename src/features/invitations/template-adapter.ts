import type { InvitationTemplate } from '@/types/template'
import { templateConfigurationSchema, type TemplateConfiguration } from '@/types/invitation'

import { createDefaultSections, invitationFeatureCatalog, occasionWizardConfigs } from './data'

export interface TemplateAdapter {
  getConfiguration: (template: InvitationTemplate) => TemplateConfiguration
  supportsCustomizedExternalPreview: (template: InvitationTemplate) => boolean
}

export const invitationTemplateAdapter: TemplateAdapter = {
  getConfiguration(template) {
    const occasion = occasionWizardConfigs[template.categoryIds[0]]
    const supportedFeatures = invitationFeatureCatalog.map((feature) => feature.id)

    return templateConfigurationSchema.parse({
      templateId: template.id,
      occasionIds: template.categoryIds,
      requiredFields: ['hostNames', 'title', 'date', 'time', 'venue', 'invitationText'],
      optionalFields: occasion.fields.filter((field) => !['hostNames', 'title', 'date', 'time', 'venue', 'invitationText'].includes(field)),
      supportedFonts: ['naskh', 'cormorant', 'manrope', 'playfair'],
      availableColors: template.colors,
      sections: createDefaultSections(),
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
