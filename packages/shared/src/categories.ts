export type AdminCategorySortOption = 'sort_order' | 'name' | 'templates_desc'

export interface PublicCategoryRecord {
  id: string
  slug: string
  nameAr: string
  nameEn: string
  descriptionAr: string
  descriptionEn: string
  coverImage: string | null
  sortOrder: number
  publishedTemplatesCount: number
}

export interface AdminCategoryRecord extends PublicCategoryRecord {
  isVisible: boolean
  templatesCount: number
  createdAt: string
  updatedAt: string
}

export interface AdminCategoriesSummary {
  total: number
  visible: number
  hidden: number
  withTemplates: number
}

export interface PublicCategoriesListResult {
  items: PublicCategoryRecord[]
  total: number
}

export interface AdminCategoriesListResult {
  items: AdminCategoryRecord[]
  total: number
  summary: AdminCategoriesSummary
}

export interface AdminCategoryCreateInput {
  id?: string
  slug: string
  nameAr: string
  nameEn: string
  descriptionAr?: string
  descriptionEn?: string
  coverImage?: string | null
  sortOrder?: number
  isVisible?: boolean
}

export interface AdminCategoryPatchInput {
  slug?: string
  nameAr?: string
  nameEn?: string
  descriptionAr?: string
  descriptionEn?: string
  coverImage?: string | null
  sortOrder?: number
  isVisible?: boolean
}
