import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { ArrowUpLeft, Check, ChevronDown, ChevronUp, Eye, FilePlus2, LockKeyhole, Save, Trash2 } from 'lucide-react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useFieldArray, useForm, useWatch, type FieldPath } from 'react-hook-form'
import { Link, useBlocker, useNavigate, useSearchParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'

import { SeoMeta } from '@/components/shared'
import { Badge, Button, Card, CardContent, EmptyState, Input, Select, Textarea } from '@/components/ui'
import { templateCatalog, templateCategories } from '@/features/templates/data'
import { InvitationPreview, type PreviewDevice } from '@/features/invitations/components/InvitationPreview'
import { MediaUploader } from '@/features/invitations/components/MediaUploader'
import { WizardProgress } from '@/features/invitations/components/WizardProgress'
import { createDefaultSections, createDefaultTheme, invitationFeatureCatalog, invitationPackages, occasionWizardConfigs, supportedFontOptions, type WizardFieldKey } from '@/features/invitations/data'
import { getTemplateConfiguration } from '@/features/invitations/template-adapter'
import { calculatePricing, createMockOrder } from '@/services/invitations.service'
import { useInvitationDraftStore } from '@/stores/invitation-draft.store'
import { createId } from '@/lib/id'
import { getLocalizedText } from '@/lib/localization'
import { eventDetailsSchema, invitationFeaturesSchema, invitationSchema, invitationThemeSchema, invitationWizardSchema, type EventDetailsDraft, type InvitationDraft, type InvitationFeature, type InvitationWizardValues } from '@/types/invitation'
import { templateCategoryIdSchema, type InvitationTemplate, type TemplateCategory } from '@/types/template'

const publishedTemplates = templateCatalog.filter((template) => template.isPublished)

const stepSchemas = {
  1: z.object({ templateId: z.string().min(1), occasionId: templateCategoryIdSchema }),
  2: z.object({ eventDetails: eventDetailsSchema }),
  3: z.object({ theme: invitationThemeSchema }),
  4: z.object({ features: invitationFeaturesSchema }),
  5: z.object({ templateId: z.string().min(1) }),
  6: z.object({ packageId: z.string().min(1), contact: invitationSchema.shape.contact }),
} as const

function createInitialValues(template: InvitationTemplate, language: 'ar' | 'en'): InvitationWizardValues {
  return {
    templateId: template.id,
    occasionId: template.categoryIds[0],
    eventDetails: { hostNames: '', title: '', date: '', time: '', venue: '', address: '', mapUrl: '', invitationText: '', guestNotes: '', timeline: [{ id: createId('timeline'), time: '', title: '', description: '' }] },
    theme: createDefaultTheme(template.colors[0]?.id ?? '', language),
    sections: createDefaultSections(),
    features: { enabled: template.features.includes('rsvp') ? ['rsvp'] : [] },
    media: [],
    packageId: invitationPackages[0].id,
    contact: { fullName: '', email: '', phone: '' },
    orderNotes: '',
  }
}

function draftToValues(draft: InvitationDraft): InvitationWizardValues {
  return { templateId: draft.templateId, occasionId: draft.occasionId, eventDetails: draft.eventDetails, theme: draft.theme, sections: draft.sections, features: draft.features, media: draft.media, packageId: draft.packageId, contact: draft.contact, orderNotes: draft.orderNotes }
}

function formatPrice(amount: number, language: string, currency: string) {
  return `${new Intl.NumberFormat(language === 'ar' ? 'ar-SA' : 'en-SA').format(amount)} ${currency}`
}

interface DraftListProps { drafts: InvitationDraft[]; currentDraftId: string; onDelete: (draft: InvitationDraft) => void }

function DraftList({ drafts, currentDraftId, onDelete }: DraftListProps) {
  const { t, i18n } = useTranslation()
  if (!drafts.length) return null
  return <details className="relative z-10"><summary className="button button-outline button-sm cursor-pointer list-none"><Save aria-hidden="true" size={15} />{t('wizard.drafts.title')}<span className="grid size-5 place-items-center rounded-full bg-brand-champagne/45 text-[0.65rem]">{drafts.length}</span></summary><div className="absolute end-0 top-12 w-[min(90vw,23rem)] rounded-card border border-divider bg-surface p-3 shadow-lift">{drafts.map((draft) => { const template = templateCatalog.find((item) => item.id === draft.templateId); return <div key={draft.id} className="flex items-center gap-3 border-b border-divider p-3 last:border-0"><Link className="min-w-0 flex-1" to={`/create-invitation?draft=${draft.id}`}><span className="block truncate text-sm font-bold text-heading">{draft.eventDetails.title || (template ? getLocalizedText(template.name, i18n.language) : t('wizard.drafts.untitled'))}{draft.id === currentDraftId && <span className="ms-2 text-[0.65rem] text-brand-gold">{t('wizard.drafts.current')}</span>}</span><span className="mt-1 block text-xs text-muted">{new Date(draft.updatedAt).toLocaleDateString(i18n.language === 'ar' ? 'ar-SA' : 'en-US')} · {t(`wizard.steps.step${draft.currentStep}`)}</span></Link><button className="icon-button size-8 text-danger" type="button" onClick={() => onDelete(draft)} aria-label={t('wizard.drafts.delete')}><Trash2 aria-hidden="true" size={15} /></button></div> })}</div></details>
}

export default function CreateInvitationPage() {
  const [searchParams] = useSearchParams()
  const draftId = searchParams.get('draft')
  const templateReference = searchParams.get('template')
  return <InvitationWizard key={draftId ?? templateReference ?? 'new'} draftId={draftId} templateReference={templateReference} />
}

interface InvitationWizardProps { draftId: string | null; templateReference: string | null }

function InvitationWizard({ draftId, templateReference }: InvitationWizardProps) {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const drafts = useInvitationDraftStore((state) => state.drafts)
  const saveDraft = useInvitationDraftStore((state) => state.saveDraft)
  const deleteDraft = useInvitationDraftStore((state) => state.deleteDraft)
  const draft = drafts.find((item) => item.id === draftId)
  const initialTemplate = templateCatalog.find((template) => template.id === draft?.templateId || template.id === templateReference || template.slug === templateReference) ?? publishedTemplates[0]
  const initialValues = draft ? draftToValues(draft) : createInitialValues(initialTemplate, i18n.language === 'en' ? 'en' : 'ar')
  const [draftIdentity] = useState(() => draft?.id ?? createId('draft'))
  const [createdAt] = useState(() => draft?.createdAt ?? new Date().toISOString())
  const [currentStep, setCurrentStep] = useState(draft?.currentStep ?? 1)
  const [previewDevice, setPreviewDevice] = useState<PreviewDevice>('mobile')
  const [mobilePane, setMobilePane] = useState<'editor' | 'preview'>('editor')
  const [submittedOrderId, setSubmittedOrderId] = useState('')
  const [savedVersion, setSavedVersion] = useState(JSON.stringify(initialValues))
  const { control, register, setValue, getValues, setError, clearErrors, handleSubmit, formState: { errors } } = useForm<InvitationWizardValues>({
    resolver: zodResolver(invitationWizardSchema),
    defaultValues: initialValues,
    mode: 'onTouched',
  })
  const values = useWatch({ control }) as InvitationWizardValues
  const { fields: timelineFields, append, remove } = useFieldArray({ control, name: 'eventDetails.timeline' })
  const currentTemplate = templateCatalog.find((template) => template.id === values.templateId) ?? initialTemplate
  const configuration = useMemo(() => getTemplateConfiguration(currentTemplate), [currentTemplate])
  const occasionConfig = occasionWizardConfigs[values.occasionId]
  const selectedPackage = invitationPackages.find((item) => item.id === values.packageId) ?? invitationPackages[0]
  const pricing = useMemo(() => calculatePricing({ template: currentTemplate, package: selectedPackage, enabledFeatures: values.features.enabled }), [currentTemplate, selectedPackage, values.features.enabled])
  const serializedValues = JSON.stringify(values)

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      const currentValues = getValues()
      saveDraft({ ...currentValues, id: draftIdentity, currentStep, status: 'draft', pricing, createdAt, updatedAt: new Date().toISOString() })
      setSavedVersion(serializedValues)
    }, 650)
    return () => window.clearTimeout(timeout)
  }, [createdAt, currentStep, draftIdentity, getValues, pricing, saveDraft, serializedValues])

  useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (JSON.stringify(getValues()) === savedVersion) return
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [getValues, savedVersion])

  const { state: blockerState, proceed: proceedBlock, reset: resetBlock } = useBlocker(serializedValues !== savedVersion)

  useEffect(() => {
    if (blockerState !== 'blocked') return
    if (window.confirm(t('wizard.unsavedConfirm'))) proceedBlock()
    else resetBlock()
  }, [blockerState, proceedBlock, resetBlock, t])

  const eventFieldError = (field: keyof EventDetailsDraft) => errors.eventDetails?.[field]?.message as string | undefined
  const contactFieldError = (field: 'fullName' | 'email' | 'phone') => errors.contact?.[field]?.message as string | undefined
  const selectTemplate = (templateId: string) => {
    const nextTemplate = templateCatalog.find((template) => template.id === templateId)
    if (!nextTemplate) return
    const nextConfiguration = getTemplateConfiguration(nextTemplate)
    const nextEnabledFeatures = values.features.enabled.filter((feature) => nextConfiguration.supportedFeatures.includes(feature) && selectedPackage.includedFeatures.includes(feature))
    setValue('templateId', templateId, { shouldDirty: true })
    if (!nextTemplate.categoryIds.includes(values.occasionId)) setValue('occasionId', nextTemplate.categoryIds[0], { shouldDirty: true })
    if (!nextTemplate.colors.some((color) => color.id === values.theme.colorId)) setValue('theme.colorId', nextTemplate.colors[0]?.id ?? '', { shouldDirty: true })
    setValue('sections', nextConfiguration.sections, { shouldDirty: true })
    setValue('features.enabled', nextEnabledFeatures, { shouldDirty: true })
  }
  const selectOccasion = (occasion: TemplateCategory) => {
    setValue('occasionId', occasion, { shouldDirty: true })
    if (!currentTemplate.categoryIds.includes(occasion)) {
      const compatibleTemplate = publishedTemplates.find((template) => template.categoryIds.includes(occasion))
      if (compatibleTemplate) selectTemplate(compatibleTemplate.id)
    }
  }
  const validateStep = (step: number) => {
    clearErrors()
    const result = stepSchemas[step as keyof typeof stepSchemas].safeParse(getValues())
    if (result.success) return true
    result.error.issues.forEach((issue) => setError(issue.path.join('.') as FieldPath<InvitationWizardValues>, { type: 'manual', message: t('wizard.validation.required') }))
    return false
  }
  const nextStep = () => {
    if (!validateStep(currentStep)) return
    setCurrentStep((step) => Math.min(6, step + 1))
    setMobilePane('editor')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  const previousStep = () => {
    setCurrentStep((step) => Math.max(1, step - 1))
    setMobilePane('editor')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  const submitOrder = async () => {
    if (!validateStep(6)) return
    const now = new Date().toISOString()
    const result = invitationSchema.safeParse({ ...getValues(), id: draftIdentity, currentStep: 6, status: 'pending_review', pricing, createdAt, updatedAt: now })
    if (!result.success) {
      result.error.issues.forEach((issue) => setError(issue.path.join('.') as FieldPath<InvitationWizardValues>, { type: 'manual', message: t('wizard.validation.complete') }))
      return
    }
    const order = await createMockOrder(result.data, pricing)
    saveDraft(result.data)
    setSubmittedOrderId(order.id)
  }
  const updateSections = (sections: InvitationWizardValues['sections']) => setValue('sections', sections.map((section, index) => ({ ...section, order: index })), { shouldDirty: true })
  const moveSection = (index: number, direction: -1 | 1) => {
    const nextIndex = index + direction
    if (nextIndex < 0 || nextIndex >= values.sections.length) return
    const next = [...values.sections]
    const [section] = next.splice(index, 1)
    next.splice(nextIndex, 0, section)
    updateSections(next)
  }
  const updateMedia = (kind: 'image' | 'audio', assets: InvitationWizardValues['media']) => setValue('media', [...values.media.filter((asset) => asset.kind !== kind), ...assets], { shouldDirty: true })
  const toggleFeature = (feature: InvitationFeature) => setValue('features.enabled', values.features.enabled.includes(feature) ? values.features.enabled.filter((item) => item !== feature) : [...values.features.enabled, feature], { shouldDirty: true })
  const choosePackage = (packageId: string) => {
    const nextPackage = invitationPackages.find((item) => item.id === packageId) ?? invitationPackages[0]
    setValue('packageId', packageId, { shouldDirty: true })
    setValue('features.enabled', values.features.enabled.filter((feature) => nextPackage.includedFeatures.includes(feature) && configuration.supportedFeatures.includes(feature)), { shouldDirty: true })
  }
  const handleDeleteDraft = (item: InvitationDraft) => {
    if (!window.confirm(t('wizard.drafts.confirmDelete'))) return
    deleteDraft(item.id)
    if (item.id === draftIdentity) navigate('/create-invitation')
  }
  const renderEventField = (field: WizardFieldKey): ReactNode => {
    if (field === 'hostNames') return <Input label={t(occasionConfig.hostLabelKey)} error={eventFieldError(field)} {...register('eventDetails.hostNames')} />
    if (field === 'title') return <Input label={t('wizard.fields.title')} error={eventFieldError(field)} {...register('eventDetails.title')} />
    if (field === 'date') return <Input label={t('wizard.fields.date')} type="date" error={eventFieldError(field)} {...register('eventDetails.date')} />
    if (field === 'time') return <Input label={t('wizard.fields.time')} type="time" error={eventFieldError(field)} {...register('eventDetails.time')} />
    if (field === 'venue') return <Input label={t('wizard.fields.venue')} error={eventFieldError(field)} {...register('eventDetails.venue')} />
    if (field === 'address') return <Input label={t('wizard.fields.address')} error={eventFieldError(field)} {...register('eventDetails.address')} />
    if (field === 'mapUrl') return <Input label={t('wizard.fields.mapUrl')} type="url" dir="ltr" error={eventFieldError(field)} {...register('eventDetails.mapUrl')} />
    if (field === 'invitationText') return <Textarea className="min-h-36" label={t('wizard.fields.invitationText')} error={eventFieldError(field)} {...register('eventDetails.invitationText')} />
    if (field === 'guestNotes') return <Textarea label={t('wizard.fields.guestNotes')} error={eventFieldError(field)} {...register('eventDetails.guestNotes')} />
    return null
  }

  if (submittedOrderId) return <><SeoMeta title={t('wizard.orderSuccessTitle')} description={t('wizard.orderSuccessDescription')} /><section className="page-shell"><div className="container-shell"><Card className="mx-auto max-w-2xl overflow-hidden"><CardContent className="px-6 py-12 text-center sm:px-12 sm:py-16"><span className="mx-auto grid size-16 place-items-center rounded-full bg-emerald-50 text-emerald-700"><Check aria-hidden="true" size={28} /></span><p className="eyebrow mt-7">{t('wizard.trialBadge')}</p><h1 className="mt-3 font-display text-5xl text-heading">{t('wizard.orderSuccessTitle')}</h1><p className="mx-auto mt-5 max-w-lg text-sm leading-7 text-muted">{t('wizard.orderSuccessDescription')}</p><div className="mt-7 rounded-card border border-brand-champagne bg-brand-champagne/15 p-4 text-sm text-content"><span className="text-muted">{t('wizard.orderNumber')}</span><strong className="ms-2" dir="ltr">{submittedOrderId}</strong></div><div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row"><Link className="button button-gold" to="/templates">{t('wizard.backToTemplates')}<ArrowUpLeft aria-hidden="true" size={16} /></Link><Link className="button button-outline" to="/create-invitation">{t('wizard.startAnother')}<FilePlus2 aria-hidden="true" size={16} /></Link></div></CardContent></Card></div></section></>

  const selectedImageAssets = values.media.filter((asset) => asset.kind === 'image')
  const selectedAudioAssets = values.media.filter((asset) => asset.kind === 'audio')
  return <><SeoMeta title={t('navigation.createInvitation')} description={t('wizard.description')} /><section className="page-shell bg-canvas pb-32"><div className="container-shell"><div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end"><div className="max-w-2xl"><p className="eyebrow">{t('wizard.eyebrow')}</p><h1 className="section-title">{t('wizard.title')}</h1><p className="section-copy mt-5">{t('wizard.description')}</p></div><div className="flex items-center gap-2"><DraftList drafts={drafts} currentDraftId={draftIdentity} onDelete={handleDeleteDraft} /><Link className="button button-ghost button-sm" to="/templates"><ArrowUpLeft aria-hidden="true" size={15} />{t('wizard.backToTemplates')}</Link></div></div><div className="mt-10 rounded-card border border-divider bg-surface p-4 shadow-sm sm:p-6"><WizardProgress currentStep={currentStep} onSelect={(step) => { setCurrentStep(step); setMobilePane('editor') }} /></div><div className="mt-4 flex items-center justify-between gap-3 text-xs text-muted"><span className="inline-flex items-center gap-2"><Save aria-hidden="true" size={14} />{t('wizard.autosaved')}</span><span>{t('wizard.draftId')}: <span dir="ltr">{draftIdentity.slice(-8)}</span></span></div><div className="mt-6 grid grid-cols-2 rounded-card border border-divider bg-surface p-1 lg:hidden"><button className={`button button-sm ${mobilePane === 'editor' ? 'button-primary' : 'button-ghost'}`} type="button" onClick={() => setMobilePane('editor')}>{t('wizard.editPane')}</button><button className={`button button-sm ${mobilePane === 'preview' ? 'button-primary' : 'button-ghost'}`} type="button" onClick={() => setMobilePane('preview')}><Eye aria-hidden="true" size={15} />{t('wizard.previewPane')}</button></div><div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(20rem,0.8fr)] lg:items-start"><div className={mobilePane === 'preview' ? 'hidden lg:block' : 'block'}><Card><CardContent className="p-5 sm:p-8">{currentStep === 1 && <StepOne values={values} templates={publishedTemplates.filter((template) => template.categoryIds.includes(values.occasionId))} onOccasionChange={selectOccasion} onTemplateChange={selectTemplate} />}{currentStep === 2 && <section><StepHeading eyebrow={t('wizard.steps.step2')} title={t('wizard.detailsTitle')} description={t('wizard.detailsDescription')} /><div className="mt-8 grid gap-4 sm:grid-cols-2">{occasionConfig.fields.filter((field) => field !== 'invitationText' && field !== 'guestNotes').map((field) => <div key={field}>{renderEventField(field)}</div>)}</div><div className="mt-4 grid gap-4 sm:grid-cols-2">{occasionConfig.fields.includes('invitationText') && <div className="sm:col-span-2">{renderEventField('invitationText')}</div>}{occasionConfig.fields.includes('guestNotes') && <div className="sm:col-span-2">{renderEventField('guestNotes')}</div>}</div>{occasionConfig.fields.includes('timeline') && <div className="mt-8 rounded-card border border-divider bg-ivory/55 p-4 sm:p-5"><div className="flex items-center justify-between gap-3"><div><h3 className="font-display text-2xl text-heading">{t('wizard.fields.timeline')}</h3><p className="mt-1 text-xs text-muted">{t('wizard.fields.timelineHint')}</p></div><button className="button button-outline button-sm" type="button" onClick={() => append({ id: createId('timeline'), time: '', title: '', description: '' })}>+ {t('wizard.addTimeline')}</button></div><div className="mt-4 space-y-4">{timelineFields.map((field, index) => <div key={field.id} className="rounded-md border border-divider bg-surface p-3"><div className="grid gap-3 sm:grid-cols-[7rem_1fr_auto]"><Input label={t('wizard.fields.time')} type="time" {...register(`eventDetails.timeline.${index}.time`)} /><Input label={t('wizard.fields.timelineTitle')} {...register(`eventDetails.timeline.${index}.title`)} /><button className="icon-button mt-6 text-danger" type="button" onClick={() => remove(index)} aria-label={t('wizard.removeTimeline')}><Trash2 aria-hidden="true" size={16} /></button></div><Textarea className="mt-3" label={t('wizard.fields.timelineDescription')} {...register(`eventDetails.timeline.${index}.description`)} /></div>)}</div></div>}</section>}{currentStep === 3 && <section><StepHeading eyebrow={t('wizard.steps.step3')} title={t('wizard.customizeTitle')} description={t('wizard.customizeDescription')} /><div className="mt-8 space-y-8"><div><h3 className="font-display text-2xl text-heading">{t('wizard.colorTitle')}</h3><div className="mt-4 flex flex-wrap gap-3">{configuration.availableColors.map((color) => <button key={color.id} className={`flex items-center gap-2 rounded-pill border px-3 py-2 text-sm font-bold transition ${values.theme.colorId === color.id ? 'border-brand-primary bg-brand-primary text-ivory' : 'border-divider bg-surface text-content hover:border-brand-gold'}`} type="button" onClick={() => setValue('theme.colorId', color.id, { shouldDirty: true })} aria-pressed={values.theme.colorId === color.id}><span className="size-5 rounded-full border border-divider" style={{ backgroundColor: color.hex }} />{t(color.labelKey)}</button>)}</div></div><div><h3 className="font-display text-2xl text-heading">{t('wizard.fontTitle')}</h3><div className="mt-4 grid gap-3 sm:grid-cols-2">{supportedFontOptions.map((font) => <button key={font.id} className={`rounded-card border p-4 text-start transition ${values.theme.fontId === font.id ? 'border-brand-primary bg-brand-primary text-ivory' : 'border-divider bg-surface hover:border-brand-gold'}`} type="button" onClick={() => setValue('theme.fontId', font.id, { shouldDirty: true })} aria-pressed={values.theme.fontId === font.id}><span className="block font-display text-2xl">{t(font.labelKey)}</span><span className="mt-1 block text-xs opacity-60">{font.family}</span></button>)}</div></div><div className="grid gap-4 sm:grid-cols-2"><Select label={t('wizard.languageTitle')} options={[{ value: 'ar', label: t('common.arabic') }, { value: 'en', label: t('common.english') }]} {...register('theme.language')} /><Select label={t('wizard.openingEffectTitle')} options={[{ value: 'page', label: t('wizard.openingEffects.page') }, { value: 'fade', label: t('wizard.openingEffects.fade') }, { value: 'none', label: t('wizard.openingEffects.none') }]} {...register('theme.openingEffect')} /></div><div><h3 className="font-display text-2xl text-heading">{t('wizard.copyTitle')}</h3><div className="mt-4 grid gap-4"><Input label={t('wizard.copyOpening')} {...register('theme.customTexts.openingLabel')} /><Input label={t('wizard.copyRsvp')} {...register('theme.customTexts.rsvpLabel')} /><Textarea label={t('wizard.copyFooter')} {...register('theme.customTexts.footerNote')} /></div></div><div><h3 className="font-display text-2xl text-heading">{t('wizard.mediaTitle')}</h3><div className="mt-4 space-y-4"><MediaUploader kind="image" assets={selectedImageAssets} onChange={(assets) => updateMedia('image', assets)} /><MediaUploader kind="audio" assets={selectedAudioAssets} onChange={(assets) => updateMedia('audio', assets)} multiple={false} /></div></div><div><h3 className="font-display text-2xl text-heading">{t('wizard.sectionsTitle')}</h3><p className="mt-1 text-sm text-muted">{t('wizard.sectionsDescription')}</p><div className="mt-4 divide-y divide-divider rounded-card border border-divider">{values.sections.map((section, index) => <div key={section.id} className="flex items-center gap-3 p-3"><button className={`size-5 rounded border ${section.visible ? 'border-brand-primary bg-brand-primary' : 'border-divider bg-surface'}`} type="button" onClick={() => updateSections(values.sections.map((item) => item.id === section.id ? { ...item, visible: !item.visible } : item))} aria-label={t('wizard.toggleSection')} aria-pressed={section.visible}>{section.visible && <Check className="mx-auto text-ivory" size={13} />}</button><span className={`flex-1 text-sm font-bold ${section.visible ? 'text-heading' : 'text-muted line-through'}`}>{t(section.labelKey)}</span><button className="icon-button size-8" type="button" onClick={() => moveSection(index, -1)} disabled={index === 0} aria-label={t('wizard.moveSectionUp')}><ChevronUp aria-hidden="true" size={15} /></button><button className="icon-button size-8" type="button" onClick={() => moveSection(index, 1)} disabled={index === values.sections.length - 1} aria-label={t('wizard.moveSectionDown')}><ChevronDown aria-hidden="true" size={15} /></button></div>)}</div></div></div></section>}{currentStep === 4 && <section><StepHeading eyebrow={t('wizard.steps.step4')} title={t('wizard.featuresTitle')} description={t('wizard.featuresDescription')} /><div className="mt-8 grid gap-3 sm:grid-cols-2">{invitationFeatureCatalog.map((feature) => { const templateAllowed = configuration.supportedFeatures.includes(feature.id); const packageAllowed = selectedPackage.includedFeatures.includes(feature.id); const available = templateAllowed && packageAllowed; const active = values.features.enabled.includes(feature.id); return <button key={feature.id} className={`rounded-card border p-4 text-start transition ${active ? 'border-brand-primary bg-brand-primary text-ivory' : available ? 'border-divider bg-surface hover:border-brand-gold' : 'cursor-not-allowed border-divider bg-canvas text-muted'}`} type="button" onClick={() => available && toggleFeature(feature.id)} disabled={!available} aria-pressed={active}><div className="flex items-start gap-3"><span className={`mt-0.5 grid size-7 place-items-center rounded-full ${active ? 'bg-brand-gold text-heading' : available ? 'bg-brand-champagne/30 text-content' : 'bg-line text-muted'}`}>{active ? <Check aria-hidden="true" size={14} /> : <span className="size-2 rounded-full bg-current" />}</span><span><span className="block text-sm font-bold">{t(feature.labelKey)}</span><span className="mt-1 block text-xs leading-5 opacity-65">{t(feature.descriptionKey)}</span>{!available && <span className="mt-2 block text-[0.68rem] font-bold">{!templateAllowed ? t('wizard.notSupportedByTemplate') : t('wizard.notIncludedInPackage')}</span>}</span><span className="ms-auto shrink-0 text-xs font-bold opacity-60">{feature.price ? `+${formatPrice(feature.price, i18n.language, 'SAR')}` : t('wizard.included')}</span></div></button> })}</div></section>}{currentStep === 5 && <section><StepHeading eyebrow={t('wizard.steps.step5')} title={t('wizard.reviewTitle')} description={t('wizard.reviewDescription')} /><div className="mt-8 grid gap-5 sm:grid-cols-2"><Card className="bg-ivory/55"><CardContent><h3 className="font-display text-2xl text-heading">{t('wizard.review.eventTitle')}</h3><dl className="mt-4 space-y-3 text-sm"><ReviewRow label={t(occasionConfig.hostLabelKey)} value={values.eventDetails.hostNames} /><ReviewRow label={t('wizard.fields.title')} value={values.eventDetails.title} /><ReviewRow label={t('wizard.fields.date')} value={`${values.eventDetails.date} · ${values.eventDetails.time}`} /><ReviewRow label={t('wizard.fields.venue')} value={values.eventDetails.venue} /></dl></CardContent></Card><Card className="bg-ivory/55"><CardContent><h3 className="font-display text-2xl text-heading">{t('wizard.review.settingsTitle')}</h3><dl className="mt-4 space-y-3 text-sm"><ReviewRow label={t('wizard.review.template')} value={getLocalizedText(currentTemplate.name, i18n.language)} /><ReviewRow label={t('wizard.review.package')} value={getLocalizedText(selectedPackage.name, i18n.language)} /><ReviewRow label={t('wizard.review.features')} value={values.features.enabled.length ? values.features.enabled.map((feature) => t(`wizard.features.${feature === 'photo_gallery' ? 'photoGallery' : feature === 'music_player' ? 'musicPlayer' : feature === 'event_timeline' ? 'eventTimeline' : feature === 'location_map' ? 'locationMap' : feature === 'add_to_calendar' ? 'addToCalendar' : feature === 'personalized_links' ? 'personalizedLinks' : feature === 'qr_checkin' ? 'qrCheckin' : feature === 'password_protection' ? 'passwordProtection' : feature === 'memory_mode' ? 'memoryMode' : feature}`)).join('، ') : t('wizard.review.none')} /></dl></CardContent></Card></div></section>}{currentStep === 6 && <section><StepHeading eyebrow={t('wizard.steps.step6')} title={t('wizard.confirmTitle')} description={t('wizard.confirmDescription')} /><div className="mt-8 space-y-8"><div className="grid gap-4 lg:grid-cols-3">{invitationPackages.map((packageOption) => <button key={packageOption.id} className={`relative rounded-card border p-5 text-start transition ${selectedPackage.id === packageOption.id ? 'border-brand-primary bg-brand-primary text-ivory shadow-lift' : 'border-divider bg-surface hover:border-brand-gold'}`} type="button" onClick={() => choosePackage(packageOption.id)} aria-pressed={selectedPackage.id === packageOption.id}>{packageOption.highlighted && <Badge className="absolute end-4 top-4" tone="gold">{t('wizard.popularPackage')}</Badge>}<h3 className="font-display text-3xl">{getLocalizedText(packageOption.name, i18n.language)}</h3><p className="mt-3 min-h-12 text-sm leading-6 opacity-65">{getLocalizedText(packageOption.description, i18n.language)}</p><p className="mt-6 font-display text-4xl">{packageOption.price ? formatPrice(packageOption.price, i18n.language, packageOption.currency) : t('wizard.packageIncluded')}</p></button>)}</div><div className="grid gap-4 sm:grid-cols-2"><Input label={t('wizard.contact.fullName')} error={contactFieldError('fullName')} {...register('contact.fullName')} /><Input label={t('wizard.contact.email')} type="email" dir="ltr" error={contactFieldError('email')} {...register('contact.email')} /><Input label={t('wizard.contact.phone')} type="tel" dir="ltr" error={contactFieldError('phone')} {...register('contact.phone')} /><Textarea label={t('wizard.contact.notes')} className="sm:col-span-2" {...register('orderNotes')} /></div><div className="rounded-card border border-brand-champagne bg-brand-champagne/15 p-5"><h3 className="font-display text-2xl text-heading">{t('wizard.summaryTitle')}</h3><div className="mt-4 divide-y divide-brand-champagne/60">{pricing.items.map((item) => <div key={item.id} className="flex items-center justify-between gap-4 py-2 text-sm"><span>{item.id.startsWith('package-') ? getLocalizedText(selectedPackage.name, i18n.language) : item.id === 'template' ? getLocalizedText(currentTemplate.name, i18n.language) : t(invitationFeatureCatalog.find((feature) => feature.id === item.id)?.labelKey ?? item.label.ar)}</span><strong dir="ltr">{formatPrice(item.amount, i18n.language, pricing.currency)}</strong></div>)}<div className="flex items-center justify-between gap-4 pt-4 text-lg font-bold text-heading"><span>{t('wizard.total')}</span><strong dir="ltr">{formatPrice(pricing.total, i18n.language, pricing.currency)}</strong></div></div><p className="mt-4 flex items-start gap-2 text-xs leading-5 text-muted"><LockKeyhole className="mt-0.5 shrink-0 text-brand-gold" size={14} />{t('wizard.noPaymentNote')}</p></div></div></section>}{<div className="mt-10 flex flex-col-reverse gap-3 border-t border-divider pt-5 sm:flex-row sm:items-center sm:justify-between"><Button variant="ghost" type="button" onClick={currentStep === 1 ? () => navigate('/templates') : previousStep}>{currentStep === 1 ? t('wizard.backToTemplates') : t('wizard.previous')}<ArrowUpLeft aria-hidden="true" size={16} /></Button>{currentStep < 6 ? <Button variant="gold" type="button" onClick={nextStep}>{t('wizard.next')}<ArrowUpLeft aria-hidden="true" size={16} /></Button> : <Button variant="gold" type="button" onClick={() => { void handleSubmit(() => { void submitOrder() })() }}>{t('wizard.submitTrial')}<Check aria-hidden="true" size={16} /></Button>}</div>}</CardContent></Card></div><aside className={mobilePane === 'editor' ? 'hidden lg:sticky lg:top-6 lg:block' : 'block lg:sticky lg:top-6'}><div className="rounded-card border border-divider bg-surface p-4 shadow-sm sm:p-5"><div className="mb-4 flex items-center justify-between gap-3"><div><p className="eyebrow">{t('wizard.preview.eyebrow')}</p><h2 className="mt-1 font-display text-2xl text-heading">{t('wizard.preview.title')}</h2></div><Badge tone={configuration.livePreview ? 'success' : 'muted'}>{configuration.livePreview ? t('wizard.preview.live') : t('wizard.preview.local')}</Badge></div><div className="mb-4 grid grid-cols-3 gap-1 rounded-pill bg-canvas p-1"><PreviewDeviceButton device="mobile" current={previewDevice} label={t('wizard.preview.mobile')} onSelect={setPreviewDevice} /><PreviewDeviceButton device="tablet" current={previewDevice} label={t('wizard.preview.tablet')} onSelect={setPreviewDevice} /><PreviewDeviceButton device="desktop" current={previewDevice} label={t('wizard.preview.desktop')} onSelect={setPreviewDevice} /></div><InvitationPreview template={currentTemplate} configuration={configuration} values={values} device={previewDevice} /><p className="mt-4 text-xs leading-5 text-muted">{configuration.livePreview ? t('wizard.preview.liveNote') : t('wizard.preview.localNote')}</p></div><Card className="mt-4 bg-brand-primary text-ivory"><CardContent><p className="eyebrow">{t('wizard.preview.selectedTemplate')}</p><h3 className="mt-2 font-display text-2xl text-ivory">{getLocalizedText(currentTemplate.name, i18n.language)}</h3><div className="mt-4 flex items-center gap-3 text-sm text-ivory/65"><span className="size-4 rounded-full" style={{ backgroundColor: currentTemplate.colors.find((color) => color.id === values.theme.colorId)?.hex ?? currentTemplate.colors[0].hex }} /><span>{t(`occasions.${values.occasionId}`)}</span><span className="ms-auto" dir="ltr">{formatPrice(pricing.total, i18n.language, pricing.currency)}</span></div></CardContent></Card></aside></div></div></section></>
}

function StepHeading({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) {
  return <div><p className="eyebrow">{eyebrow}</p><h2 className="mt-2 font-display text-4xl leading-none text-heading sm:text-5xl">{title}</h2><p className="mt-4 max-w-2xl text-sm leading-7 text-muted">{description}</p></div>
}

function StepOne({ values, templates, onOccasionChange, onTemplateChange }: { values: InvitationWizardValues; templates: InvitationTemplate[]; onOccasionChange: (occasion: TemplateCategory) => void; onTemplateChange: (templateId: string) => void }) {
  const { t, i18n } = useTranslation()
  return <section><StepHeading eyebrow={t('wizard.steps.step1')} title={t('wizard.occasionTitle')} description={t('wizard.occasionDescription')} /><div className="mt-8"><h3 className="font-display text-2xl text-heading">{t('wizard.occasionPicker')}</h3><div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">{templateCategories.map((category) => <button key={category.id} className={`rounded-card border px-3 py-4 text-sm font-bold transition ${values.occasionId === category.id ? 'border-brand-primary bg-brand-primary text-ivory' : 'border-divider bg-surface hover:border-brand-gold'}`} type="button" onClick={() => onOccasionChange(category.id)} aria-pressed={values.occasionId === category.id}>{t(category.labelKey)}</button>)}</div></div><div className="mt-9"><div className="flex items-end justify-between gap-3"><h3 className="font-display text-2xl text-heading">{t('wizard.templatePicker')}</h3><span className="text-xs text-muted">{t('wizard.templateCount', { count: templates.length })}</span></div>{templates.length ? <div className="mt-4 grid gap-4 sm:grid-cols-2">{templates.map((template) => { const active = template.id === values.templateId; const statusKey = template.status === 'ready' ? 'ready' : template.status === 'on_demand' ? 'onDemand' : 'comingSoon'; return <button key={template.id} className={`overflow-hidden rounded-card border text-start transition hover:-translate-y-0.5 hover:shadow-card ${active ? 'border-brand-primary ring-2 ring-brand-gold/35' : 'border-divider'}`} type="button" onClick={() => onTemplateChange(template.id)} aria-pressed={active}><div className="relative flex min-h-56 items-center justify-center overflow-hidden p-4" style={{ backgroundColor: template.colors[0].hex }}><img className="absolute inset-0 h-full w-full object-cover opacity-25 mix-blend-multiply" src={template.coverImage} alt="" loading="lazy" decoding="async" /><div className="relative scale-[0.62]"><div className="phone-device phone-device-compact"><div className="phone-screen"><img className="absolute inset-0 h-full w-full object-cover" src={template.gallery[0]} alt="" /><div className="absolute inset-0 bg-brand-dark/55" /></div><div className="phone-home-indicator" /></div></div>{active && <span className="absolute end-3 top-3 grid size-8 place-items-center rounded-full bg-brand-primary text-ivory"><Check aria-hidden="true" size={15} /></span>}</div><div className="p-4"><div className="flex items-center justify-between gap-3"><span className="text-[0.68rem] font-bold uppercase tracking-[0.12em] text-brand-gold">{t(`occasions.${template.categoryIds[0]}`)}</span><Badge tone={template.status === 'ready' ? 'success' : 'gold'}>{t(`templates.status.${statusKey}`)}</Badge></div><h4 className="mt-2 font-display text-2xl text-heading">{getLocalizedText(template.name, i18n.language)}</h4><p className="mt-2 line-clamp-2 text-xs leading-5 text-muted">{getLocalizedText(template.description, i18n.language)}</p></div></button> })}</div> : <EmptyState title={t('wizard.noTemplates')} description={t('wizard.noTemplatesDescription')} />}</div></section>
}

function ReviewRow({ label, value }: { label: string; value: string }) {
  return <div className="flex items-start justify-between gap-4 border-b border-divider/70 pb-2 last:border-0 last:pb-0"><dt className="text-muted">{label}</dt><dd className="max-w-[65%] text-end font-bold text-heading">{value || '—'}</dd></div>
}

function PreviewDeviceButton({ device, current, label, onSelect }: { device: PreviewDevice; current: PreviewDevice; label: string; onSelect: (device: PreviewDevice) => void }) {
  return <button className={`rounded-pill px-2 py-2 text-xs font-bold transition ${device === current ? 'bg-brand-primary text-ivory' : 'text-muted hover:text-content'}`} type="button" onClick={() => onSelect(device)} aria-pressed={device === current}>{label}</button>
}
