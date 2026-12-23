import type { GuestMessage, GuestResponse } from '../dashboard-types'
import { dashboardLocale } from '../dashboard-format.ts'

export const guestExportColumns = {
  name: { ar: 'اسم الضيف', en: 'Guest name' }, phone: { ar: 'رقم الهاتف', en: 'Phone' }, response: { ar: 'حالة الحضور', en: 'Attendance status' }, companions: { ar: 'عدد المرافقين', en: 'Companions' }, companionNames: { ar: 'أسماء المرافقين', en: 'Companion names' }, expected: { ar: 'العدد الإجمالي للحضور المتوقع', en: 'Expected attendance' }, notes: { ar: 'ملاحظات الضيف', en: 'Guest notes' }, congratulations: { ar: 'رسالة التهنئة', en: 'Congratulations' }, date: { ar: 'تاريخ الرد', en: 'Response date' }, time: { ar: 'وقت الرد', en: 'Response time' }, updated: { ar: 'آخر تعديل', en: 'Last update' }, checkedIn: { ar: 'حالة تسجيل الحضور', en: 'Check-in status' }, internal: { ar: 'الملاحظات الداخلية', en: 'Internal notes' },
}
export type GuestExportColumn = keyof typeof guestExportColumns
export const defaultGuestExportColumns: GuestExportColumn[] = ['name', 'phone', 'response', 'companions', 'expected', 'date', 'checkedIn']
export function csvCell(value: unknown, phone = false) {
  let text = String(value ?? '')
  // An apostrophe, never an Excel formula, preserves +/leading zero phone numbers.
  let first = 0
  while (first < text.length && (text.charCodeAt(first) <= 32 || /\s/.test(text[first]))) first++
  if (phone && text || ['=', '+', '@', '-'].includes(text[first])) text = "'" + text
  return '"' + text.replaceAll('"', '""') + '"'
}
export function createGuestCsv(guests: GuestResponse[], columns: GuestExportColumn[], language: 'ar' | 'en', options: { invitationId: string; messages?: GuestMessage[]; includePrivate?: boolean }) {
  const statuses = language === 'ar' ? { attending: 'مؤكد الحضور', declined: 'معتذر', maybe: 'لم يحسم بعد', pending: 'بانتظار الرد' } : { attending: 'Attending', declined: 'Declined', maybe: 'Undecided', pending: 'Awaiting reply' }
  const locale = dashboardLocale(language)
  const rows = guests.filter((guest) => guest.invitationId === options.invitationId && !guest.deletedAt && !guest.responseDeletedAt).map((guest) => {
    const confirmedCompanions = guest.companions.filter((companion) => companion.confirmed)
    const messages = (options.messages ?? []).filter((message) => message.guestId === guest.id && !message.deletedAt && (options.includePrivate || !message.isPrivate))
    const values: Record<GuestExportColumn, string | number> = { name: language === 'en' ? guest.nameEn ?? guest.name : guest.name, phone: guest.phone, response: statuses[guest.response], companions: guest.response === 'attending' ? confirmedCompanions.length : 0, companionNames: confirmedCompanions.map((companion) => companion.name).join(' / '), expected: guest.response === 'attending' ? 1 + confirmedCompanions.length : 0, notes: guest.message, congratulations: messages.map((message) => message.message).join('\n'), date: guest.respondedAt ? new Intl.DateTimeFormat(locale, { timeZone: 'Asia/Damascus', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(guest.respondedAt)) : '', time: guest.respondedAt ? new Intl.DateTimeFormat(locale, { timeZone: 'Asia/Damascus', hour: '2-digit', minute: '2-digit' }).format(new Date(guest.respondedAt)) : '', updated: guest.updatedAt ?? guest.respondedAt ?? '', checkedIn: language === 'ar' ? guest.checkedIn ? 'تم تسجيل الحضور' : 'لم يسجّل' : guest.checkedIn ? 'Checked in' : 'Not checked in', internal: guest.internalNote ?? '' }
    return columns.map((column) => csvCell(values[column], column === 'phone')).join(',')
  })
  if (!columns.length) throw new Error('noColumns')
  return '\uFEFF' + [columns.map((column) => csvCell(guestExportColumns[column][language])).join(','), ...rows].join('\r\n')
}
