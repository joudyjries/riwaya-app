import { CURRENCY_STORAGE_VERSION, SITE_CURRENCY, convertLegacyMoney, convertLegacyPriceList, roundMoney, sumMoney } from '../config/currency.ts'

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function sourceCurrency(record: Record<string, unknown>, fallback: string) {
  return typeof record.currency === 'string' ? record.currency.toUpperCase() : fallback
}

function migrateMoneyRecord(value: unknown, fields: string[], fallback: string) {
  if (!isRecord(value)) return value
  const currency = sourceCurrency(value, fallback)
  const result = { ...value, currency: SITE_CURRENCY } as Record<string, unknown>
  for (const field of fields) {
    if (typeof value[field] === 'number') result[field] = convertLegacyMoney(value[field], currency)
  }
  if (isRecord(value.addOnPrices)) result.addOnPrices = convertLegacyPriceList(value.addOnPrices as Record<string, number>, currency)
  return result
}

function migrateMarketingContent(value: unknown) {
  if (!isRecord(value) || !Array.isArray(value.plans)) return value
  return {
    ...value,
    plans: value.plans.map((plan) => {
      if (!isRecord(plan) || typeof plan.price !== 'string' || !plan.price.trim()) return plan
      const price = Number(plan.price.replaceAll(',', ''))
      return Number.isFinite(price) ? { ...plan, price: String(convertLegacyMoney(price, 'SAR')) } : plan
    }),
  }
}

export function migrateAdminCurrencyState(value: unknown) {
  if (!isRecord(value) || value.currencyVersion === CURRENCY_STORAGE_VERSION) return value
  const result: Record<string, unknown> = { ...value, currencyVersion: CURRENCY_STORAGE_VERSION }
  const groups = [
    ['templates', ['price'], 'SAR'],
    ['customers', ['totalSpend'], 'USD'],
    ['orders', ['subtotal', 'addOnsTotal', 'total', 'dueAmount'], 'USD'],
    ['payments', ['amount'], 'USD'],
    ['packages', ['price'], 'USD'],
  ] as const
  for (const [group, fields, fallback] of groups) {
    const records = value[group]
    if (Array.isArray(records)) result[group] = records.map((record) => migrateMoneyRecord(record, [...fields], fallback))
  }
  if (Array.isArray(value.coupons)) {
    const currency = isRecord(value.settings) && typeof value.settings.defaultCurrency === 'string' ? value.settings.defaultCurrency : 'USD'
    result.coupons = value.coupons.map((coupon) => isRecord(coupon) && coupon.type === 'fixed' && typeof coupon.value === 'number'
      ? { ...coupon, value: convertLegacyMoney(coupon.value, currency) }
      : coupon)
  }
  if (isRecord(value.content)) result.content = migrateMarketingContent(value.content)
  if (isRecord(value.settings)) result.settings = { ...value.settings, defaultCurrency: SITE_CURRENCY }
  return result
}

function migratePricing(value: unknown) {
  if (!isRecord(value)) return value
  const currency = sourceCurrency(value, 'SAR')
  const items = Array.isArray(value.items) ? value.items.map((item) => isRecord(item) && typeof item.amount === 'number'
    ? { ...item, amount: convertLegacyMoney(item.amount, currency) }
    : item) : []
  const subtotal = items.length ? sumMoney(items.map((item) => isRecord(item) && typeof item.amount === 'number' ? item.amount : 0))
    : typeof value.subtotal === 'number' ? convertLegacyMoney(value.subtotal, currency) : 0
  const discount = typeof value.subtotal === 'number' && typeof value.total === 'number' ? value.subtotal - value.total : 0
  return { ...value, currency: SITE_CURRENCY, items, subtotal, total: roundMoney(subtotal - convertLegacyMoney(discount, currency)) }
}

export function migrateInvitationDraftCurrencyState(value: unknown) {
  if (!isRecord(value) || value.currencyVersion === CURRENCY_STORAGE_VERSION) return value
  return {
    ...value,
    currencyVersion: CURRENCY_STORAGE_VERSION,
    ...(Array.isArray(value.drafts) ? { drafts: value.drafts.map((draft) => isRecord(draft) ? { ...draft, pricing: migratePricing(draft.pricing) } : draft) } : {}),
  }
}
