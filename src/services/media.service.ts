import { createId } from '@/lib/id'
import type { InvitationMediaKind, MediaAsset } from '@/types/invitation'

const MAX_IMAGE_SIZE = 3 * 1024 * 1024
const MAX_AUDIO_SIZE = 5 * 1024 * 1024
const allowedImageTypes = ['image/jpeg', 'image/png', 'image/webp']
const allowedAudioTypes = ['audio/mpeg', 'audio/mp4', 'audio/wav', 'audio/ogg']

export function validateMediaFile(file: File, kind: InvitationMediaKind) {
  const allowedTypes = kind === 'image' ? allowedImageTypes : allowedAudioTypes
  const maxSize = kind === 'image' ? MAX_IMAGE_SIZE : MAX_AUDIO_SIZE
  if (!allowedTypes.includes(file.type)) return { valid: false, error: 'wizard.media.invalidType' }
  if (file.size > maxSize) return { valid: false, error: kind === 'image' ? 'wizard.media.imageTooLarge' : 'wizard.media.audioTooLarge' }
  return { valid: true as const }
}

function readAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('wizard.media.uploadFailed'))
    reader.readAsDataURL(file)
  })
}

async function compressImage(file: File) {
  if (typeof document === 'undefined' || !file.type.startsWith('image/')) return file
  const url = URL.createObjectURL(file)
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    const maxWidth = 1600
    const ratio = Math.min(1, maxWidth / image.width)
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(image.width * ratio))
    canvas.height = Math.max(1, Math.round(image.height * ratio))
    const context = canvas.getContext('2d')
    if (!context) return file
    context.drawImage(image, 0, 0, canvas.width, canvas.height)
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', 0.82))
    return blob ? new File([blob], file.name.replace(/\.[^.]+$/, '.webp'), { type: 'image/webp' }) : file
  } finally {
    URL.revokeObjectURL(url)
  }
}

export async function createLocalMediaAsset(file: File, kind: InvitationMediaKind): Promise<MediaAsset> {
  const validation = validateMediaFile(file, kind)
  if (!validation.valid) throw new Error(validation.error)
  const preparedFile = kind === 'image' ? await compressImage(file) : file
  return {
    id: createId('media'),
    kind,
    name: preparedFile.name,
    mimeType: preparedFile.type,
    size: preparedFile.size,
    url: await readAsDataUrl(preparedFile),
    status: 'local',
  }
}
