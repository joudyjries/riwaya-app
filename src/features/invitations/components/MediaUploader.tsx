import { useState, type ChangeEvent } from 'react'
import { ArrowDown, ArrowUp, ImagePlus, Music2, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import type { InvitationMediaKind, MediaAsset } from '@/types/invitation'
import { createLocalMediaAsset } from '@/services/media.service'

interface MediaUploaderProps {
  kind: InvitationMediaKind
  assets: MediaAsset[]
  onChange: (assets: MediaAsset[]) => void
  multiple?: boolean
}

export function MediaUploader({ kind, assets, onChange, multiple = true }: MediaUploaderProps) {
  const { t } = useTranslation()
  const [error, setError] = useState('')
  const [isProcessing, setIsProcessing] = useState(false)
  const Icon = kind === 'image' ? ImagePlus : Music2

  const handleFiles = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? [])
    if (!files.length) return
    setError('')
    setIsProcessing(true)
    try {
      const nextAssets: MediaAsset[] = []
      for (const file of files) nextAssets.push(await createLocalMediaAsset(file, kind))
      onChange(multiple ? [...assets, ...nextAssets].slice(0, kind === 'image' ? 6 : 1) : nextAssets.slice(0, 1))
    } catch (caughtError) {
      const key = caughtError instanceof Error ? caughtError.message : 'wizard.media.uploadFailed'
      setError(t(key))
    } finally {
      setIsProcessing(false)
      event.target.value = ''
    }
  }

  const moveAsset = (index: number, direction: -1 | 1) => {
    const nextIndex = index + direction
    if (nextIndex < 0 || nextIndex >= assets.length) return
    const next = [...assets]
    const [item] = next.splice(index, 1)
    next.splice(nextIndex, 0, item)
    onChange(next)
  }

  return (
    <div className="rounded-card border border-dashed border-brand-champagne bg-brand-champagne/10 p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div className="flex items-center gap-3"><span className="grid size-10 place-items-center rounded-full bg-brand-champagne/35 text-content"><Icon aria-hidden="true" size={18} /></span><div><p className="text-sm font-bold text-heading">{t(kind === 'image' ? 'wizard.media.imagesTitle' : 'wizard.media.musicTitle')}</p><p className="mt-1 text-xs text-muted">{t(kind === 'image' ? 'wizard.media.imagesHint' : 'wizard.media.musicHint')}</p></div></div><label className={`button button-outline button-sm cursor-pointer ${isProcessing ? 'pointer-events-none opacity-60' : ''}`}><Icon aria-hidden="true" size={15} />{isProcessing ? t('common.loading') : t('wizard.media.add')}<input className="sr-only" type="file" accept={kind === 'image' ? 'image/jpeg,image/png,image/webp' : 'audio/mpeg,audio/mp4,audio/wav,audio/ogg'} multiple={multiple && kind === 'image'} onChange={handleFiles} disabled={isProcessing} /></label></div>
      {error && <p className="mt-3 text-xs font-bold text-danger" role="alert">{error}</p>}
      {assets.length > 0 && <div className={kind === 'image' ? 'mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3' : 'mt-4 space-y-3'}>{assets.map((asset, index) => <div key={asset.id} className="relative overflow-hidden rounded-md border border-divider bg-surface p-2">{kind === 'image' ? <img className="aspect-square w-full rounded-sm object-cover" src={asset.url} alt={asset.name} /> : <audio className="w-full" controls src={asset.url}>{t('wizard.media.audioUnsupported')}</audio>}<div className="mt-2 flex items-center justify-between gap-1"><span className="min-w-0 truncate text-[0.68rem] text-muted">{asset.name}</span><div className="flex shrink-0 gap-1"><button className="icon-button size-7" type="button" onClick={() => moveAsset(index, -1)} disabled={index === 0} aria-label={t('wizard.media.moveUp')}><ArrowUp aria-hidden="true" size={13} /></button><button className="icon-button size-7" type="button" onClick={() => moveAsset(index, 1)} disabled={index === assets.length - 1} aria-label={t('wizard.media.moveDown')}><ArrowDown aria-hidden="true" size={13} /></button><button className="icon-button size-7 text-danger" type="button" onClick={() => onChange(assets.filter((item) => item.id !== asset.id))} aria-label={t('wizard.media.remove')}><Trash2 aria-hidden="true" size={13} /></button></div></div></div>)}</div>}
    </div>
  )
}
