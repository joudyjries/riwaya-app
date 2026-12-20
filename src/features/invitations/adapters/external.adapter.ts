import type { InvitationTemplate } from '@/types/template'
import { invitationVisualTokensSchema } from '@/types/invitation-engine'
import type { CentralTemplateAdapter } from './internal.adapter'
import { getTemplateConfiguration } from '@/features/invitations/template-adapter'

export function createExternalTemplateAdapter(templateId: string): CentralTemplateAdapter {
  return {
    id: templateId,
    version: 'external-1.0.0',
    kind: 'external',
    getConfiguration: getTemplateConfiguration,
    getVisualTokens: () => invitationVisualTokensSchema.parse({ shellClass: 'bg-[#21192D] text-[#F8F4EE]', surfaceClass: 'bg-[#3D2B49]', accentHex: '#C6A66B', accentSoftHex: '#E5CFA3', headingClass: 'font-display', bodyClass: 'font-sans', ornament: 'frame' }),
    supports: (feature) => feature === 'static_media' || feature === 'open_external_preview',
  }
}

export type ExternalTemplateLoader = (template: InvitationTemplate) => Promise<CentralTemplateAdapter>
