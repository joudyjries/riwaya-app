export interface ParsedImportPayload {
  items: Array<Record<string, unknown>>
  format: 'json' | 'csv'
}

function parseBooleanCell(raw: unknown): boolean | undefined {
  if (typeof raw === 'boolean') return raw
  if (typeof raw === 'number') return raw === 1
  if (typeof raw !== 'string') return undefined
  const normalized = raw.trim().toLowerCase()
  if (normalized === 'true' || normalized === '1' || normalized === 'yes') return true
  if (normalized === 'false' || normalized === '0' || normalized === 'no') return false
  return undefined
}

function parseNumberCell(raw: unknown): number | null | undefined {
  if (raw === undefined) return undefined
  if (raw === null) return null
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : undefined
  if (typeof raw !== 'string') return undefined
  const trimmed = raw.trim()
  if (!trimmed) return null
  const parsed = Number(trimmed)
  return Number.isFinite(parsed) ? parsed : undefined
}

function stringCell(raw: unknown): string | undefined {
  if (raw === undefined || raw === null) return undefined
  return String(raw).trim()
}

function normalizeImportedRow(raw: Record<string, unknown>): Record<string, unknown> {
  const pick = (...keys: string[]) => {
    for (const key of keys) {
      if (key in raw && raw[key] !== undefined) return raw[key]
    }
    return undefined
  }

  const normalized: Record<string, unknown> = {}
  const id = stringCell(pick('id'))
  if (id) normalized.id = id

  const nameAr = stringCell(pick('nameAr', 'name_ar'))
  if (nameAr !== undefined) normalized.nameAr = nameAr

  const nameEn = stringCell(pick('nameEn', 'name_en'))
  if (nameEn !== undefined) normalized.nameEn = nameEn

  const slug = stringCell(pick('slug'))
  if (slug !== undefined) normalized.slug = slug.toLowerCase()

  const categoryId = stringCell(pick('categoryId', 'category_id', 'category'))
  if (categoryId !== undefined) normalized.categoryId = categoryId

  const descriptionAr = stringCell(pick('descriptionAr', 'description_ar'))
  if (descriptionAr !== undefined) normalized.descriptionAr = descriptionAr

  const descriptionEn = stringCell(pick('descriptionEn', 'description_en'))
  if (descriptionEn !== undefined) normalized.descriptionEn = descriptionEn

  const previewImage = stringCell(pick('previewImage', 'preview_image', 'coverImage', 'cover_image'))
  if (previewImage !== undefined) normalized.previewImage = previewImage || null

  const demoUrl = stringCell(pick('demoUrl', 'demo_url'))
  if (demoUrl !== undefined) normalized.demoUrl = demoUrl || null

  const price = parseNumberCell(pick('price'))
  if (price !== undefined) normalized.price = price

  const currency = stringCell(pick('currency'))
  if (currency) normalized.currency = currency.toUpperCase()

  const status = stringCell(pick('status'))
  if (status) normalized.status = status === 'ready' ? 'ready' : 'coming_soon'

  const isPublished = parseBooleanCell(pick('isPublished', 'is_published'))
  if (isPublished !== undefined) normalized.isPublished = isPublished

  const isFeatured = parseBooleanCell(pick('isFeatured', 'is_featured'))
  if (isFeatured !== undefined) normalized.isFeatured = isFeatured

  const sortOrder = parseNumberCell(pick('sortOrder', 'sort_order'))
  if (typeof sortOrder === 'number') normalized.sortOrder = Math.trunc(sortOrder)

  return normalized
}

function parseCsvRows(input: string): string[][] {
  const rows: string[][] = []
  let currentRow: string[] = []
  let cell = ''
  let inQuotes = false
  const text = input.replace(/^\uFEFF/, '')

  for (let index = 0; index < text.length; index++) {
    const char = text[index]
    const next = text[index + 1]
    if (inQuotes) {
      if (char === '"' && next === '"') {
        cell += '"'
        index += 1
      } else if (char === '"') {
        inQuotes = false
      } else {
        cell += char
      }
      continue
    }
    if (char === '"') {
      inQuotes = true
    } else if (char === ',') {
      currentRow.push(cell)
      cell = ''
    } else if (char === '\r' && next === '\n') {
      currentRow.push(cell)
      rows.push(currentRow)
      currentRow = []
      cell = ''
      index += 1
    } else if (char === '\n' || char === '\r') {
      currentRow.push(cell)
      rows.push(currentRow)
      currentRow = []
      cell = ''
    } else {
      cell += char
    }
  }
  if (cell.length > 0 || currentRow.length > 0) {
    currentRow.push(cell)
    rows.push(currentRow)
  }
  return rows.filter((row) => row.some((value) => value.trim().length > 0))
}

export function parseTemplatesImportInput(rawText: string, filenameHint = ''): ParsedImportPayload {
  const trimmed = rawText.replace(/^\uFEFF/, '').trim()
  if (!trimmed) throw new Error('EMPTY_INPUT')

  const preferJson = filenameHint.toLowerCase().endsWith('.json') || trimmed.startsWith('[') || trimmed.startsWith('{')
  if (preferJson) {
    const parsed = JSON.parse(trimmed) as unknown
    const rawItems = Array.isArray(parsed)
      ? parsed
      : typeof parsed === 'object' && parsed !== null && Array.isArray((parsed as { items?: unknown }).items)
        ? (parsed as { items: unknown[] }).items
        : null
    if (!rawItems || rawItems.length === 0) throw new Error('NO_ITEMS')
    const items = rawItems.map((entry) => {
      if (typeof entry !== 'object' || entry === null || Array.isArray(entry)) throw new Error('INVALID_ROW')
      return normalizeImportedRow(entry as Record<string, unknown>)
    })
    return { items, format: 'json' }
  }

  const csvRows = parseCsvRows(trimmed)
  if (csvRows.length < 2) throw new Error('NO_ITEMS')
  const headers = csvRows[0].map((header) => header.trim())
  const items = csvRows.slice(1).map((values) => {
    const record: Record<string, unknown> = {}
    headers.forEach((header, columnIndex) => {
      if (header) record[header] = values[columnIndex] ?? ''
    })
    return normalizeImportedRow(record)
  })
  return { items, format: 'csv' }
}

export function slugifyTemplateName(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120)
}
