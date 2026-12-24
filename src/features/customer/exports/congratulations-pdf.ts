import type { CustomerEvent, GuestMessage } from '../dashboard-types'
import { dashboardLocale } from '../dashboard-format'
import { canvasTextLines, drawMessageOrnament, exportFontsReady } from './message-image'
import { canvasBlob } from './download'

/** Image-backed PDF pages preserve the browser's Arabic shaping and local fonts without remote services. */
export async function buildImagePdf(pages: HTMLCanvasElement[]): Promise<Blob> {
  const encoder = new TextEncoder(), chunks: Uint8Array[] = [], offsets = [0]; let length = 0
  const append = (value: string | Uint8Array) => { const bytes = typeof value === 'string' ? encoder.encode(value) : value; chunks.push(bytes); length += bytes.length }
  const object = (id: number, content: string) => { offsets[id] = length; append(`${id} 0 obj\n${content}\nendobj\n`) }
  append('%PDF-1.4\n%RIWAYA\n')
  object(1, '<< /Type /Catalog /Pages 2 0 R >>')
  object(2, `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, index) => `${3 + index * 3} 0 R`).join(' ')}] >>`)
  for (const [index, canvas] of pages.entries()) {
    const pageId = 3 + index * 3, contentId = pageId + 1, imageId = pageId + 2
    const jpeg = new Uint8Array(await (await canvasBlob(canvas, 'image/jpeg', .94)).arrayBuffer())
    object(pageId, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im0 ${imageId} 0 R >> >> /Contents ${contentId} 0 R >>`)
    const content = 'q\n595.28 0 0 841.89 0 0 cm\n/Im0 Do\nQ'
    object(contentId, `<< /Length ${encoder.encode(content).length} >>\nstream\n${content}\nendstream`)
    offsets[imageId] = length; append(`${imageId} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${canvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`); append(jpeg); append('\nendstream\nendobj\n')
  }
  const xref = length, count = 3 + pages.length * 3
  append(`xref\n0 ${count}\n0000000000 65535 f \n`)
  for (let id = 1; id < count; id++) append(`${String(offsets[id]).padStart(10, '0')} 00000 n \n`)
  append(`trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`)
  return new Blob(chunks as BlobPart[], { type: 'application/pdf' })
}
export async function createCongratulationsBook(messages: GuestMessage[], invitation: CustomerEvent, language: 'ar' | 'en') {
  if (!messages.length) throw new Error('noMessages')
  await exportFontsReady()
  const width = 1240, height = 1754, margin = 105, pages: HTMLCanvasElement[] = []
  const page = (cover = false) => {
    const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height
    const context = canvas.getContext('2d'); if (!context) throw new Error('canvasUnavailable')
    context.fillStyle = cover ? '#241230' : '#FFFCF7'; context.fillRect(0, 0, width, height)
    context.strokeStyle = cover ? '#B9985E' : '#DDD1E4'; context.lineWidth = 1.4; context.strokeRect(54, 54, width - 108, height - 108)
    context.textAlign = 'center'; context.textBaseline = 'middle'; context.direction = language === 'ar' ? 'rtl' : 'ltr'
    context.fillStyle = cover ? '#F4D9A4' : '#8F6A35'; context.font = '600 28px "El Messiri", serif'; context.fillText('R I W A Y A', width / 2, 113)
    pages.push(canvas); return { canvas, context }
  }
  const cover = page(true)
  cover.context.fillStyle = '#FCEAC7'; cover.context.font = '600 67px "El Messiri", sans-serif'; cover.context.fillText(language === 'ar' ? 'دفتر التهاني' : 'Words to keep', width / 2, 590)
  drawMessageOrnament(cover.context, width / 2, 720, '#F4D9A4')
  cover.context.fillStyle = '#FFF7EA'; cover.context.font = '500 42px "El Messiri", sans-serif'
  canvasTextLines(cover.context, invitation.event.title[language], width - margin * 2).forEach((line, index) => cover.context.fillText(line, width / 2, 850 + index * 75))
  const date = new Intl.DateTimeFormat(dashboardLocale(language), { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'Asia/Damascus' }).format(new Date(invitation.event.date + 'T12:00:00+03:00'))
  cover.context.fillStyle = '#D8C8E2'; cover.context.font = '400 28px "El Messiri", sans-serif'; cover.context.fillText(date, width / 2, 1120)
  let current = page(), y = 215
  for (const message of messages) {
    const text = language === 'en' ? message.messageEn ?? message.message : message.message
    let size = 33, lines: string[]
    do { current.context.font = `400 ${size}px "El Messiri", sans-serif`; lines = canvasTextLines(current.context, text, width - margin * 2 - 30); if (lines.length * size * 1.9 + 170 <= height - 420) break; size-- } while (size > 8)
    const blockHeight = lines.length * size * 1.9 + 170
    if (y + blockHeight > height - 165) { current = page(); y = 215 }
    current.context.fillStyle = '#241230'; current.context.font = `400 ${size}px "El Messiri", sans-serif`
    for (const [index, line] of lines.entries()) current.context.fillText(line, width / 2, y + index * size * 1.9)
    const authorY = y + lines.length * size * 1.9 + 25
    current.context.fillStyle = '#8F6A35'; current.context.font = '500 25px "El Messiri", sans-serif'; current.context.fillText(language === 'en' ? message.guestNameEn ?? message.guestName : message.guestName, width / 2, authorY, width - margin * 2)
    drawMessageOrnament(current.context, width / 2, authorY + 68, '#B9985E')
    y += blockHeight + 45
  }
  for (const [index, canvas] of pages.entries()) { const context = canvas.getContext('2d')!; context.font = '400 23px "El Messiri", sans-serif'; context.fillStyle = index === 0 ? '#D8C8E2' : '#71627A'; context.textAlign = 'center'; context.fillText(`${index + 1} / ${pages.length}`, width / 2, height - 98) }
  return buildImagePdf(pages)
}
