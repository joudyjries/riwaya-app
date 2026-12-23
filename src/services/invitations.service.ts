import { SITE_CURRENCY, sumMoney } from '@/config/currency'
import type { InvitationDraft, InvitationFeature, InvitationPackage, Order, PricingBreakdown } from '@/types/invitation'
import { createId } from '@/lib/id'
import { invitationFeatureCatalog, invitationPackages } from '@/features/invitations/data'
import type { InvitationTemplate } from '@/types/template'

export interface PricingInput {
  template: InvitationTemplate
  package: InvitationPackage
  enabledFeatures: InvitationFeature[]
}

export function calculatePricing({ template, package: selectedPackage, enabledFeatures }: PricingInput): PricingBreakdown {
  const items = [
    { id: 'template', label: { ar: `قالب ${template.name.ar}`, en: `${template.name.en} template` }, amount: template.price ?? 0 },
    { id: `package-${selectedPackage.id}`, label: selectedPackage.name, amount: selectedPackage.price },
    ...enabledFeatures
      .map((featureId) => invitationFeatureCatalog.find((feature) => feature.id === featureId))
      .filter((feature): feature is (typeof invitationFeatureCatalog)[number] => Boolean(feature && feature.price > 0 && !selectedPackage.includedFeatures.includes(feature.id)))
      .map((feature) => ({ id: feature.id, label: { ar: feature.labelKey, en: feature.labelKey }, amount: feature.price })),
  ]
  const subtotal = sumMoney(items.map((item) => item.amount))
  return { currency: SITE_CURRENCY, items, subtotal, total: subtotal }
}

export async function createMockOrder(draft: InvitationDraft, pricing: PricingBreakdown): Promise<Order> {
  const selectedPackage = invitationPackages.find((item) => item.id === draft.packageId) ?? invitationPackages[0]
  return {
    id: createId('order'),
    invitationDraftId: draft.id,
    packageId: selectedPackage.id,
    status: 'pending_review',
    pricing,
    contact: {
      fullName: draft.contact.fullName,
      email: draft.contact.email,
      phone: draft.contact.phone,
    },
    notes: draft.orderNotes,
    createdAt: new Date().toISOString(),
  }
}
