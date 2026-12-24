import type { CustomerEvent } from '../dashboard-types'
import type { InvitationEvent } from '@/types/invitation-engine'

export function invitationPublicUrl(slug: string, personalToken?: string, publicOrigin?: string) {
  const base = publicOrigin || import.meta.env?.VITE_PUBLIC_SITE_URL || window.location.origin
  let parsed: URL
  try { parsed = new URL(base) } catch { parsed = new URL(typeof window === 'undefined' ? 'http://localhost' : window.location.origin) }
  const local = /(^|\.)localhost$/.test(parsed.hostname) || parsed.hostname === '[::1]' || /^(127\.|0\.0\.0\.0|192\.168\.|10\.|172\.(1[6-9]|2[0-9]|3[01])\.)/.test(parsed.hostname)
  const invalid = !['http:', 'https:'].includes(parsed.protocol) || /(^|\.)(example|invalid|test)$/.test(parsed.hostname) || /(^|\.)example\.(com|org|net)$/.test(parsed.hostname)
  const url = new URL(`/invite/${encodeURIComponent(slug)}${personalToken ? '/g/' + encodeURIComponent(personalToken) : ''}`, parsed.origin).href
  return { url, local, shareable: !local && !invalid && parsed.protocol === 'https:' }
}
function escapeCalendar(value: string) { return value.replaceAll('\\', '\\\\').replace(/\r?\n/g, '\\n').replaceAll(';', '\\;').replaceAll(',', '\\,') }
function foldCalendarLine(line: string) {
  const encoder = new TextEncoder(), chunks: string[] = []; let current = '', bytes = 0
  for (const char of line) { const size = encoder.encode(char).length; if (bytes + size > 73) { chunks.push(current); current = ' '; bytes = 1 } current += char; bytes += size }
  chunks.push(current); return chunks.join('\r\n')
}
export function createCalendarFile(id: string, event: InvitationEvent, language: 'ar' | 'en', now = new Date()) {
  const start = new Date(`${event.date}T${event.time}:00+03:00`)
  if (!Number.isFinite(start.getTime())) throw new Error('invalidDate')
  const stamp = (date: Date) => date.toISOString().replaceAll('-', '').replaceAll(':', '').replace(/\.\d{3}Z$/, 'Z')
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//RIWAYA//Local invitation//AR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT', `UID:${escapeCalendar(id)}@riwaya`, `DTSTAMP:${stamp(now)}`, `DTSTART:${stamp(start)}`, `DTEND:${stamp(new Date(start.getTime() + 2 * 3600000))}`, `SUMMARY:${escapeCalendar(event.title[language])}`, `DESCRIPTION:${escapeCalendar(event.invitationText[language])}`, `LOCATION:${escapeCalendar(event.venue[language] + ' — ' + event.address[language])}`, 'END:VEVENT', 'END:VCALENDAR'].map(foldCalendarLine).join('\r\n') + '\r\n'
}
export function seatingRelevant(invitation: CustomerEvent) { return invitation.enabledFeatures?.includes('rsvp') && !['birth', 'opening'].includes(invitation.category) }
export async function createQrCanvas(url: string) {
  const { default: qrcode } = await import('qrcode-generator')
  const qr = qrcode(0, 'M'); qr.addData(url); qr.make()
  const count = qr.getModuleCount(), cell = 12, margin = 4
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = (count + margin * 2) * cell
  const context = canvas.getContext('2d'); if (!context) throw new Error('canvasUnavailable')
  context.fillStyle = '#ffffff'; context.fillRect(0, 0, canvas.width, canvas.height); context.fillStyle = '#241230'
  for (let row = 0; row < count; row++) for (let column = 0; column < count; column++) if (qr.isDark(row, column)) context.fillRect((column + margin) * cell, (row + margin) * cell, cell, cell)
  return canvas
}
