import { getCurrencyLabel } from '../../config/currency.ts'

/** Keep Arabic words and month names, with 0–9 throughout the customer workspace. */
export function dashboardLocale(language: string) {
  return language.startsWith('ar') ? 'ar-SY-u-nu-latn' : 'en-GB'
}

export function westernDigits(value: string) {
  return value.replace(/[\u0660-\u0669\u06f0-\u06f9]/g, digit =>
    String(digit.charCodeAt(0) - (digit >= '\u06f0' ? 0x06f0 : 0x0660)),
  )
}

export function dashboardNumber(value: number, options?: Intl.NumberFormatOptions) {
  return new Intl.NumberFormat('en-GB', { ...options, numberingSystem: 'latn' }).format(value)
}

export function dashboardDate(value: string, language: string, options?: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat(dashboardLocale(language), {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Damascus',
    ...options, numberingSystem: 'latn',
  }).format(new Date(value.length === 10 ? `${value}T12:00:00+03:00` : value))
}

export function dashboardTime(value: string, language: string) {
  return dashboardDate(`2026-01-01T${value}:00+03:00`, language, {
    day: undefined, month: undefined, year: undefined, hour: 'numeric', minute: '2-digit',
  })
}

export function dashboardRelative(value: string, language: string, now = Date.now()) {
  const minutes = Math.round((Date.parse(value) - now) / 60000)
  const formatter = new Intl.RelativeTimeFormat(dashboardLocale(language), { numeric: 'auto' })
  if (Math.abs(minutes) < 60) return formatter.format(minutes, 'minute')
  if (Math.abs(minutes) < 1440) return formatter.format(Math.round(minutes / 60), 'hour')
  return formatter.format(Math.round(minutes / 1440), 'day')
}

export function formatDashboardMoney(amount: number, language = 'ar') {
  return `${dashboardNumber(amount, { minimumFractionDigits: 0, maximumFractionDigits: 2 })} ${getCurrencyLabel(language)}`
}
