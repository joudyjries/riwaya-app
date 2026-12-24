import { getTemplateConfiguration } from '@/features/invitations/template-adapter'
import type { InvitationTemplate } from '@/types/template'
import { invitationVisualTokensSchema, type InvitationVisualTokens } from '@/types/invitation-engine'

export interface CentralTemplateAdapter {
  id: string
  version: string
  kind: 'internal' | 'external'
  getConfiguration: (template: InvitationTemplate) => ReturnType<typeof getTemplateConfiguration>
  getVisualTokens: (template: InvitationTemplate) => InvitationVisualTokens
  supports: (feature: string) => boolean
}

const visualByTemplate: Record<string, InvitationVisualTokens> = {
  'template-01': { shellClass: 'bg-[#241230] text-[#FFF7EA]', surfaceClass: 'bg-[#392047]', accentHex: '#B9985E', accentSoftHex: '#F4D9A4', headingClass: 'font-display', bodyClass: 'font-sans', ornament: 'frame' },
  'template-02': { shellClass: 'bg-[#F8F4EE] text-[#21192D]', surfaceClass: 'bg-[#E8EDF0]', accentHex: '#8D9A9D', accentSoftHex: '#DDE5E7', headingClass: 'font-sans', bodyClass: 'font-sans', ornament: 'grid' },
  'template-09': { shellClass: 'bg-[#3D2B49] text-[#F8F4EE]', surfaceClass: 'bg-[#573B55]', accentHex: '#D6B8A7', accentSoftHex: '#F0DED3', headingClass: 'font-display', bodyClass: 'font-sans', ornament: 'petal' },
  'template-10': { shellClass: 'bg-[#241230] text-[#FFF7EA]', surfaceClass: 'bg-[#392047]', accentHex: '#B9985E', accentSoftHex: '#F4D9A4', headingClass: 'font-display', bodyClass: 'font-sans', ornament: 'halo' },
  'template-11': { shellClass: 'bg-[#F8F4EE] text-[#21192D]', surfaceClass: 'bg-[#EEF0F0]', accentHex: '#8D9A9D', accentSoftHex: '#D7DFE1', headingClass: 'font-sans', bodyClass: 'font-sans', ornament: 'grid' },
  'template-12': { shellClass: 'bg-[#FFF8F3] text-[#21192D]', surfaceClass: 'bg-[#F4E1DA]', accentHex: '#D6B8A7', accentSoftHex: '#F3D8CF', headingClass: 'font-display', bodyClass: 'font-sans', ornament: 'petal' },
  'template-13': { shellClass: 'bg-[#3D2B49] text-[#F8F4EE]', surfaceClass: 'bg-[#4B3E59]', accentHex: '#D6B8A7', accentSoftHex: '#F0DED3', headingClass: 'font-sans', bodyClass: 'font-sans', ornament: 'halo' },
  'template-14': { shellClass: 'bg-[#F5F4EE] text-[#21192D]', surfaceClass: 'bg-[#DCE0C9]', accentHex: '#77765B', accentSoftHex: '#B1AA8C', headingClass: 'font-display', bodyClass: 'font-sans', ornament: 'line' },
  'template-15': { shellClass: 'bg-[#253033] text-[#F8F4EE]', surfaceClass: 'bg-[#35464A]', accentHex: '#8D9A9D', accentSoftHex: '#D9E0DF', headingClass: 'font-sans', bodyClass: 'font-sans', ornament: 'grid' },
}

export function createInternalTemplateAdapter(templateId: string): CentralTemplateAdapter {
  return {
    id: templateId,
    version: '1.0.0',
    kind: 'internal',
    getConfiguration: getTemplateConfiguration,
    getVisualTokens: (template) => invitationVisualTokensSchema.parse(visualByTemplate[template.id] ?? visualByTemplate['template-01']),
    supports: (feature) => !['external_embed_customization'].includes(feature),
  }
}
