import { useMemo, useState, type FormEvent } from 'react'
import {
  Calendar,
  CheckCircle2,
  Clock3,
  CreditCard,
  Download,
  ExternalLink,
  Eye,
  Mail,
  MapPin,
  Phone,
  Play,
  RefreshCw,
  Search,
  ShoppingBag,
  Sparkles,
  Trash2,
  UserCheck,
} from 'lucide-react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router'
import { useTranslation } from 'react-i18next'

import { formatMoney } from '@/config/currency'
import { AdminPagination, AdminStatusBadge } from '@/components/admin/admin-components'
import { SeoMeta } from '@/components/shared'
import { Badge, Button, EmptyState, Input, Modal, Select, Skeleton, Textarea, Toast } from '@/components/ui'
import { authKey } from '@/features/auth/auth-hooks'
import { exportRowsToCsv } from '@/services/admin.service'
import { adminOrdersApi } from '@/services/orders.service'
import { ApiClientError } from '@/services/api/client'
import type {
  AdminOrderPatchInput,
  AdminOrderRecord,
  AdminOrderSortOption,
  OrderPaymentStatus,
  OrderWorkflowStatus,
} from '../../../packages/shared/src/orders'

const orderStatuses: OrderWorkflowStatus[] = [
  'pending_review',
  'awaiting_payment',
  'in_progress',
  'awaiting_approval',
  'completed',
  'cancelled',
  'draft',
]

const paymentStatuses: OrderPaymentStatus[] = ['unpaid', 'partial', 'paid', 'refunded', 'failed']

interface OrderDetailsModalProps {
  order: AdminOrderRecord
  saving: boolean
  errorMessage: string | null
  onClose: () => void
  onSave: (id: string, patch: AdminOrderPatchInput) => Promise<void>
}

