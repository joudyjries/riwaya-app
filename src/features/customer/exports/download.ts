export function downloadBlob(blob: Blob, filename: string) {
  if (!blob.size) throw new Error('emptyDownload')
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url; anchor.download = filename; document.body.appendChild(anchor); anchor.click(); anchor.remove()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}
export function safeFilename(value: string) { return Array.from(value.normalize('NFC')).filter((char) => char.charCodeAt(0) >= 32).join('').replace(/[<>:"/\\|?*]/g, '-').replace(/\s+/g, '-').replace(/-+/g, '-').replace(/^[-.]+|[-.]+$/g, '').slice(0, 130) || 'riwaya' }
export async function copyText(value: string) {
  if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(value); return }
  const textarea = document.createElement('textarea'); textarea.value = value; textarea.style.cssText = 'position:fixed;opacity:0;inset:0'; document.body.appendChild(textarea); textarea.select()
  const success = document.execCommand('copy'); textarea.remove()
  if (!success) throw new Error('copyFailed')
}
export async function canvasBlob(canvas: HTMLCanvasElement, type = 'image/png', quality = .94): Promise<Blob> { return new Promise((resolve, reject) => canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('imageExportFailed')), type, quality)) }
