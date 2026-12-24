import { formatMoney } from '@/config/currency'
import { useEffect, useMemo, useState } from 'react'
import { ArrowUpLeft, Check, ChevronDown, ChevronUp, Eye, FilePlus2, LockKeyhole, Save, Trash2 } from 'lucide-react'
import { useQueryClient } from '@tanstack/react-query'
import { zodResolver } from '@hookform/resolvers/zod'
import { useFieldArray, useForm, useWatch, type FieldPath } from 'react-hook-form'
import { Link, useBlocker, useNavigate, useSearchParams } from 'react-router'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'

import { SeoMeta } from '@/components/shared'
import { Badge, Card, CardContent, Input, Select, Textarea } from '@/components/ui'
import { creationTemplateCatalog, galleryInvitationTemplates, getCreationTemplates } from '@/features/invitations/creation-templates'
import { GalleryTemplatePicker } from '@/features/invitations/components/GalleryTemplatePicker'
import { InvitationFeaturePicker } from '@/features/invitations/components/InvitationFeaturePicker'
import { InvitationPreview, type PreviewDevice } from '@/features/invitations/components/InvitationPreview'
import { MediaUploader } from '@/features/invitations/components/MediaUploader'
import { WizardProgress } from '@/features/invitations/components/WizardProgress'
import { WizardNavigation } from '@/features/invitations/components/WizardNavigation'
import { createDefaultSections, createDefaultTheme, invitationFeatureCatalog, invitationPackages, occasionWizardConfigs, supportedFontOptions } from '@/features/invitations/data'
import { getTemplateConfiguration } from '@/features/invitations/template-adapter'
import { getOccasionTitle, joinCoupleNames, normalizeOccasionDetails } from '@/features/invitations/occasion-details'
import { EventDetailsForm } from '@/features/invitations/components/EventDetailsForm'
import { EventProgrammeEditor } from '@/features/invitations/components/EventProgrammeEditor'
import { calculatePricing } from '@/services/invitations.service'
import { publicOrdersApi } from '@/services/orders.service'
import { ApiClientError } from '@/services/api/client'
import { useInvitationDraftStore } from '@/stores/invitation-draft.store'
import { createId } from '@/lib/id'
import { getLocalizedText } from '@/lib/localization'
import { useMediaQuery } from '@/hooks/use-media-query'
import { eventDetailsStepSchema, isCoupleOccasion, invitationFeaturesSchema, invitationSchema, invitationThemeSchema, invitationWizardSchema, type InvitationDraft, type InvitationFeature, type InvitationWizardValues } from '@/types/invitation'
import { templateCategoryIdSchema, type InvitationTemplate, type TemplateCategory } from '@/types/template'

const stepSchemas = {
  1: z.object({ templateId: z.string().min(1), occasionId: templateCategoryIdSchema }),
  2: eventDetailsStepSchema,
  3: z.object({ theme: invitationThemeSchema }),
  4: z.object({ features: invitationFeaturesSchema }),
  5: z.object({ templateId: z.string().min(1) }),
  6: z.object({ packageId: z.string().min(1), contact: invitationSchema.shape.contact }),
} as const

