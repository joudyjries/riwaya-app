import { apiClient } from '@/services/api/client'
import type {
  AdminTemplateSortOption,
  PublicTemplateRecord,
  PublicTemplatesListResult,
  TemplateReadinessStatus,
} from '../../packages/shared/src/templates'

export interface PublicTemplatesListQuery {
  search?: string
  category?: string
  status?: TemplateReadinessStatus | ''
  featured?: boolean
  sort?: AdminTemplateSortOption
}

export const publicTemplatesApi = {
  async list(query: PublicTemplatesListQuery = {}, signal?: AbortSignal): Promise<PublicTemplatesListResult> {
    const response = await apiClient.get<{ data: PublicTemplatesListResult }>('/templates', {
      params: {
        search: query.search?.trim() || undefined,
        category: query.category || undefined,
        status: query.status || undefined,
        featured: query.featured === undefined ? undefined : String(query.featured),
        sort: query.sort || 'sort_order',
      },
      signal,
    })
    return response.data.data
  },
}

export function publicTemplateHref(template: PublicTemplateRecord): string {
  return '/templates?' + new URLSearchParams({ category: template.categoryId, design: template.slug }).toString()
}

export function publicTemplateReference(template: PublicTemplateRecord): string {
  const numericMatch = /^design-(\d+)$/i.exec(template.slug)
  if (numericMatch) return `RW-${numericMatch[1].padStart(3, '0')}`
  return template.slug.toUpperCase()
}

export function resolvePublicTemplateImage(previewImage: string | null, view: 'card' | 'full' = 'card'): string | null {
  if (!previewImage) return null
  if (view === 'full' && previewImage.startsWith('/images/gallery/v2/') && previewImage.endsWith('-720.webp')) {
    return previewImage.replace(/-720\.webp$/, '-full.webp')
  }
  return previewImage
}
