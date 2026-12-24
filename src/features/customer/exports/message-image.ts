import type { CustomerEvent, GuestMessage } from '../dashboard-types'
import { dashboardLocale } from '../dashboard-format'

export type MessageStyle = 'plum' | 'ivory' | 'rose'
export const messagePalettes = { plum: { background: '#241230', surface: '#41274F', text: '#FFF7EA', accent: '#F4D9A4', muted: '#E4D6ED' }, ivory: { background: '#DFCEE9', surface: '#F3EAF7', text: '#241230', accent: '#8F6A35', muted: '#594362' }, rose: { background: '#C4B0D1', surface: '#E6D8ED', text: '#241230', accent: '#8F6A35', muted: '#594362' } } as const
export async function exportFontsReady() {
  await Promise.all([document.fonts.load('400 36px "El Messiri"'), document.fonts.load('600 36px "El Messiri"'), document.fonts.load('400 24px "El Messiri"')])
  await document.fonts.ready
}
export function canvasTextLines(context: CanvasRenderingContext2D, text: string, width: number): string[] {
  const lines: string[] = []
  for (const paragraph of text.split(/\r?\n/)) {
    let line = ''
    for (const word of paragraph.split(/\s+/)) {
      const trial = line ? line + ' ' + word : word
      if (context.measureText(trial).width <= width) { line = trial; continue }
      if (line) lines.push(line)
      line = ''
      for (const segment of new Intl.Segmenter('ar', { granularity: 'grapheme' }).segment(word)) {
        if (context.measureText(line + segment.segment).width > width && line) { lines.push(line); line = '' }
        line += segment.segment
      }
    }
    lines.push(line)
  }
  return lines.length ? lines : ['']
}
export function drawMessageOrnament(context: CanvasRenderingContext2D, x: number, y: number, color: string) {
  context.save(); context.strokeStyle = color; context.lineWidth = 1.4
  context.beginPath(); context.moveTo(x - 70, y); context.lineTo(x - 12, y); context.moveTo(x + 12, y); context.lineTo(x + 70, y); context.stroke()
  context.beginPath(); context.moveTo(x, y - 5); context.lineTo(x + 5, y); context.lineTo(x, y + 5); context.lineTo(x - 5, y); context.closePath(); context.stroke(); context.restore()
}
export async function createMessageImage(message: GuestMessage, invitation: CustomerEvent, style: MessageStyle, format: 'square' | 'story', language: 'ar' | 'en') {
  await exportFontsReady()
  const width = 1080, height = format === 'story' ? 1920 : 1080
  const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height
  const context = canvas.getContext('2d'); if (!context) throw new Error('canvasUnavailable')
  const palette = messagePalettes[style]
  context.fillStyle = palette.background; context.fillRect(0, 0, width, height)
  context.fillStyle = palette.surface; context.roundRect(45, 45, width - 90, height - 90, 28); context.fill()
  context.strokeStyle = palette.accent; context.globalAlpha = .45; context.lineWidth = 1.2; context.strokeRect(66, 66, width - 132, height - 132); context.globalAlpha = 1
  context.textAlign = 'center'; context.textBaseline = 'middle'; context.direction = language === 'ar' ? 'rtl' : 'ltr'
  context.fillStyle = palette.accent; context.font = '600 29px "El Messiri", serif'; context.fillText('R I W A Y A', width / 2, 128)
  drawMessageOrnament(context, width / 2, 176, palette.accent)
  const text = language === 'en' ? message.messageEn ?? message.message : message.message
  const usableHeight = height - 440
  let fontSize = format === 'story' ? 56 : 44, lines: string[]
  do { context.font = `400 ${fontSize}px "El Messiri", sans-serif`; lines = canvasTextLines(context, text, width - 210); if (lines.length * fontSize * 1.9 <= usableHeight) break; fontSize-- } while (fontSize > 5)
  const lineHeight = fontSize * 1.9
  const start = 220 + (usableHeight - lines.length * lineHeight) / 2 + lineHeight / 2
  context.fillStyle = palette.text
  for (const [index, line] of lines.entries()) context.fillText(line, width / 2, start + index * lineHeight)
  drawMessageOrnament(context, width / 2, height - 220, palette.accent)
  context.fillStyle = palette.text; context.font = '500 29px "El Messiri", sans-serif'; context.fillText(language === 'en' ? message.guestNameEn ?? message.guestName : message.guestName, width / 2, height - 170, width - 190)
  context.fillStyle = palette.muted; context.font = '400 22px "El Messiri", sans-serif'; context.fillText(invitation.event.title[language], width / 2, height - 119, width - 180)
  context.font = '400 20px "El Messiri", sans-serif'; context.fillText(new Intl.DateTimeFormat(dashboardLocale(language), { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'Asia/Damascus' }).format(new Date(invitation.event.date + 'T12:00:00+03:00')), width / 2, height - 80)
  return { canvas, fontSize }
}
