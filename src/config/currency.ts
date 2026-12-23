export const SITE_CURRENCY = 'SYP' as const
export const CURRENCY_STORAGE_VERSION = 'SYP_NEW_2026' as const

export const CURRENCY_REFERENCE = {
  date: '2026-12-21',
  verifiedAt: '2026-12-22',
  bulletin: '239/2026',
  source: 'https://www.qnb.com/sites/qnb/qnbsyria/document/en/QNBS-FX-21-12-2026',
  // Midpoints of the published minimum/maximum, in NEW Syrian pounds.
  rates: { USD: 134.5, SAR: 35.85, SYP: 1 },
} as const

export function roundMoney(amount: number) {
  return Math.round((amount + Number.EPSILON * Math.max(1, Math.abs(amount))) * 100) / 100
}

export function sumMoney(amounts: number[]) {
  return amounts.reduce((total, amount) => total + Math.round(amount * 100), 0) / 100
}

// Used only for pre-migration records and seed prices originally in USD/SAR.
export function convertLegacyMoney(amount: number, currency: string) {
  const rate = CURRENCY_REFERENCE.rates[currency as keyof typeof CURRENCY_REFERENCE.rates]
  if (rate === undefined) throw new RangeError(`Unsupported source currency: ${currency}`)
  const sourceMinorUnits = Math.round(roundMoney(amount) * 100)
  const rateMinorUnits = Math.round(rate * 100)
  return Math.round(sourceMinorUnits * rateMinorUnits / 100) / 100
}

export function convertLegacyPriceList(prices: Record<string, number>, currency: string) {
  return Object.fromEntries(Object.entries(prices).map(([id, amount]) => [id, convertLegacyMoney(amount, currency)]))
}

export function getCurrencyLabel(language = 'ar') {
  return language.startsWith('ar') ? 'ل.س جديدة' : 'SYP (new)'
}

export function getCurrencyName(language = 'ar') {
  return language.startsWith('ar') ? 'الليرة السورية الجديدة' : 'New Syrian pound'
}

export function formatMoneyAmount(amount: number, language = 'ar') {
  return new Intl.NumberFormat(language.startsWith('ar') ? 'ar-SY' : 'en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount)
}

// Monetary values passed here are already denominated in the new Syrian pound.
export function formatMoney(amount: number, language = 'ar') {
  return `${formatMoneyAmount(amount, language)} ${getCurrencyLabel(language)}`
}
