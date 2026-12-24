import { useRef, useState, type ChangeEvent } from 'react'
import { FileUp, UploadCloud } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { Button, Modal, Textarea } from '@/components/ui'
import { parseTemplatesImportInput } from '@/features/admin/template-import-parser'
import { adminTemplatesApi } from '@/services/admin-templates.service'
import { ApiClientError } from '@/services/api/client'
import type { AdminTemplateBulkImportResult } from '../../../packages/shared/src/templates'

interface TemplateBulkImportModalProps {
  open: boolean
  onClose: () => void
  onImported: (result: AdminTemplateBulkImportResult) => void
}

const sampleTemplateJson = JSON.stringify(
  [
    {
      name_ar: 'قمر الشام / زفاف',
      name_en: 'Damascus Moon / Wedding',
      slug: 'damascus-moon-wedding',
      category_id: 'wedding',
      description_ar: 'تصميم زفاف فاخر بلمسات ذهبية.',
      description_en: 'Luxury wedding template with gold accents.',
      preview_image: '/templates/noor-01.svg',
      demo_url: '/invite/noor-wedding',
      price: 5341.65,
      currency: 'SYP',
      status: 'ready',
      is_published: true,
      is_featured: false,
      sort_order: 60,
    },
  ],
  null,
  2,
)

export function TemplateBulkImportModal({ open, onClose, onImported }: TemplateBulkImportModalProps) {
  const { t } = useTranslation()
  const { t: tAuth } = useTranslation('accountAuth')
  const [rawText, setRawText] = useState('')
  const [filename, setFilename] = useState('')
  const [skipExisting, setSkipExisting] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [report, setReport] = useState<AdminTemplateBulkImportResult | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const parsedPreview = (() => {
    if (!rawText.trim()) return null
    try {
      return parseTemplatesImportInput(rawText, filename)
    } catch {
      return null
    }
  })()

  const handleFilePick = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setFilename(file.name)
    setError(null)
    setReport(null)
    try {
      const content = await file.text()
      setRawText(content)
    } catch {
      setError(t('admin.templatesManager.importParseError'))
    }
  }

  const handleImport = async () => {
    setError(null)
    setReport(null)
    let parsed
    try {
      parsed = parseTemplatesImportInput(rawText, filename)
    } catch {
      setError(t('admin.templatesManager.importParseError'))
      return
    }

    setBusy(true)
    try {
      const result = await adminTemplatesApi.bulkImport(parsed.items, skipExisting)
      setReport(result)
      onImported(result)
    } catch (failure) {
      if (failure instanceof ApiClientError) {
        setError(tAuth(`errors.${failure.code}`, { defaultValue: failure.message }))
      } else {
        setError(tAuth('network'))
      }
    } finally {
      setBusy(false)
    }
  }

  const handleClose = () => {
    if (busy) return
    setRawText('')
    setFilename('')
    setError(null)
    setReport(null)
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={t('admin.templatesManager.importTitle')}
      className="max-h-[92vh] max-w-2xl overflow-y-auto border-[#f4d9a4]/50 bg-[#d8c6e3]"
    >
      <div className="space-y-4">
        <p className="text-sm leading-6 text-[#594362]">{t('admin.templatesManager.importDescription')}</p>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,.csv,application/json,text/csv"
            className="hidden"
            onChange={(event) => { void handleFilePick(event) }}
          />
          <Button
            type="button"
            variant="primary"
            size="sm"
            leadingIcon={<FileUp size={15} />}
            onClick={() => fileInputRef.current?.click()}
          >
            {t('admin.templatesManager.importChooseFile')}
          </Button>
          {filename && <span className="text-xs font-bold text-[#241230]" dir="ltr">{filename}</span>}
        </div>

        <Textarea
          label={t('admin.templatesManager.importPasteLabel')}
          value={rawText}
          dir="ltr"
          className="min-h-44 font-mono text-xs"
          placeholder={sampleTemplateJson}
          onChange={(event) => {
            setRawText(event.target.value)
            setError(null)
            setReport(null)
          }}
        />

        {parsedPreview && (
          <p className="rounded-xl border border-[#73985f]/40 bg-[#e6efdf] px-3.5 py-2 text-xs font-bold text-[#2e4a24]">
            {t('admin.templatesManager.importReadyCount', { count: parsedPreview.items.length, format: parsedPreview.format.toUpperCase() })}
          </p>
        )}

        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#241230]">
          <input
            type="checkbox"
            className="size-4 accent-[#241230]"
            checked={skipExisting}
            onChange={(event) => setSkipExisting(event.target.checked)}
          />
          <span>{t('admin.templatesManager.importSkipExisting')}</span>
        </label>

        {error && (
          <p className="rounded-xl border border-[#b95670]/45 bg-[#f7dfe5] px-4 py-3 text-xs font-semibold text-[#7d233d]" role="alert">
            {error}
          </p>
        )}

        {report && (
          <div className="space-y-3 rounded-card border border-[#241230]/15 bg-[#e6d8ed] p-4">
            <h3 className="text-sm font-bold text-[#241230]">{t('admin.templatesManager.importReportTitle')}</h3>
            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div className="rounded-lg border border-[#73985f]/35 bg-[#e6efdf] p-2.5 text-[#2e4a24]">
                <strong className="block text-lg">{report.imported}</strong>
                <span>{t('admin.templatesManager.importAdded')}</span>
              </div>
              <div className="rounded-lg border border-[#b9985e]/40 bg-[#fceac7] p-2.5 text-[#241230]">
                <strong className="block text-lg">{report.skipped}</strong>
                <span>{t('admin.templatesManager.importSkipped')}</span>
              </div>
              <div className="rounded-lg border border-[#b95670]/35 bg-[#f7dfe5] p-2.5 text-[#7d233d]">
                <strong className="block text-lg">{report.failed}</strong>
                <span>{t('admin.templatesManager.importFailed')}</span>
              </div>
            </div>
            {report.errors.length > 0 && (
              <ul className="max-h-36 space-y-1 overflow-y-auto text-xs text-[#7d233d]">
                {report.errors.map((item) => (
                  <li key={`${item.index}-${item.slug}`}>
                    #{item.index + 1} {item.slug ? `(${item.slug}) ` : ''}— {item.message}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        <div className="flex flex-wrap justify-end gap-2 border-t border-[#241230]/12 pt-4">
          <Button type="button" variant="ghost" onClick={handleClose} disabled={busy}>
            {t('common.close')}
          </Button>
          <Button
            type="button"
            variant="gold"
            loading={busy}
            disabled={!rawText.trim()}
            leadingIcon={<UploadCloud size={15} />}
            onClick={() => { void handleImport() }}
          >
            {busy ? t('admin.templatesManager.importing') : t('admin.templatesManager.importRun')}
          </Button>
        </div>
      </div>
    </Modal>
  )
}
