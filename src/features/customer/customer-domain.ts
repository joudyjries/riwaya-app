import type { GuestResponse } from './dashboard-types'

export function normalizeArabicSearch(value: string) {
  return value.normalize('NFKD').replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit))).replace(/[۰-۹]/g, (digit) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit))).replace(/\s+/g, ' ').trim().toLowerCase()
}
export interface GuestFilters { search?: string; status?: string; companions?: boolean; message?: boolean; checkedIn?: boolean; from?: string; group?: string; sort?: string }
export function filterGuestResponses(guests: GuestResponse[], filters: GuestFilters): GuestResponse[] {
  const search = normalizeArabicSearch(filters.search ?? '')
  const items = guests.filter((guest) => !guest.deletedAt && (!filters.status || guest.response === filters.status) && (!filters.companions || guest.companions.some((companion) => companion.confirmed)) && (!filters.message || Boolean(guest.congratulations)) && (!filters.checkedIn || guest.checkedIn) && (!filters.from || (guest.respondedAt ?? '').slice(0, 10) >= filters.from) && (!filters.group || guest.group === filters.group) && (!search || normalizeArabicSearch([guest.name, guest.nameEn, guest.phone, guest.email, guest.message, guest.congratulations, ...guest.companions.map((companion) => companion.name)].join(' ')).includes(search)))
  return items.sort((a, b) => filters.sort === 'name' ? a.name.localeCompare(b.name, 'ar') : filters.sort === 'companions' ? b.companions.filter((item) => item.confirmed).length - a.companions.filter((item) => item.confirmed).length : (filters.sort === 'oldest' ? 1 : -1) * (a.respondedAt ?? a.createdAt).localeCompare(b.respondedAt ?? b.createdAt))
}
export function calculateCapacity(expected: number, capacity: number | null, seatsPerTable: number | null, reserve = 0) {
  if (!Number.isInteger(expected) || expected < 0 || !Number.isInteger(reserve) || reserve < 0 || (capacity !== null && (!Number.isInteger(capacity) || capacity < 0)) || (seatsPerTable !== null && (!Number.isInteger(seatsPerTable) || seatsPerTable <= 0))) throw new Error('invalidCapacity')
  return { expected, reserve, requiredTables: seatsPerTable === null ? null : Math.ceil(expected / seatsPerTable), tablesWithReserve: seatsPerTable === null ? null : Math.ceil((expected + reserve) / seatsPerTable), available: capacity === null ? null : Math.max(0, capacity - expected), exceeds: capacity === null ? 0 : Math.max(0, expected - capacity), reserveExceeds: capacity === null ? 0 : Math.max(0, expected + reserve - capacity), utilization: capacity === null || capacity === 0 ? null : expected / capacity * 100 }
}
const eventDayFormatter = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Damascus', year: 'numeric', month: '2-digit', day: '2-digit' })
export function eventDateKey(value: string | Date) { return eventDayFormatter.format(new Date(value)) }
