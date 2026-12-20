import type { InvitationTemplate } from '@/types/template'
import type { InvitationRegistryTemplate } from '@/types/invitation-engine'
import type { CentralTemplateAdapter } from './adapters/internal.adapter'

export const invitationTemplateRegistry: InvitationRegistryTemplate[] = [
  ...['template-01', 'template-02', 'template-09', 'template-10', 'template-11', 'template-12', 'template-13', 'template-14', 'template-15'].map((id) => ({ id, version: '1.0.0', kind: 'internal' as const, adapterKey: 'internal' })),
]

const internalAdapterLoaders: Record<string, () => Promise<CentralTemplateAdapter>> = Object.fromEntries(
  invitationTemplateRegistry.map((item) => [item.id, () => import('./adapters/internal.adapter').then(({ createInternalTemplateAdapter }) => createInternalTemplateAdapter(item.id))]),
)

export async function loadTemplateAdapter(template: InvitationTemplate): Promise<CentralTemplateAdapter> {
  const loader = internalAdapterLoaders[template.id]
  if (loader) return loader()
  return import('./adapters/external.adapter').then(({ createExternalTemplateAdapter }) => createExternalTemplateAdapter(template.id))
}

export function getRegisteredTemplate(templateId: string) {
  return invitationTemplateRegistry.find((item) => item.id === templateId)
}
