import { templatePriceBands } from '@/features/templates/price-bands'
import { getAdminTemplatesSnapshot } from '@/stores/admin.store'
import type { InvitationTemplate, TemplateCategory, TemplateStatus, TemplateStyle } from '@/types/template'

export type TemplatePriceFilter = 'any' | 'under_200' | 'between_200_500' | 'custom'
export type TemplateSort = 'newest' | 'price_asc' | 'price_desc'

export interface TemplateQuery {
  search?: string
  category?: TemplateCategory
  color?: string
  style?: TemplateStyle
  price?: TemplatePriceFilter
  status?: TemplateStatus
  sort?: TemplateSort
  page?: number
  pageSize?: number
}

export interface PaginatedTemplates {
  items: InvitationTemplate[]
  total: number
  page: number
  pageSize: number
  totalPages: number
  hasNextPage: boolean
}

function matchesPrice(template: InvitationTemplate, filter: TemplatePriceFilter) {
  if (filter === 'any') return true
  if (filter === 'custom') return template.price === undefined
  if (template.price === undefined) return false
  return filter === 'under_200' ? template.price < templatePriceBands.budget : template.price >= templatePriceBands.budget && template.price <= templatePriceBands.standard
}

export async function getTemplates(query: TemplateQuery = {}): Promise<PaginatedTemplates> {
  const search = query.search?.trim().toLowerCase() ?? ''
  const status = query.status
  const catalog = getAdminTemplatesSnapshot()
  const filtered = catalog
    .filter((template) => template.isPublished)
    .filter((template) => !search || `${template.name.ar} ${template.name.en} ${template.description.ar} ${template.description.en}`.toLowerCase().includes(search))
    .filter((template) => !query.category || template.categoryIds.includes(query.category))
    .filter((template) => !query.color || template.colors.some((color) => color.id === query.color))
    .filter((template) => !query.style || template.styles.includes(query.style))
    .filter((template) => !query.price || matchesPrice(template, query.price))
    .filter((template) => !status || template.status === status)
    .sort((first, second) => {
      if (query.sort === 'price_asc') return (first.price ?? Number.MAX_SAFE_INTEGER) - (second.price ?? Number.MAX_SAFE_INTEGER)
      if (query.sort === 'price_desc') return (second.price ?? -1) - (first.price ?? -1)
      return second.updatedAt.localeCompare(first.updatedAt)
    })

  const pageSize = query.pageSize ?? 6
  const page = Math.max(1, query.page ?? 1)
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const start = (page - 1) * pageSize

  return {
    items: filtered.slice(start, start + pageSize),
    total: filtered.length,
    page,
    pageSize,
    totalPages,
    hasNextPage: page < totalPages,
  }
}

export async function getTemplateBySlug(slug: string): Promise<InvitationTemplate | null> {
  return getAdminTemplatesSnapshot().find((template) => template.slug === slug) ?? null
}

export async function getSimilarTemplates(template: InvitationTemplate): Promise<InvitationTemplate[]> {
  const primaryCategory = template.categoryIds[0]
  return getAdminTemplatesSnapshot()
    .filter((candidate) => candidate.isPublished && candidate.id !== template.id)
    .sort((first, second) => {
      const firstScore = Number(first.categoryIds.includes(primaryCategory)) + Number(first.styles.some((style) => template.styles.includes(style)))
      const secondScore = Number(second.categoryIds.includes(primaryCategory)) + Number(second.styles.some((style) => template.styles.includes(style)))
      return secondScore - firstScore
    })
    .slice(0, 3)
}