function OrderDetailsModal({ order, saving, errorMessage, onClose, onSave }: OrderDetailsModalProps) {
  const { t, i18n } = useTranslation()
  const isArabic = i18n.language.startsWith('ar')
  const [status, setStatus] = useState<OrderWorkflowStatus>(order.status)
  const [paymentStatus, setPaymentStatus] = useState<OrderPaymentStatus>(order.paymentStatus)
  const [dueAmount, setDueAmount] = useState(String(order.dueAmount))
  const [deliveryDate, setDeliveryDate] = useState(order.deliveryDate ?? '')
  const [adminNotes, setAdminNotes] = useState(order.adminNotes)
  const [statusNote, setStatusNote] = useState('')

  const formatDateTime = (iso: string) => {
    const timestamp = Date.parse(iso)
    if (Number.isNaN(timestamp)) return iso
    return new Date(timestamp).toLocaleString(isArabic ? 'ar-SY' : 'en-GB')
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const parsedDue = Number(dueAmount)
    void onSave(order.id, {
      status,
      paymentStatus,
      dueAmount: Number.isFinite(parsedDue) && parsedDue >= 0 ? parsedDue : order.dueAmount,
      deliveryDate: deliveryDate.trim() || null,
      adminNotes,
      statusNote: statusNote.trim() || undefined,
    })
  }

  const templateName = isArabic ? order.templateNameAr : order.templateNameEn
  const packageName = isArabic ? order.packageNameAr : order.packageNameEn

  return (
    <Modal
      open
      onClose={onClose}
      title={`${t('wizard.orderNumber')}: ${order.orderNumber}`}
      className="max-w-3xl"
    >
      <div className="max-h-[78dvh] space-y-5 overflow-y-auto pe-1">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-[#241230]/15 bg-[#e6d8ed]/75 p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-bold text-[#594362]">{t('admin.ordersManager.customerInfo')}</p>
                <p className="mt-1.5 text-base font-bold text-[#241230]">{order.contact.fullName}</p>
              </div>
              {order.customerId && (
                <Link
                  to={`/admin/customers?customer=${encodeURIComponent(order.customerId)}`}
                  onClick={onClose}
                  className="aw-preview-link inline-flex items-center gap-1.5 rounded-pill px-3 py-1 text-xs font-bold"
                >
                  <UserCheck size={13} />
                  <span>{t('admin.ordersManager.customerAccount')}</span>
                </Link>
              )}
            </div>
            <div className="mt-2 space-y-1 text-xs text-[#594362]">
              <p className="flex items-center gap-1.5">
                <Phone size={13} className="shrink-0" />
                <span className="inline-block" dir="ltr">{order.contact.phone}</span>
              </p>
              <p className="flex items-center gap-1.5">
                <Mail size={13} className="shrink-0" />
                <span className="inline-block break-all" dir="ltr">{order.contact.email}</span>
              </p>
            </div>
            {order.orderNotes && (
              <div className="mt-3 rounded-lg border border-[#241230]/10 bg-[#d8c6e3]/65 p-2.5 text-xs text-[#241230]">
                <p className="font-bold text-[#594362]">{t('admin.ordersManager.orderNotes')}</p>
                <p className="mt-1 whitespace-pre-wrap">{order.orderNotes}</p>
              </div>
            )}
          </div>

          <div className="rounded-xl border border-[#241230]/15 bg-[#e6d8ed]/75 p-4">
            <p className="text-xs font-bold text-[#594362]">{t('admin.ordersManager.designInfo')}</p>
            <p className="mt-1.5 text-base font-bold text-[#241230]">{templateName}</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <Badge tone="plum">{t(`occasions.${order.occasionId}`, { defaultValue: order.occasionId })}</Badge>
              <Badge tone="gold">{packageName}</Badge>
            </div>
            <div className="mt-3 space-y-1 text-xs text-[#594362]">
              <p>
                <strong className="text-[#241230]">{t('admin.total')}:</strong>{' '}
                <span className="inline-block" dir="ltr">{formatMoney(order.total, i18n.language)}</span>
              </p>
              <p>
                <strong className="text-[#241230]">{t('admin.ordersManager.themeSummary')}:</strong>{' '}
                <span className="inline-block" dir="ltr">{order.theme.colorId} · {order.theme.fontId} · {order.theme.language.toUpperCase()} · {order.theme.openingEffect}</span>
              </p>
            </div>
            {order.features.length > 0 && (
              <div className="mt-3">
                <p className="text-[0.7rem] font-bold text-[#594362]">{t('admin.ordersManager.featuresLabel')}</p>
                <div className="mt-1 flex flex-wrap gap-1">
                  {order.features.map((feature) => (
                    <span
                      key={feature}
                      className="rounded-full border border-[#241230]/15 bg-[#d8c6e3] px-2 py-0.5 text-[0.68rem] font-semibold text-[#241230]"
                    >
                      {feature}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-[#241230]/15 bg-[#e6d8ed]/75 p-4">
          <p className="text-xs font-bold text-[#594362]">{t('admin.ordersManager.eventInfo')}</p>
          <div className="mt-2 grid gap-3 sm:grid-cols-2">
            <div>
              <p className="text-[0.72rem] text-[#594362]">{t('wizard.fields.title')}</p>
              <p className="font-bold text-[#241230]">{order.eventDetails.title}</p>
            </div>
            <div>
              <p className="text-[0.72rem] text-[#594362]">{t('admin.customer')}</p>
              <p className="font-bold text-[#241230]">{order.eventDetails.hostNames}</p>
            </div>
            <div>
              <p className="text-[0.72rem] text-[#594362]">{t('wizard.fields.date')}</p>
              <p className="flex items-center gap-1.5 text-sm font-bold text-[#241230]">
                <Calendar size={14} className="shrink-0" />
                <span className="inline-block" dir="ltr">{order.eventDetails.date} · {order.eventDetails.time}</span>
              </p>
            </div>
            <div>
              <p className="text-[0.72rem] text-[#594362]">{t('wizard.fields.venue')}</p>
              <p className="flex items-center gap-1.5 text-sm font-bold text-[#241230]">
                <MapPin size={14} className="shrink-0" />
                <span>{order.eventDetails.venue}{order.eventDetails.address ? ` — ${order.eventDetails.address}` : ''}</span>
              </p>
              {order.eventDetails.mapUrl && (
                <a
                  href={order.eventDetails.mapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="aw-preview-link mt-1.5 inline-flex items-center gap-1.5 rounded-pill px-2.5 py-1 text-xs font-bold"
                >
                  <ExternalLink size={12} />
                  <span>{t('admin.ordersManager.openMap')}</span>
                </a>
              )}
            </div>
          </div>

          <div className="mt-3 rounded-lg border border-[#241230]/10 bg-[#d8c6e3]/65 p-3 text-xs text-[#241230]">
            <p className="font-bold text-[#594362]">{t('admin.ordersManager.invitationText')}</p>
            <p className="mt-1 whitespace-pre-wrap leading-6">{order.eventDetails.invitationText}</p>
          </div>

          {order.eventDetails.guestNotes && (
            <div className="mt-2 rounded-lg border border-[#241230]/10 bg-[#d8c6e3]/65 p-3 text-xs text-[#241230]">
              <p className="font-bold text-[#594362]">{t('admin.ordersManager.guestNotes')}</p>
              <p className="mt-1 whitespace-pre-wrap">{order.eventDetails.guestNotes}</p>
            </div>
          )}

          {order.eventDetails.timeline.some((entry) => entry.title || entry.time) && (
            <div className="mt-3">
              <p className="text-xs font-bold text-[#594362]">{t('admin.ordersManager.timeline')}</p>
              <div className="mt-1.5 space-y-1.5">
                {order.eventDetails.timeline
                  .filter((entry) => entry.title || entry.time)
                  .map((entry) => (
                    <div key={entry.id} className="rounded-lg border border-[#241230]/10 bg-[#d8c6e3]/55 px-3 py-2 text-xs text-[#241230]">
                      <strong className="inline-block" dir="ltr">{entry.time}</strong> — <strong>{entry.title}</strong>
                      {entry.description && <p className="mt-0.5 text-[#594362]">{entry.description}</p>}
                    </div>
                  ))}
              </div>
            </div>
          )}

          {order.media.length > 0 && (
            <div className="mt-3">
              <p className="text-xs font-bold text-[#594362]">{t('admin.ordersManager.mediaFiles')}</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {order.media.map((asset) => (
                  <span key={asset.id} className="rounded-pill border border-[#241230]/15 bg-[#d8c6e3] px-2.5 py-1 text-xs font-semibold text-[#241230]">
                    {asset.kind}: {asset.name}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        <form className="space-y-4 rounded-xl border border-[#241230]/15 bg-[#e6d8ed]/75 p-4" onSubmit={handleSubmit}>
          <p className="text-xs font-bold text-[#594362]">{t('admin.ordersManager.managementInfo')}</p>
          {errorMessage && (
            <p className="rounded-lg border border-[#b95670]/45 bg-[#f7dfe5] px-3 py-2 text-xs font-bold text-[#7d233d]" role="alert">
              {errorMessage}
            </p>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <Select
              label={t('admin.status')}
              value={status}
              onChange={(event) => setStatus(event.target.value as OrderWorkflowStatus)}
              options={orderStatuses.map((value) => ({ value, label: t(`admin.statuses.${value}`) }))}
            />
            <Select
              label={t('admin.payment')}
              value={paymentStatus}
              onChange={(event) => setPaymentStatus(event.target.value as OrderPaymentStatus)}
              options={paymentStatuses.map((value) => ({ value, label: t(`admin.statuses.${value}`) }))}
            />
            <Input
              label={t('admin.due')}
              type="number"
              min="0"
              step="0.01"
              dir="ltr"
              value={dueAmount}
              onChange={(event) => setDueAmount(event.target.value)}
            />
            <Input
              label={t('admin.deliveryDate')}
              type="date"
              dir="ltr"
              value={deliveryDate}
              onChange={(event) => setDeliveryDate(event.target.value)}
            />
          </div>
          <Input
            label={t('admin.ordersManager.statusNote')}
            placeholder={t('admin.ordersManager.statusNotePlaceholder')}
            value={statusNote}
            onChange={(event) => setStatusNote(event.target.value)}
          />
          <Textarea
            label={t('admin.adminNotes')}
            value={adminNotes}
            onChange={(event) => setAdminNotes(event.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" disabled={saving} onClick={onClose}>
              {t('common.close')}
            </Button>
            <Button type="submit" variant="gold" loading={saving}>
              {t('admin.save')}
            </Button>
          </div>
        </form>

        <div>
          <p className="mb-2 text-sm font-bold text-[#241230]">{t('admin.statusHistory')}</p>
          <div className="space-y-2">
            {order.statusHistory.map((entry, index) => (
              <div className="rounded-xl border border-[#241230]/12 bg-[#e6d8ed]/75 p-3 text-xs" key={`${entry.at}-${index}`}>
                <AdminStatusBadge status={entry.status} />
                <span className="ms-2 inline-block text-[#594362]" dir="ltr">{formatDateTime(entry.at)}</span>
                <p className="mt-1 text-[#241230]">{entry.note}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Modal>
  )
}

export default function AdminOrdersPage() {
  const { t, i18n } = useTranslation()
  const { t: tAuth } = useTranslation('accountAuth')
  const queryClient = useQueryClient()
  const isArabic = i18n.language.startsWith('ar')

  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<OrderWorkflowStatus | ''>('')
  const [paymentStatus, setPaymentStatus] = useState<OrderPaymentStatus | ''>('')
  const [sort, setSort] = useState<AdminOrderSortOption>('newest')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(25)

  const [selected, setSelected] = useState<AdminOrderRecord | null>(null)
  const [saving, setSaving] = useState(false)
  const [modalError, setModalError] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [toast, setToast] = useState<{ tone: 'success' | 'warning' | 'info'; message: string } | null>(null)

  const query = useQuery({
    queryKey: ['admin-orders', search, status, paymentStatus, sort, page, pageSize],
    queryFn: ({ signal }) =>
      adminOrdersApi.list(
        {
          search,
          status,
          paymentStatus,
          sort,
          page,
          pageSize,
        },
        signal,
      ),
    retry: false,
  })

  const items = useMemo(() => query.data?.items ?? [], [query.data])
  const summary = query.data?.summary ?? {
    total: 0,
    pendingReview: 0,
    awaitingPayment: 0,
    inProgress: 0,
    completed: 0,
    cancelled: 0,
  }

  const resolveErrorText = (failure: unknown) => {
    if (failure instanceof ApiClientError) {
      if (failure.status === 401) void queryClient.invalidateQueries({ queryKey: authKey })
      return tAuth(`errors.${failure.code}`, { defaultValue: failure.message })
    }
    return tAuth('network')
  }

  const refreshList = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ['admin-orders'] }),
      queryClient.invalidateQueries({ queryKey: ['account-admin'] }),
    ])

  const handleSaveOrder = async (id: string, patch: AdminOrderPatchInput) => {
    setSaving(true)
    setModalError(null)
    try {
      const updated = await adminOrdersApi.update(id, patch)
      setSelected(updated)
      await refreshList()
      setToast({ tone: 'success', message: t('admin.ordersManager.savedReal') })
    } catch (failure) {
      setModalError(resolveErrorText(failure))
    } finally {
      setSaving(false)
    }
  }

  const handleQuickStatus = async (order: AdminOrderRecord, nextStatus: OrderWorkflowStatus, note: string, successMessage: string) => {
    setBusyId(order.id)
    try {
      await adminOrdersApi.update(order.id, { status: nextStatus, statusNote: note })
      await refreshList()
      setToast({ tone: 'success', message: successMessage })
    } catch (failure) {
      setToast({ tone: 'warning', message: resolveErrorText(failure) })
    } finally {
      setBusyId(null)
    }
  }

  const handleDeleteOrder = async (order: AdminOrderRecord) => {
    if (!window.confirm(t('admin.ordersManager.confirmDelete', { orderNumber: order.orderNumber }))) return
    setBusyId(order.id)
    try {
      await adminOrdersApi.remove(order.id)
      if (selected?.id === order.id) setSelected(null)
      await refreshList()
      setToast({ tone: 'success', message: t('admin.ordersManager.deletedReal') })
    } catch (failure) {
      setToast({ tone: 'warning', message: resolveErrorText(failure) })
    } finally {
      setBusyId(null)
    }
  }

  const handleExportCsv = () => {
    exportRowsToCsv(
      items.map((order) => ({
        orderNumber: order.orderNumber,
        customer: order.contact.fullName,
        phone: order.contact.phone,
        email: order.contact.email,
        eventTitle: order.eventDetails.title,
        hostNames: order.eventDetails.hostNames,
        eventDate: order.eventDetails.date,
        template: isArabic ? order.templateNameAr : order.templateNameEn,
        status: order.status,
        paymentStatus: order.paymentStatus,
        total: order.total,
        dueAmount: order.dueAmount,
        currency: order.currency,
        createdAt: order.createdAt,
      })),
      'riwaya-orders.csv',
    )
    setToast({ tone: 'success', message: t('admin.exportReady') })
  }

  const formatCreatedDate = (iso: string) => {
    const timestamp = Date.parse(iso)
    if (Number.isNaN(timestamp)) return iso
    return new Date(timestamp).toLocaleDateString(isArabic ? 'ar-SY' : 'en-GB')
  }

  const statusOptions = useMemo(
    () => [
      { value: '', label: t('admin.allStatuses') },
      ...orderStatuses.map((value) => ({ value, label: t(`admin.statuses.${value}`) })),
    ],
    [t],
  )

  const paymentOptions = useMemo(
    () => [
      { value: '', label: t('admin.ordersManager.allPayments') },
      ...paymentStatuses.map((value) => ({ value, label: t(`admin.statuses.${value}`) })),
    ],
    [t],
  )

  const sortOptions = useMemo(
    () => [
      { value: 'newest', label: t('admin.ordersManager.sortNewest') },
      { value: 'oldest', label: t('admin.ordersManager.sortOldest') },
      { value: 'event_date', label: t('admin.ordersManager.sortEventDate') },
      { value: 'total_desc', label: t('admin.ordersManager.sortTotalDesc') },
      { value: 'total_asc', label: t('admin.ordersManager.sortTotalAsc') },
    ],
    [t],
  )

  const pageSizeOptions = useMemo(
    () => [25, 50, 100].map((value) => ({ value: String(value), label: t('admin.templatesManager.perPage', { count: value }) })),
    [t],
  )

  const canStartWork = (orderStatus: OrderWorkflowStatus) =>
    orderStatus === 'pending_review' || orderStatus === 'awaiting_payment' || orderStatus === 'draft'

  const canMarkCompleted = (orderStatus: OrderWorkflowStatus) =>
    orderStatus === 'in_progress' || orderStatus === 'awaiting_approval'

  return (
    <div className="aw-templates-page">
      <SeoMeta title={t('admin.orders')} description={t('admin.ordersDescription')} />

      <div className="aw-top-strip">
        <div className="aw-top-title">
          <h1>{t('admin.orders')}</h1>
        </div>

        <div className="aw-kpi-strip">
          <div className="aw-kpi-chip aw-kpi-chip--featured">
            <span className="aw-kpi-chip-meta">
              <span className="aw-kpi-chip-icon"><ShoppingBag size={11} /></span>
              <span>{t('admin.ordersManager.totalOrders')}</span>
            </span>
            <strong className="cw-number">{summary.total}</strong>
          </div>
          <div className="aw-kpi-chip">
            <span className="aw-kpi-chip-meta">
              <span className="aw-kpi-chip-icon"><Clock3 size={11} /></span>
              <span>{t('admin.ordersManager.pendingReview')}</span>
            </span>
            <strong className="cw-number">{summary.pendingReview}</strong>
          </div>
          <div className="aw-kpi-chip">
            <span className="aw-kpi-chip-meta">
              <span className="aw-kpi-chip-icon"><Sparkles size={11} /></span>
              <span>{t('admin.ordersManager.inProgress')}</span>
            </span>
            <strong className="cw-number">{summary.inProgress}</strong>
          </div>
          <div className="aw-kpi-chip">
            <span className="aw-kpi-chip-meta">
              <span className="aw-kpi-chip-icon"><CreditCard size={11} /></span>
              <span>{t('admin.ordersManager.awaitingPayment')}</span>
            </span>
            <strong className="cw-number">{summary.awaitingPayment}</strong>
          </div>
          <div className="aw-kpi-chip" data-tone="success">
            <span className="aw-kpi-chip-meta">
              <span className="aw-kpi-chip-icon"><CheckCircle2 size={11} /></span>
              <span>{t('admin.ordersManager.completed')}</span>
            </span>
            <strong className="cw-number">{summary.completed}</strong>
          </div>
        </div>

        <div className="aw-top-actions">
          <button
            type="button"
            className="cw-button cw-button--outline"
            onClick={() => { void query.refetch() }}
          >
            <RefreshCw size={13} />
            <span>{t('admin.ordersManager.refresh')}</span>
          </button>
          <button
            type="button"
            className="cw-button cw-button--gold"
            disabled={items.length === 0}
            onClick={handleExportCsv}
          >
            <Download size={13} />
            <span>{t('admin.export')}</span>
          </button>
        </div>
      </div>

      <div className="aw-filter-panel">
        <div className="aw-filter-row">
          <span className="aw-filter-count px-1.5">{t('admin.resultCount', { count: query.data?.total ?? 0 })}</span>
          <label className="aw-filter-search">
            <Search aria-hidden="true" size={14} />
            <input
              type="search"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value)
                setPage(1)
              }}
              placeholder={t('admin.ordersManager.searchPlaceholder')}
              aria-label={t('admin.ordersManager.searchPlaceholder')}
            />
          </label>
          <div className="aw-filter-select">
            <Select
              aria-label={t('admin.status')}
              value={status}
              onChange={(event) => {
                setStatus(event.target.value as OrderWorkflowStatus | '')
                setPage(1)
              }}
              options={statusOptions}
            />
          </div>
          <div className="aw-filter-select">
            <Select
              aria-label={t('admin.payment')}
              value={paymentStatus}
              onChange={(event) => {
                setPaymentStatus(event.target.value as OrderPaymentStatus | '')
                setPage(1)
              }}
              options={paymentOptions}
            />
          </div>
          <div className="aw-filter-select">
            <Select
              aria-label={t('templates.filters.sort')}
              value={sort}
              onChange={(event) => {
                setSort(event.target.value as AdminOrderSortOption)
                setPage(1)
              }}
              options={sortOptions}
            />
          </div>
          <div className="aw-filter-select">
            <Select
              aria-label={t('admin.templatesManager.perPage', { count: pageSize })}
              value={String(pageSize)}
              onChange={(event) => {
                setPageSize(Number(event.target.value))
                setPage(1)
              }}
              options={pageSizeOptions}
            />
          </div>
        </div>
      </div>

      {query.isError ? (
        <div className="cw-panel border-[#b95670]/45 bg-[#f7dfe5]/90 text-sm text-[#7d233d]" role="alert">
          <p className="font-bold">{t('admin.ordersManager.loadError')}</p>
          <p className="mt-1 text-xs">{resolveErrorText(query.error)}</p>
          <Button type="button" variant="outline" size="sm" className="mt-3" onClick={() => { void query.refetch() }}>
            {t('admin.templatesManager.retry')}
          </Button>
        </div>
      ) : query.isPending ? (
        <div className="grid gap-3 md:grid-cols-2">
          {Array.from({ length: 6 }, (_, index) => (
            <Skeleton key={index} className="h-24 rounded-card bg-[#e6d8ed]/70" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="cw-panel">
          <EmptyState
            title={t('admin.ordersManager.emptyTitle')}
            description={t('admin.ordersManager.emptyDescription')}
          />
        </div>
      ) : (
        <>
          <div className="aw-table-card hidden md:flex">
            <div className="aw-table-scroll">
              <table className="w-full min-w-[960px] text-start text-sm">
                <thead className="aw-table-head text-xs font-bold">
                  <tr>
                    <th className="w-[15%] px-4 py-3 text-start">{t('wizard.orderNumber')}</th>
                    <th className="w-[19%] px-4 py-3 text-start">{t('admin.customer')}</th>
                    <th className="w-[23%] px-4 py-3 text-start">{t('admin.ordersManager.eventAndTemplate')}</th>
                    <th className="w-[10%] px-3 py-3 text-start">{t('admin.status')}</th>
                    <th className="w-[9%] px-3 py-3 text-start">{t('admin.payment')}</th>
                    <th className="w-[10%] px-3 py-3 text-start">{t('admin.total')}</th>
                    <th className="w-[14%] px-4 py-3 text-start">{t('admin.actions')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#241230]/10">
                  {items.map((order) => {
                    const rowBusy = busyId === order.id
                    const templateName = isArabic ? order.templateNameAr : order.templateNameEn
                    return (
                      <tr key={order.id} className="transition-colors hover:bg-[#d8c6e3]/65">
                        <td className="px-4 py-3 align-middle">
                          <span className="inline-block rounded-md border border-[#241230]/12 bg-[#e6d8ed] px-2 py-0.5 text-xs font-bold text-[#241230]" dir="ltr">
                            {order.orderNumber}
                          </span>
                          <p className="mt-1 text-[0.72rem] text-[#594362]">{formatCreatedDate(order.createdAt)}</p>
                        </td>
                        <td className="px-4 py-3 align-middle">
                          <p className="font-bold text-[#241230]">{order.contact.fullName}</p>
                          <p className="mt-1 flex items-center gap-1.5 text-xs text-[#594362]">
                            <Phone size={12} className="shrink-0 opacity-75" />
                            <span className="inline-block" dir="ltr">{order.contact.phone}</span>
                          </p>
                          <p className="mt-0.5 flex items-center gap-1.5 text-[0.72rem] text-[#594362]/90">
                            <Mail size={12} className="shrink-0 opacity-75" />
                            <span className="inline-block max-w-[190px] truncate" dir="ltr">{order.contact.email}</span>
                          </p>
                        </td>
                        <td className="px-4 py-3 align-middle">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="font-bold text-[#241230]">{order.eventDetails.hostNames}</p>
                            <Badge tone="plum">{t(`occasions.${order.occasionId}`, { defaultValue: order.occasionId })}</Badge>
                          </div>
                          <p className="mt-1 text-xs text-[#594362]">
                            {templateName} · {order.eventDetails.venue}
                          </p>
                          <p className="mt-0.5 flex items-center gap-1.5 text-[0.72rem] text-[#594362]/90">
                            <Calendar size={12} className="shrink-0 opacity-75" />
                            <span className="inline-block" dir="ltr">{order.eventDetails.date} · {order.eventDetails.time}</span>
                          </p>
                        </td>
                        <td className="px-3 py-3 align-middle whitespace-nowrap">
                          <AdminStatusBadge status={order.status} />
                        </td>
                        <td className="px-3 py-3 align-middle whitespace-nowrap">
                          <AdminStatusBadge status={order.paymentStatus} />
                        </td>
                        <td className="px-3 py-3 align-middle whitespace-nowrap">
                          <p className="font-bold text-[#241230]">
                            <span className="inline-block" dir="ltr">{formatMoney(order.total, i18n.language)}</span>
                          </p>
                          <p className="mt-0.5 text-[0.72rem] text-[#594362]">
                            {t('admin.due')}: <span className="inline-block" dir="ltr">{formatMoney(order.dueAmount, i18n.language)}</span>
                          </p>
                        </td>
                        <td className="px-4 py-3 align-middle whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            {canStartWork(order.status) && (
                              <button
                                type="button"
                                disabled={rowBusy}
                                onClick={() => {
                                  void handleQuickStatus(
                                    order,
                                    'in_progress',
                                    t('admin.ordersManager.startWorkNote'),
                                    t('admin.ordersManager.movedToInProgress'),
                                  )
                                }}
                                className="inline-flex min-h-8 items-center gap-1 rounded-pill border border-[#b9985e]/60 bg-[#241230] px-2.5 py-1 text-xs font-bold text-[#fceac7] transition hover:bg-[#41274f]"
                              >
                                <Play size={12} />
                                <span>{t('admin.ordersManager.startWork')}</span>
                              </button>
                            )}
                            {canMarkCompleted(order.status) && (
                              <button
                                type="button"
                                disabled={rowBusy}
                                onClick={() => {
                                  void handleQuickStatus(
                                    order,
                                    'completed',
                                    t('admin.ordersManager.completedNote'),
                                    t('admin.ordersManager.markedCompleted'),
                                  )
                                }}
                                className="inline-flex min-h-8 items-center gap-1 rounded-pill border border-[#73985f]/50 bg-[#e6efdf] px-2.5 py-1 text-xs font-bold text-[#2e4a24] transition hover:bg-[#d8e8cd]"
                              >
                                <CheckCircle2 size={12} />
                                <span>{t('admin.ordersManager.markCompleted')}</span>
                              </button>
                            )}
                            {order.customerId && (
                              <Link
                                to={`/admin/customers?customer=${encodeURIComponent(order.customerId)}`}
                                title={t('admin.ordersManager.customerAccount')}
                                aria-label={t('admin.ordersManager.customerAccount')}
                                className="grid size-8 place-items-center rounded-full border border-[#b9985e]/55 bg-[#fceac7]/85 text-[#241230] transition hover:bg-[#f4d9a4]"
                              >
                                <UserCheck size={14} />
                              </Link>
                            )}
                            <button
                              type="button"
                              disabled={rowBusy}
                              onClick={() => {
                                setModalError(null)
                                setSelected(order)
                              }}
                              title={t('admin.view')}
                              aria-label={t('admin.view')}
                              className="grid size-8 place-items-center rounded-full border border-[#241230]/15 bg-[#d8c6e3] text-[#241230] transition hover:border-[#241230]"
                            >
                              <Eye size={14} />
                            </button>
                            <button
                              type="button"
                              disabled={rowBusy}
                              onClick={() => { void handleDeleteOrder(order) }}
                              title={t('admin.delete')}
                              aria-label={t('admin.delete')}
                              className="grid size-8 place-items-center rounded-full border border-[#b95670]/35 bg-[#f7dfe5]/75 text-[#8f2d49] transition hover:bg-[#f7dfe5]"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            {(query.data?.totalPages ?? 1) > 1 && (
              <div className="aw-table-footer">
                <AdminPagination
                  page={query.data?.page ?? page}
                  totalPages={query.data?.totalPages ?? 1}
                  onPageChange={(nextPage) => setPage(nextPage)}
                />
              </div>
            )}
          </div>

          <div className="grid gap-3 md:hidden">
            {items.map((order) => {
              const rowBusy = busyId === order.id
              const templateName = isArabic ? order.templateNameAr : order.templateNameEn
              return (
                <article key={order.id} className="aw-template-card">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="inline-block rounded-md bg-[#e6d8ed] px-2 py-0.5 text-xs font-bold text-[#8f6a35]" dir="ltr">
                        {order.orderNumber}
                      </span>
                      <h3 className="mt-1 text-base font-bold text-[#241230]">{order.contact.fullName}</h3>
                      <p className="text-xs text-[#594362]">
                        <span className="inline-block" dir="ltr">{order.contact.phone}</span>
                      </p>
                    </div>
                    <AdminStatusBadge status={order.status} />
                  </div>
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                    <Badge tone="plum">{t(`occasions.${order.occasionId}`, { defaultValue: order.occasionId })}</Badge>
                    <AdminStatusBadge status={order.paymentStatus} />
                  </div>
                  <p className="mt-2 text-xs font-semibold text-[#241230]">
                    {order.eventDetails.hostNames} · {templateName}
                  </p>
                  <p className="mt-0.5 text-xs text-[#594362]">
                    <span className="inline-block" dir="ltr">{order.eventDetails.date}</span> · {order.eventDetails.venue}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#241230]/10 pt-3">
                    <strong className="text-sm text-[#241230]">
                      <span className="inline-block" dir="ltr">{formatMoney(order.total, i18n.language)}</span>
                    </strong>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {canStartWork(order.status) && (
                        <button
                          type="button"
                          disabled={rowBusy}
                          onClick={() => {
                            void handleQuickStatus(
                              order,
                              'in_progress',
                              t('admin.ordersManager.startWorkNote'),
                              t('admin.ordersManager.movedToInProgress'),
                            )
                          }}
                          className="inline-flex min-h-9 items-center gap-1 rounded-pill border border-[#b9985e]/60 bg-[#241230] px-3 text-xs font-bold text-[#fceac7]"
                        >
                          <Play size={13} />
                          <span>{t('admin.ordersManager.startWork')}</span>
                        </button>
                      )}
                      {canMarkCompleted(order.status) && (
                        <button
                          type="button"
                          disabled={rowBusy}
                          onClick={() => {
                            void handleQuickStatus(
                              order,
                              'completed',
                              t('admin.ordersManager.completedNote'),
                              t('admin.ordersManager.markedCompleted'),
                            )
                          }}
                          className="inline-flex min-h-9 items-center gap-1 rounded-pill border border-[#73985f]/50 bg-[#e6efdf] px-3 text-xs font-bold text-[#2e4a24]"
                        >
                          <CheckCircle2 size={13} />
                          <span>{t('admin.ordersManager.markCompleted')}</span>
                        </button>
                      )}
                      {order.customerId && (
                        <Link
                          to={`/admin/customers?customer=${encodeURIComponent(order.customerId)}`}
                          aria-label={t('admin.ordersManager.customerAccount')}
                          className="grid size-9 place-items-center rounded-full border border-[#b9985e]/55 bg-[#fceac7]/85 text-[#241230]"
                        >
                          <UserCheck size={14} />
                        </Link>
                      )}
                      <button
                        type="button"
                        disabled={rowBusy}
                        onClick={() => {
                          setModalError(null)
                          setSelected(order)
                        }}
                        aria-label={t('admin.view')}
                        className="grid size-9 place-items-center rounded-full border border-[#241230]/20 bg-[#d8c6e3] text-[#241230]"
                      >
                        <Eye size={14} />
                      </button>
                      <button
                        type="button"
                        disabled={rowBusy}
                        onClick={() => { void handleDeleteOrder(order) }}
                        aria-label={t('admin.delete')}
                        className="grid size-9 place-items-center rounded-full border border-[#b95670]/35 bg-[#f7dfe5] text-[#8f2d49]"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>

          <div className="md:hidden">
            <AdminPagination
              page={query.data?.page ?? page}
              totalPages={query.data?.totalPages ?? 1}
              onPageChange={(nextPage) => setPage(nextPage)}
            />
          </div>
        </>
      )}

      {toast && (
        <div className="fixed bottom-5 end-5 z-40">
          <Toast tone={toast.tone} title={toast.message} onClose={() => setToast(null)} />
        </div>
      )}

      {selected && (
        <OrderDetailsModal
          key={`${selected.id}-${selected.updatedAt}`}
          order={selected}
          saving={saving}
          errorMessage={modalError}
          onClose={() => {
            if (saving) return
            setSelected(null)
            setModalError(null)
          }}
          onSave={handleSaveOrder}
        />
      )}
    </div>
  )
}
