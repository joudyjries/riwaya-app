import { useMemo, useRef, useState } from 'react'
import { FileAudio, FileImage, FileVideo, Trash2, Upload } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { useAdminStore } from '@/stores/admin.store'
import type { MediaLibraryAsset } from '@/types/admin'
import { AdminDemoBadge, AdminPageHeader, AdminSelectFilter, AdminToolbar } from '@/components/admin/admin-components'
import { getLocalizedValue } from '@/lib/localized'
import { Button, Card, CardContent, Toast } from '@/components/ui'

export default function AdminMediaPage() {
  const { t, i18n } = useTranslation()
  const localized = (value: { ar: string; en: string }) => getLocalizedValue(value, i18n.language)
  const media = useAdminStore((state) => state.media)
  const addMedia = useAdminStore((state) => state.addMedia)
  const removeMedia = useAdminStore((state) => state.removeMedia)
  const fileRef = useRef<HTMLInputElement>(null)
  const [search, setSearch] = useState('')
  const [kind, setKind] = useState('')
  const [toast, setToast] = useState<string | null>(null)
  const items = useMemo(() => media.filter((asset) => (!kind || asset.kind === kind) && `${asset.name} ${asset.folder}`.toLowerCase().includes(search.toLowerCase())), [kind, media, search])
  const upload = (file: File) => {
    if (file.size > 5 * 1024 * 1024) { setToast(t('admin.fileTooLarge')); return }
    const reader = new FileReader()
    reader.onload = () => { const asset: MediaLibraryAsset = { id: `media-${Date.now()}`, name: file.name, kind: file.type.startsWith('image/') ? 'image' : file.type.startsWith('video/') ? 'video' : 'audio', mimeType: file.type, url: String(reader.result), size: file.size, alt: { ar: file.name, en: file.name }, folder: 'uploads', createdAt: new Date().toISOString().slice(0, 10) }; addMedia(asset); setToast(t('admin.uploaded')) }
    reader.readAsDataURL(file)
  }
  const icon = (asset: MediaLibraryAsset) => asset.kind === 'image' ? <FileImage size={18} /> : asset.kind === 'video' ? <FileVideo size={18} /> : <FileAudio size={18} />
  return <div><AdminPageHeader titleKey="admin.media" descriptionKey="admin.mediaDescription" actions={<AdminDemoBadge />} /><AdminToolbar search={search} onSearch={setSearch}><AdminSelectFilter label={t('admin.allMedia')} value={kind} onChange={setKind} options={['image', 'video', 'audio'].map((value) => ({ value, label: t(`admin.mediaTypes.${value}`) }))} /><Button variant="gold" size="sm" onClick={() => fileRef.current?.click()} leadingIcon={<Upload size={15} />}>{t('admin.upload')}</Button><input ref={fileRef} className="hidden" type="file" accept="image/*,video/*,audio/*" onChange={(event) => { const file = event.target.files?.[0]; if (file) upload(file); event.target.value = '' }} /></AdminToolbar><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{items.map((asset) => <Card className="overflow-hidden" key={asset.id}><div className="flex aspect-[4/3] items-center justify-center bg-brand-dark/5">{asset.kind === 'image' ? <img className="size-full object-cover" src={asset.url} alt={localized(asset.alt)} loading="lazy" /> : <div className="grid size-16 place-items-center rounded-full bg-brand-champagne/30 text-brand-primary">{icon(asset)}</div>}</div><CardContent className="p-4"><div className="flex items-start justify-between gap-2"><div className="min-w-0"><p className="truncate text-sm font-bold text-brand-dark">{asset.name}</p><p className="mt-1 text-xs text-brand-primary/45">{asset.folder} · {(asset.size / 1024).toFixed(1)} KB</p></div><button className="icon-button size-8 text-red-700" type="button" onClick={() => { if (window.confirm(t('admin.confirmDelete'))) { removeMedia(asset.id); setToast(t('admin.deleted')) } }} aria-label={t('admin.delete')}><Trash2 size={15} /></button></div></CardContent></Card>)}</div>{toast && <div className="fixed bottom-5 end-5 z-40"><Toast tone="success" title={toast} onClose={() => setToast(null)} /></div>}<div className="mt-6 rounded-card border border-dashed border-brand-champagne p-4 text-sm leading-6 text-brand-primary/60">{t('admin.mediaFutureNote')}</div></div>
}
