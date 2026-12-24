export type TemplateReadinessStatus = 'ready' | 'coming_soon'

export type AdminTemplateSortOption = 'sort_order' | 'newest' | 'updated' | 'price_asc' | 'price_desc' | 'name'

export interface TemplateCategoryItem {
  id: string
  slug: string
  nameAr: string
  nameEn: string
  sortOrder: number
}

export interface PublicTemplateCategory extends TemplateCategoryItem {
  count: number
}

export interface PublicTemplateRecord {
  id: string
  nameAr: string
  nameEn: string
  slug: string
  categoryId: string
  categoryNameAr: string
  categoryNameEn: string
  descriptionAr: string
  descriptionEn: string
  previewImage: string | null
  demoUrl: string | null
  price: number | null
  currency: string
  status: TemplateReadinessStatus
  isFeatured: boolean
  sortOrder: number
}

export interface PublicTemplatesListResult {
  items: PublicTemplateRecord[]
  total: number
  categories: PublicTemplateCategory[]
}

export interface AdminTemplateRecord {
  id: string
  nameAr: string
  nameEn: string
  slug: string
  categoryId: string
  categoryNameAr: string
  categoryNameEn: string
  descriptionAr: string
  descriptionEn: string
  previewImage: string | null
  demoUrl: string | null
  price: number | null
  currency: string
  status: TemplateReadinessStatus
  isPublished: boolean
  isFeatured: boolean
  sortOrder: number
  linkedInvitationsCount: number
  createdAt: string
  updatedAt: string
}

export interface AdminTemplateSummary {
  total: number
  ready: number
  comingSoon: number
  published: number
  hidden: number
  featured: number
}

export interface AdminTemplatesListResult {
  items: AdminTemplateRecord[]
  total: number
  page: number
  pageSize: number
  totalPages: number
  summary: AdminTemplateSummary
  categories: TemplateCategoryItem[]
}

export interface AdminTemplateCreateInput {
  id?: string
  nameAr: string
  nameEn: string
  slug: string
  categoryId: string
  descriptionAr?: string
  descriptionEn?: string
  previewImage?: string | null
  demoUrl?: string | null
  price?: number | null
  currency?: string
  status?: TemplateReadinessStatus
  isPublished?: boolean
  isFeatured?: boolean
  sortOrder?: number
}

export interface AdminTemplatePatchInput {
  nameAr?: string
  nameEn?: string
  slug?: string
  categoryId?: string
  descriptionAr?: string
  descriptionEn?: string
  previewImage?: string | null
  demoUrl?: string | null
  price?: number | null
  currency?: string
  status?: TemplateReadinessStatus
  isPublished?: boolean
  isFeatured?: boolean
  sortOrder?: number
}

export interface AdminTemplateBulkImportError {
  index: number
  slug: string
  code: string
  message: string
}

export interface AdminTemplateBulkImportResult {
  imported: number
  skipped: number
  failed: number
  errors: AdminTemplateBulkImportError[]
  items: AdminTemplateRecord[]
}

export interface AdminTemplateBulkPublishResult {
  updated: number
  isPublished: boolean
}

export interface AdminTemplateUploadResult {
  key: string
  url: string
  contentType: string
  size: number
}
