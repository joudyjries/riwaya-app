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
    getVisualTokens: () => invitationVisualTokensSchema.parse({ shellClass: 'bg-[#241230] text-[#FFF7EA]', surfaceClass: 'bg-[#392047]', accentHex: '#B9985E', accentSoftHex: '#F4D9A4', headingClass: 'font-display', bodyClass: 'font-sans', ornament: 'frame' }),
    supports: (feature) => feature === 'static_media' || feature === 'open_external_preview',
  }
}

export type ExternalTemplateLoader = (template: InvitationTemplate) => Promise<CentralTemplateAdapter>