function createInitialValues(template: InvitationTemplate, language: 'ar' | 'en'): InvitationWizardValues {
  return {
    templateId: template.id,
    occasionId: template.categoryIds[0],
    eventDetails: { hostNames: '', hostName: '', groomName: '', brideName: '', title: getOccasionTitle(template.categoryIds[0], language), date: '', time: '', venue: '', address: '', mapUrl: '', invitationText: '', guestNotes: '', timeline: [{ id: createId('timeline'), time: '', title: '', description: '' }] },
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
  return { templateId: draft.templateId, occasionId: draft.occasionId, eventDetails: normalizeOccasionDetails(draft.eventDetails, draft.occasionId, draft.theme.language), theme: draft.theme, sections: draft.sections, features: draft.features, media: draft.media, packageId: draft.packageId, contact: draft.contact, orderNotes: draft.orderNotes }
}


interface DraftListProps { drafts: InvitationDraft[]; currentDraftId: string; onDelete: (draft: InvitationDraft) => void }

function DraftList({ drafts, currentDraftId, onDelete }: DraftListProps) {
  const { t, i18n } = useTranslation()
  if (!drafts.length) return null
  return <details className="relative z-10"><summary className="button button-outline button-sm cursor-pointer list-none"><Save aria-hidden="true" size={15} />{t('wizard.drafts.title')}<span className="grid size-5 place-items-center rounded-full bg-brand-champagne/45 text-[0.65rem]">{drafts.length}</span></summary><div className="absolute end-0 top-12 w-[min(90vw,23rem)] rounded-card border border-divider bg-surface p-3 shadow-lift">{drafts.map((draft) => { const template = creationTemplateCatalog.find((item) => item.id === draft.templateId); return <div key={draft.id} className="flex items-center gap-3 border-b border-divider p-3 last:border-0"><Link className="min-w-0 flex-1" to={`/create-invitation?draft=${draft.id}`}><span className="block truncate text-sm font-bold text-heading">{draft.eventDetails.title || (template ? getLocalizedText(template.name, i18n.language) : t('wizard.drafts.untitled'))}{draft.id === currentDraftId && <span className="ms-2 text-[0.65rem] text-brand-gold">{t('wizard.drafts.current')}</span>}</span><span className="mt-1 block text-xs text-muted">{new Date(draft.updatedAt).toLocaleDateString(i18n.language === 'ar' ? 'ar-SA' : 'en-US')} · {t(`wizard.steps.step${draft.currentStep}`)}</span></Link><button className="icon-button size-8 text-danger" type="button" onClick={() => onDelete(draft)} aria-label={t('wizard.drafts.delete')}><Trash2 aria-hidden="true" size={15} /></button></div> })}</div></details>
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
  const queryClient = useQueryClient()
  const drafts = useInvitationDraftStore((state) => state.drafts)
  const saveDraft = useInvitationDraftStore((state) => state.saveDraft)
  const deleteDraft = useInvitationDraftStore((state) => state.deleteDraft)
  const draft = drafts.find((item) => item.id === draftId)
  const initialTemplate = creationTemplateCatalog.find((template) => template.id === draft?.templateId) ?? creationTemplateCatalog.find((template) => template.id === templateReference || template.slug === templateReference) ?? creationTemplateCatalog[0]
  const initialValues = draft ? draftToValues(draft) : createInitialValues(initialTemplate, i18n.language === 'en' ? 'en' : 'ar')
  const [legacyHostNames] = useState(() => draft && isCoupleOccasion(draft.occasionId) && !draft.eventDetails.groomName && !draft.eventDetails.brideName ? draft.eventDetails.hostNames : '')
  const [draftIdentity] = useState(() => draft?.id ?? createId('draft'))
  const [createdAt] = useState(() => draft?.createdAt ?? new Date().toISOString())
  const [currentStep, setCurrentStep] = useState(draft?.currentStep ?? 1)
  const [previewDevice, setPreviewDevice] = useState<PreviewDevice>('mobile')
  const [mobilePane, setMobilePane] = useState<'editor' | 'preview'>('editor')
  const [submittedOrderId, setSubmittedOrderId] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [savedVersion, setSavedVersion] = useState(JSON.stringify(initialValues))
  const { control, register, setValue, getValues, setError, clearErrors, handleSubmit, formState: { errors } } = useForm<InvitationWizardValues>({
    resolver: zodResolver(invitationWizardSchema),
    defaultValues: initialValues,
    mode: 'onTouched',
  })
  const values = useWatch({ control }) as InvitationWizardValues
  const { fields: timelineFields, append, remove } = useFieldArray({ control, name: 'eventDetails.timeline' })
  const currentTemplate = creationTemplateCatalog.find((template) => template.id === values.templateId) ?? initialTemplate
  const configuration = useMemo(() => getTemplateConfiguration(currentTemplate), [currentTemplate])
  const occasionConfig = occasionWizardConfigs[values.occasionId]
  const selectedPackage = invitationPackages.find((item) => item.id === values.packageId) ?? invitationPackages[0]
  const pricing = useMemo(() => calculatePricing({ template: currentTemplate, package: selectedPackage, enabledFeatures: values.features.enabled }), [currentTemplate, selectedPackage, values.features.enabled])
  const pricingLabel = currentTemplate.price === undefined ? t('templates.customPrice') : formatMoney(pricing.total, i18n.language)
  const isGalleryTemplate = galleryInvitationTemplates.some((template) => template.id === currentTemplate.id)
  const desktopPreview = useMediaQuery('(min-width: 64rem)')
  const shouldRenderPreview = desktopPreview || mobilePane === 'preview'
  const serializedValues = JSON.stringify(values)

  useEffect(() => {
    const details = getValues('eventDetails')
    const couple = isCoupleOccasion(values.occasionId)
    const combined = couple ? joinCoupleNames(details.groomName, details.brideName, values.theme.language) || legacyHostNames : details.hostName ?? ''
    const title = getOccasionTitle(values.occasionId, values.theme.language)
    if (details.title !== title) setValue('eventDetails.title', title, { shouldDirty: true })
    if (details.hostNames !== combined) setValue('eventDetails.hostNames', combined, { shouldDirty: true })
  }, [getValues, setValue, values.occasionId, values.theme.language, values.eventDetails.groomName, values.eventDetails.brideName, values.eventDetails.hostName, legacyHostNames])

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

  const contactFieldError = (field: 'fullName' | 'email' | 'phone') => errors.contact?.[field]?.message as string | undefined
  const showMobilePane = (pane: 'editor' | 'preview', focus = false) => {
    setMobilePane(pane)
    requestAnimationFrame(() => {
      const panel = document.getElementById(pane === 'editor' ? 'wizard-editor' : 'wizard-preview')
      if (focus) panel?.focus({ preventScroll: true })
      panel?.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
    })
  }
  const selectTemplate = (templateId: string) => {
    const nextTemplate = creationTemplateCatalog.find((template) => template.id === templateId)
    if (!nextTemplate) return
    const nextConfiguration = getTemplateConfiguration(nextTemplate)
    setValue('templateId', templateId, { shouldDirty: true })
    if (!nextTemplate.categoryIds.includes(values.occasionId)) setValue('occasionId', nextTemplate.categoryIds[0], { shouldDirty: true })
    if (!nextTemplate.colors.some((color) => color.id === values.theme.colorId)) setValue('theme.colorId', nextTemplate.colors[0]?.id ?? '', { shouldDirty: true })
    setValue('sections', nextConfiguration.sections, { shouldDirty: true })
  }
  const selectOccasion = (occasion: TemplateCategory) => {
    setValue('occasionId', occasion, { shouldDirty: true })
    if (!currentTemplate.categoryIds.includes(occasion)) {
      const compatibleTemplate = getCreationTemplates(occasion)[0]
      if (compatibleTemplate) selectTemplate(compatibleTemplate.id)
    }
  }
  const validateStep = (step: number) => {
    clearErrors()
    if (step === 2) {
      const current = getValues()
      const details = normalizeOccasionDetails(current.eventDetails, current.occasionId, current.theme.language)
      setValue('eventDetails.title', details.title)
      setValue('eventDetails.hostNames', details.hostNames)
    }
    const result = stepSchemas[step as keyof typeof stepSchemas].safeParse(getValues())
    if (result.success) return true
    result.error.issues.forEach((issue) => setError(issue.path.join('.') as FieldPath<InvitationWizardValues>, { type: 'manual', message: t('wizard.validation.required') }))
    const firstIssue = result.error.issues[0]
    if (firstIssue) {
      const path = firstIssue.path.join('.')
      const fieldName = path === 'eventDetails.hostNames' ? isCoupleOccasion(getValues('occasionId')) ? 'eventDetails.groomName' : 'eventDetails.hostName' : ['eventDetails.date', 'eventDetails.time'].includes(path) ? 'eventDetails.dateTime' : path
      setMobilePane('editor')
      requestAnimationFrame(() => {
        const field = document.getElementsByName(fieldName)[0]
        if (!(field instanceof HTMLElement)) return
        field.focus({ preventScroll: true })
        field.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
      })
    }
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
    setSubmitError(null)
    if (!validateStep(6)) return
    const current = getValues()
    const normalizedDetails = normalizeOccasionDetails(current.eventDetails, current.occasionId, current.theme.language)
    const now = new Date().toISOString()
    const result = invitationSchema.safeParse({
      ...current,
      eventDetails: normalizedDetails,
      id: draftIdentity,
      currentStep: 6,
      status: 'pending_review',
      pricing,
      createdAt,
      updatedAt: now,
    })
    if (!result.success) {
      result.error.issues.forEach((issue) => setError(issue.path.join('.') as FieldPath<InvitationWizardValues>, { type: 'manual', message: t('wizard.validation.complete') }))
      setSubmitError(t('wizard.validation.complete'))
      return
    }
    setSubmitting(true)
    try {
      const createdOrder = await publicOrdersApi.create({
        draftId: result.data.id,
        templateId: currentTemplate.id,
        templateNameAr: currentTemplate.name.ar,
        templateNameEn: currentTemplate.name.en,
        occasionId: result.data.occasionId,
        packageId: selectedPackage.id,
        packageNameAr: selectedPackage.name.ar,
        packageNameEn: selectedPackage.name.en,
        contact: result.data.contact,
        eventDetails: result.data.eventDetails,
        theme: result.data.theme,
        sections: result.data.sections,
        features: result.data.features.enabled,
        media: result.data.media.map((asset) => ({
          id: asset.id,
          kind: asset.kind,
          name: asset.name,
          mimeType: asset.mimeType,
          size: asset.size,
          url: /^(https?:\/\/|\/)/.test(asset.url) ? asset.url : '',
          storageKey: asset.storageKey,
        })),
        pricing,
        orderNotes: result.data.orderNotes,
      })
      saveDraft(result.data)
      void queryClient.invalidateQueries({ queryKey: ['admin-orders'] })
      void queryClient.invalidateQueries({ queryKey: ['account-admin'] })
      setSubmittedOrderId(createdOrder.orderNumber)
    } catch (failure) {
      if (failure instanceof ApiClientError) {
        setSubmitError(failure.message)
      } else {
        setSubmitError(t('errors.genericDescription'))
      }
    } finally {
      setSubmitting(false)
    }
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
    setValue('packageId', packageId, { shouldDirty: true })
  }
  const handleDeleteDraft = (item: InvitationDraft) => {
    if (!window.confirm(t('wizard.drafts.confirmDelete'))) return
    deleteDraft(item.id)
    if (item.id === draftIdentity) navigate('/create-invitation')
  }
  if (submittedOrderId) return <><SeoMeta title={t('wizard.orderSuccessTitle')} description={t('wizard.orderSuccessDescription')} /><section className="page-shell"><div className="container-shell"><Card className="mx-auto max-w-2xl overflow-hidden"><CardContent className="px-6 py-12 text-center sm:px-12 sm:py-16"><span className="mx-auto grid size-16 place-items-center rounded-full border border-success/40 bg-success/20 text-brand-champagne"><Check aria-hidden="true" size={28} /></span><p className="eyebrow mt-7">{t('wizard.trialBadge')}</p><h1 className="mt-3 font-display text-5xl text-heading">{t('wizard.orderSuccessTitle')}</h1><p className="mx-auto mt-5 max-w-lg text-sm leading-7 text-muted">{t('wizard.orderSuccessDescription')}</p><div className="mt-7 rounded-card border border-brand-champagne/40 bg-brand-primary/45 p-4 text-sm text-content"><span className="text-muted">{t('wizard.orderNumber')}</span><strong className="ms-2" dir="ltr">{submittedOrderId}</strong></div><div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row"><Link className="button button-gold" to="/templates">{t('wizard.backToTemplates')}<ArrowUpLeft aria-hidden="true" size={16} /></Link><Link className="button button-outline" to="/create-invitation">{t('wizard.startAnother')}<FilePlus2 aria-hidden="true" size={16} /></Link></div></CardContent></Card></div></section></>

  const selectedImageAssets = values.media.filter((asset) => asset.kind === 'image')
  const selectedAudioAssets = values.media.filter((asset) => asset.kind === 'audio')
  return <><SeoMeta title={t('navigation.createInvitation')} description={t('wizard.description')} /><section className="page-shell bg-canvas invitation-wizard"><div className="container-shell"><div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end"><div className="max-w-2xl"><p className="eyebrow">{t('wizard.eyebrow')}</p><h1 className="section-title">{t('wizard.title')}</h1><p className="section-copy mt-5">{t('wizard.description')}</p></div><div className="flex items-center gap-2"><DraftList drafts={drafts} currentDraftId={draftIdentity} onDelete={handleDeleteDraft} /><Link className="button button-ghost button-sm" to="/templates"><ArrowUpLeft aria-hidden="true" size={15} />{t('wizard.backToTemplates')}</Link></div></div><div className="mt-10 rounded-card border border-divider bg-surface p-4 shadow-sm sm:p-6"><WizardProgress currentStep={currentStep} onSelect={(step) => { setCurrentStep(step); setMobilePane('editor') }} /></div><div className="mt-4 flex items-center justify-between gap-3 text-xs text-muted"><span className="inline-flex items-center gap-2"><Save aria-hidden="true" size={14} />{t('wizard.autosaved')}</span><span>{t('wizard.draftId')}: <span dir="ltr">{draftIdentity.slice(-8)}</span></span></div><div className="wizard-pane-switcher" role="group" aria-label={t('wizard.imagePreview.paneLabel')}><button className={`button button-sm ${mobilePane === 'editor' ? 'button-primary' : 'button-ghost'}`} type="button" onClick={() => showMobilePane('editor')} aria-pressed={mobilePane === 'editor'} aria-controls="wizard-editor">{t('wizard.editPane')}</button><button className={`button button-sm ${mobilePane === 'preview' ? 'button-primary' : 'button-ghost'}`} type="button" onClick={() => showMobilePane('preview')} aria-pressed={mobilePane === 'preview'} aria-controls="wizard-preview"><Eye aria-hidden="true" size={15} />{t('wizard.previewPane')}</button></div><div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(20rem,0.8fr)] lg:items-start"><div id="wizard-editor" tabIndex={-1} className={'wizard-pane-panel ' + (mobilePane === 'preview' ? 'hidden lg:block' : 'block')}><Card><CardContent className="p-5 sm:p-8">{currentStep === 1 && <StepOne values={values} templates={getCreationTemplates(values.occasionId, values.templateId)} onOccasionChange={selectOccasion} onTemplateChange={selectTemplate} />}{currentStep === 2 && <section>
  <StepHeading eyebrow={t('wizard.steps.step2')} title={t('wizard.detailsTitle')} description={t('wizard.detailsDescription')} />
  <EventDetailsForm values={values} register={register} setValue={setValue} errors={errors} hostLabelKey={occasionConfig.hostLabelKey} legacyNames={legacyHostNames} showGuestNotes={occasionConfig.fields.includes('guestNotes')} />
  {occasionConfig.fields.includes('timeline') && <EventProgrammeEditor items={timelineFields} register={register} onAdd={() => append({ id: createId('timeline'), time: '', title: '', description: '' })} onRemove={remove} />}
</section>}{currentStep === 3 && <section><StepHeading eyebrow={t('wizard.steps.step3')} title={t('wizard.customizeTitle')} description={t('wizard.customizeDescription')} /><div className="mt-8 space-y-8"><div><h3 className="font-display text-2xl text-heading">{t('wizard.colorTitle')}</h3><div className="mt-4 flex flex-wrap gap-3">{configuration.availableColors.map((color) => <button key={color.id} className={`flex items-center gap-2 rounded-pill border px-3 py-2 text-sm font-bold transition ${values.theme.colorId === color.id ? 'border-brand-champagne bg-brand-champagne text-brand-primary shadow-sm' : 'border-divider bg-surface text-content hover:border-brand-gold'}`} type="button" onClick={() => setValue('theme.colorId', color.id, { shouldDirty: true })} aria-pressed={values.theme.colorId === color.id}><span className="size-5 rounded-full border border-divider" style={{ backgroundColor: color.hex }} />{t(color.labelKey)}</button>)}</div></div><div><h3 className="font-display text-2xl text-heading">{t('wizard.fontTitle')}</h3><div className="mt-4 grid gap-3 sm:grid-cols-2">{supportedFontOptions.map((font) => <button key={font.id} className={`rounded-card border p-4 text-start transition ${values.theme.fontId === font.id ? 'border-brand-champagne bg-brand-champagne text-brand-primary shadow-sm' : 'border-divider bg-surface text-content hover:border-brand-gold'}`} type="button" onClick={() => setValue('theme.fontId', font.id, { shouldDirty: true })} aria-pressed={values.theme.fontId === font.id}><span className="block font-display text-2xl">{t(font.labelKey)}</span><span className="mt-1 block text-xs opacity-70">{font.family}</span></button>)}</div></div><div className="grid gap-4 sm:grid-cols-2"><Select label={t('wizard.languageTitle')} options={[{ value: 'ar', label: t('common.arabic') }, { value: 'en', label: t('common.english') }]} {...register('theme.language')} /><Select label={t('wizard.openingEffectTitle')} options={[{ value: 'page', label: t('wizard.openingEffects.page') }, { value: 'fade', label: t('wizard.openingEffects.fade') }, { value: 'none', label: t('wizard.openingEffects.none') }]} {...register('theme.openingEffect')} /></div><div><h3 className="font-display text-2xl text-heading">{t('wizard.copyTitle')}</h3><div className="mt-4 grid gap-4"><Input label={t('wizard.copyOpening')} {...register('theme.customTexts.openingLabel')} /><Input label={t('wizard.copyRsvp')} {...register('theme.customTexts.rsvpLabel')} /><Textarea label={t('wizard.copyFooter')} {...register('theme.customTexts.footerNote')} /></div></div><div><h3 className="font-display text-2xl text-heading">{t('wizard.mediaTitle')}</h3><div className="mt-4 space-y-4"><MediaUploader kind="image" assets={selectedImageAssets} onChange={(assets) => updateMedia('image', assets)} /><MediaUploader kind="audio" assets={selectedAudioAssets} onChange={(assets) => updateMedia('audio', assets)} multiple={false} /></div></div><div><h3 className="font-display text-2xl text-heading">{t('wizard.sectionsTitle')}</h3><p className="mt-1 text-sm text-muted">{t('wizard.sectionsDescription')}</p><div className="mt-4 divide-y divide-divider rounded-card border border-divider">{values.sections.map((section, index) => <div key={section.id} className="flex items-center gap-3 p-3"><button className={`size-5 rounded border ${section.visible ? 'border-brand-champagne bg-brand-champagne' : 'border-divider bg-surface'}`} type="button" onClick={() => updateSections(values.sections.map((item) => item.id === section.id ? { ...item, visible: !item.visible } : item))} aria-label={t('wizard.toggleSection')} aria-pressed={section.visible}>{section.visible && <Check className="mx-auto text-brand-primary" size={13} />}</button><span className={`flex-1 text-sm font-bold ${section.visible ? 'text-heading' : 'text-muted line-through'}`}>{t(section.labelKey)}</span><button className="icon-button size-8" type="button" onClick={() => moveSection(index, -1)} disabled={index === 0} aria-label={t('wizard.moveSectionUp')}><ChevronUp aria-hidden="true" size={15} /></button><button className="icon-button size-8" type="button" onClick={() => moveSection(index, 1)} disabled={index === values.sections.length - 1} aria-label={t('wizard.moveSectionDown')}><ChevronDown aria-hidden="true" size={15} /></button></div>)}</div></div></div></section>}{currentStep === 4 && <section><StepHeading eyebrow={t('wizard.steps.step4')} title={t('wizard.featuresTitle')} description={t('wizard.featuresDescription')} /><InvitationFeaturePicker enabledFeatures={values.features.enabled} selectedPackage={selectedPackage} onToggle={toggleFeature} /></section>}{currentStep === 5 && <section><StepHeading eyebrow={t('wizard.steps.step5')} title={t('wizard.reviewTitle')} description={t('wizard.reviewDescription')} /><div className="mt-8 grid gap-5 sm:grid-cols-2"><Card className="bg-brand-primary/35"><CardContent><h3 className="font-display text-2xl text-heading">{t('wizard.review.eventTitle')}</h3><dl className="mt-4 space-y-3 text-sm"><ReviewRow label={t(occasionConfig.hostLabelKey)} value={values.eventDetails.hostNames} /><ReviewRow label={t('wizard.fields.title')} value={values.eventDetails.title} /><ReviewRow label={t('wizard.fields.date')} value={`${values.eventDetails.date} · ${values.eventDetails.time}`} /><ReviewRow label={t('wizard.fields.venue')} value={values.eventDetails.venue} /></dl></CardContent></Card><Card className="bg-brand-primary/35"><CardContent><h3 className="font-display text-2xl text-heading">{t('wizard.review.settingsTitle')}</h3><dl className="mt-4 space-y-3 text-sm"><ReviewRow label={t('wizard.review.template')} value={getLocalizedText(currentTemplate.name, i18n.language)} /><ReviewRow label={t('wizard.review.package')} value={getLocalizedText(selectedPackage.name, i18n.language)} /><ReviewRow label={t('wizard.review.features')} value={values.features.enabled.length ? values.features.enabled.map((feature) => t(`wizard.features.${feature === 'photo_gallery' ? 'photoGallery' : feature === 'music_player' ? 'musicPlayer' : feature === 'event_timeline' ? 'eventTimeline' : feature === 'location_map' ? 'locationMap' : feature === 'add_to_calendar' ? 'addToCalendar' : feature === 'personalized_links' ? 'personalizedLinks' : feature === 'qr_checkin' ? 'qrCheckin' : feature === 'password_protection' ? 'passwordProtection' : feature === 'memory_mode' ? 'memoryMode' : feature}`)).join('، ') : t('wizard.review.none')} /></dl></CardContent></Card></div></section>}{currentStep === 6 && <section><StepHeading eyebrow={t('wizard.steps.step6')} title={t('wizard.confirmTitle')} description={t('wizard.confirmDescription')} /><div className="mt-8 space-y-8"><div className="grid gap-4 lg:grid-cols-3">{invitationPackages.map((packageOption) => <button key={packageOption.id} className={`relative rounded-card border p-5 text-start transition ${selectedPackage.id === packageOption.id ? 'border-brand-champagne bg-brand-primary text-ivory shadow-lift ring-1 ring-brand-champagne/40' : 'border-divider bg-surface hover:border-brand-champagne/60'}`} type="button" onClick={() => choosePackage(packageOption.id)} aria-pressed={selectedPackage.id === packageOption.id}>{packageOption.highlighted && <Badge className="absolute end-4 top-4" tone="gold">{t('wizard.popularPackage')}</Badge>}<h3 className="font-display text-3xl">{getLocalizedText(packageOption.name, i18n.language)}</h3><p className="mt-3 min-h-12 text-sm leading-6 opacity-75">{getLocalizedText(packageOption.description, i18n.language)}</p><p className="mt-6 font-display text-4xl text-brand-champagne">{packageOption.price ? formatMoney(packageOption.price, i18n.language) : t('wizard.packageIncluded')}</p></button>)}</div><div className="grid gap-4 sm:grid-cols-2"><Input label={t('wizard.contact.fullName')} error={contactFieldError('fullName')} {...register('contact.fullName')} /><Input label={t('wizard.contact.email')} type="email" dir="ltr" error={contactFieldError('email')} {...register('contact.email')} /><Input label={t('wizard.contact.phone')} type="tel" dir="ltr" error={contactFieldError('phone')} {...register('contact.phone')} /><Textarea label={t('wizard.contact.notes')} className="sm:col-span-2" {...register('orderNotes')} /></div><div className="rounded-card border border-brand-champagne/40 bg-brand-primary/45 p-5"><h3 className="font-display text-2xl text-heading">{t('wizard.summaryTitle')}</h3><div className="mt-4 divide-y divide-brand-champagne/25">{pricing.items.map((item) => <div key={item.id} className="flex items-center justify-between gap-4 py-2 text-sm"><span>{item.id.startsWith('package-') ? getLocalizedText(selectedPackage.name, i18n.language) : item.id === 'template' ? getLocalizedText(currentTemplate.name, i18n.language) : t(invitationFeatureCatalog.find((feature) => feature.id === item.id)?.labelKey ?? item.label.ar)}</span><strong dir="ltr">{item.id === 'template' && currentTemplate.price === undefined ? t('templates.customPrice') : formatMoney(item.amount, i18n.language)}</strong></div>)}<div className="flex items-center justify-between gap-4 pt-4 text-lg font-bold text-heading"><span>{t('wizard.total')}</span><strong dir="ltr">{pricingLabel}</strong></div></div><p className="mt-4 flex items-start gap-2 text-xs leading-5 text-muted"><LockKeyhole className="mt-0.5 shrink-0 text-brand-gold" size={14} />{t('wizard.noPaymentNote')}</p>{submitError && <p className="mt-4 rounded-lg border border-danger/50 bg-danger/15 px-3.5 py-2.5 text-xs font-bold text-[#ffd6e0]" role="alert">{submitError}</p>}</div></div></section>}</CardContent></Card></div><aside id="wizard-preview" tabIndex={-1} className={'wizard-pane-panel wizard-preview-panel ' + (isGalleryTemplate ? 'is-image-preview ' : '') + (mobilePane === 'editor' ? 'hidden lg:sticky lg:top-6 lg:block' : 'block lg:sticky lg:top-6')}>{shouldRenderPreview && <><div className="rounded-card border border-divider bg-surface p-4 shadow-sm sm:p-5"><div className="mb-4 flex items-center justify-between gap-3"><div><p className="eyebrow">{t('wizard.preview.eyebrow')}</p><h2 className="mt-1 font-display text-2xl text-heading">{t(isGalleryTemplate ? 'wizard.imagePreview.title' : 'wizard.preview.title')}</h2></div><Badge tone={configuration.livePreview ? 'success' : 'muted'}>{isGalleryTemplate ? t('wizard.imagePreview.badge') : configuration.previewMode === 'concept' ? t('wizard.preview.conceptBadge') : configuration.livePreview ? t('wizard.preview.live') : t('wizard.preview.local')}</Badge></div>{!isGalleryTemplate && <div className="mb-4 grid grid-cols-3 gap-1 rounded-pill bg-canvas p-1"><PreviewDeviceButton device="mobile" current={previewDevice} label={t('wizard.preview.mobile')} onSelect={setPreviewDevice} /><PreviewDeviceButton device="tablet" current={previewDevice} label={t('wizard.preview.tablet')} onSelect={setPreviewDevice} /><PreviewDeviceButton device="desktop" current={previewDevice} label={t('wizard.preview.desktop')} onSelect={setPreviewDevice} /></div>}<InvitationPreview template={currentTemplate} configuration={configuration} values={values} device={previewDevice} onEditDetails={() => { setCurrentStep(2); showMobilePane('editor', true) }} /><p className="mt-4 text-xs leading-5 text-muted">{isGalleryTemplate ? t('wizard.galleryPreviewNote') : configuration.livePreview ? t('wizard.preview.liveNote') : t('wizard.preview.localNote')}</p></div><Card className="riwaya-dark-section mt-4 bg-brand-primary text-ivory"><CardContent><p className="eyebrow">{t('wizard.preview.selectedTemplate')}</p><h3 className="mt-2 font-display text-2xl text-ivory">{getLocalizedText(currentTemplate.name, i18n.language)}</h3><div className="mt-4 flex items-center gap-3 text-sm text-ivory/65"><span className="size-4 rounded-full" style={{ backgroundColor: currentTemplate.colors.find((color) => color.id === values.theme.colorId)?.hex ?? currentTemplate.colors[0].hex }} /><span>{t(`occasions.${values.occasionId}`)}</span><span className="ms-auto" dir="ltr">{pricingLabel}</span></div></CardContent></Card></>}</aside></div></div></section>
  {values.templateId && <WizardNavigation step={currentStep} submitting={submitting} onBack={currentStep === 1 ? () => navigate('/templates') : previousStep} onNext={nextStep} onSubmit={() => { void handleSubmit(() => { void submitOrder() })() }} />}
</>
}

function StepHeading({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) {
  return <div><p className="eyebrow">{eyebrow}</p><h2 className="mt-2 font-display text-4xl leading-none text-heading sm:text-5xl">{title}</h2><p className="mt-4 max-w-2xl text-sm leading-7 text-muted">{description}</p></div>
}

function StepOne({ values, templates, onOccasionChange, onTemplateChange }: { values: InvitationWizardValues; templates: InvitationTemplate[]; onOccasionChange: (occasion: TemplateCategory) => void; onTemplateChange: (templateId: string) => void }) {
  const { t } = useTranslation()
  return (
    <section>
      <StepHeading eyebrow={t('wizard.steps.step1')} title={t('wizard.occasionTitle')} description={t('wizard.occasionDescription')} />
      <GalleryTemplatePicker occasion={values.occasionId} selectedId={values.templateId} templates={templates} onOccasionChange={onOccasionChange} onTemplateChange={onTemplateChange} />
    </section>
  )
}

function ReviewRow({ label, value }: { label: string; value: string }) {
  return <div className="flex items-start justify-between gap-4 border-b border-divider/70 pb-2 last:border-0 last:pb-0"><dt className="text-muted">{label}</dt><dd className="max-w-[65%] text-end font-bold text-heading">{value || '—'}</dd></div>
}

function PreviewDeviceButton({ device, current, label, onSelect }: { device: PreviewDevice; current: PreviewDevice; label: string; onSelect: (device: PreviewDevice) => void }) {
  return <button className={`rounded-pill px-2 py-2 text-xs font-bold transition ${device === current ? 'bg-brand-champagne text-brand-primary' : 'text-muted hover:text-content'}`} type="button" onClick={() => onSelect(device)} aria-pressed={device === current}>{label}</button>
}
