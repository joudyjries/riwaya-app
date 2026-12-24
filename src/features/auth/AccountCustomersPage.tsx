import { useMemo, useState, type FormEvent } from 'react'
import {
  CheckCircle2,
  Clock3,
  Eye,
  KeyRound,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  UsersRound,
} from 'lucide-react'
import { useSearchParams } from 'react-router'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'

import { SeoMeta } from '@/components/shared'
import { Badge, Button, EmptyState, Select, Skeleton, Toast } from '@/components/ui'
import { authApi, type CustomerAccountInput } from './auth-api'
import { authKey } from './auth-hooks'
import { AuthError, PasswordInput } from './auth-ui'
import { AccountDialog } from './AccountDialog'
import { ApiClientError } from '@/services/api/client'
import { copyText } from '@/features/customer/exports/download'
import type { AccountStatus } from '../../../packages/shared/src/auth'

const empty: CustomerAccountInput = { displayName: '', email: '', phone: '', language: 'ar', city: '', internalNotes: '' }

const actions = {
  'activation-link': 'activationLink',
  'reset-link': 'resetLink',
  suspend: 'suspend',
  disable: 'disable',
  reactivate: 'reactivate',
  'revoke-sessions': 'logoutAll',
} as const

type Action = keyof typeof actions
type SheetMode = 'create' | 'details' | 'edit' | 'action' | 'link' | 'recovery' | null

function statusBadgeClass(status: AccountStatus): string {
  switch (status) {
    case 'active':
      return 'border-[#73985f]/50 bg-[#e6efdf] text-[#2e4a24]'
    case 'pending_activation':
      return 'border-[#b58a43]/50 bg-[#fbedd5] text-[#6d4e18]'
    case 'suspended':
    case 'disabled':
    default:
      return 'border-[#b95670]/45 bg-[#f7dfe5] text-[#7d233d]'
  }
}

export default function AccountCustomersPage() {
  const { t, i18n } = useTranslation('accountAuth')
  const { t: tCommon } = useTranslation()
  const client = useQueryClient()
  const [searchParams, setSearchParams] = useSearchParams()
  const initialCustomerId = searchParams.get('customer') ?? ''

  const query = useQuery({ queryKey: ['account-admin', 'customers'], queryFn: authApi.customers, retry: false })
  const recovery = useQuery({ queryKey: ['account-admin', 'recovery'], queryFn: authApi.recoveryRequests, retry: false })

  const [selectedId, setSelectedId] = useState(initialCustomerId)
  const [sheet, setSheet] = useState<SheetMode>(initialCustomerId ? 'details' : null)
  const [form, setForm] = useState(empty)
  const [action, setAction] = useState<Action>('activation-link')
  const [error, setError] = useState<unknown>()
  const [busy, setBusy] = useState(false)
  const [password, setPassword] = useState('')
  const [needPassword, setNeedPassword] = useState(false)
  const [link, setLink] = useState('')
  const [toast, setToast] = useState<{ tone: 'success' | 'warning'; message: string } | null>(null)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<AccountStatus | ''>('')
  const [languageFilter, setLanguageFilter] = useState<'ar' | 'en' | ''>('')
  const [reason, setReason] = useState('')
  const [verificationNote, setVerificationNote] = useState('')
  const [verifiedContact, setVerifiedContact] = useState('')
  const [verifiedChannel, setVerifiedChannel] = useState<'email' | 'phone'>('email')
  const [recoveryId, setRecoveryId] = useState('')

  const details = useQuery({
    queryKey: ['account-admin', 'customer', selectedId],
    queryFn: () => authApi.customer(selectedId),
    enabled: Boolean(selectedId),
    retry: false,
  })

  const allCustomers = useMemo(() => query.data ?? [], [query.data])
  const recoveryList = useMemo(() => recovery.data ?? [], [recovery.data])
  const pendingRecoveryCount = useMemo(() => recoveryList.filter((item) => item.status === 'pending').length, [recoveryList])

  const summary = useMemo(() => {
    let active = 0
    let pendingActivation = 0
    let restricted = 0
    for (const entry of allCustomers) {
      if (entry.user.status === 'active') active += 1
      else if (entry.user.status === 'pending_activation') pendingActivation += 1
      else restricted += 1
    }
    return { total: allCustomers.length, active, pendingActivation, restricted }
  }, [allCustomers])

  const items = useMemo(() => {
    const needle = search.trim().toLocaleLowerCase()
    return allCustomers.filter(({ user, internalNotes }) => {
      if (statusFilter && user.status !== statusFilter) return false
      if (languageFilter && user.language !== languageFilter) return false
      if (!needle) return true
      return [user.displayName, user.email, user.phone, user.city, internalNotes].some((value) =>
        value?.toLocaleLowerCase().includes(needle),
      )
    })
  }, [allCustomers, languageFilter, search, statusFilter])

  const formatDate = (value: string | null | undefined) => {
    if (!value) return '—'
    const timestamp = Date.parse(value)
    if (Number.isNaN(timestamp)) return value
    return new Date(timestamp).toLocaleString(i18n.language.startsWith('ar') ? 'ar-SY' : 'en-GB')
  }

  const formatShortDate = (value: string | null | undefined) => {
    if (!value) return '—'
    const timestamp = Date.parse(value)
    if (Number.isNaN(timestamp)) return value
    return new Date(timestamp).toLocaleDateString(i18n.language.startsWith('ar') ? 'ar-SY' : 'en-GB')
  }

  const close = () => {
    if (busy) return
    setSheet(null)
    setPassword('')
    setLink('')
    setError(undefined)
    if (searchParams.has('customer')) {
      const next = new URLSearchParams(searchParams)
      next.delete('customer')
      setSearchParams(next, { replace: true })
    }
  }

  const openDetails = (customerId: string) => {
    setSelectedId(customerId)
    setSheet('details')
    setError(undefined)
    setNeedPassword(false)
  }

  const openEditForRow = (entry: (typeof allCustomers)[number]) => {
    const { user, internalNotes } = entry
    if (!user.customerId) return
    setSelectedId(user.customerId)
    setForm({
      displayName: user.displayName,
      email: user.email ?? '',
      phone: user.phone ?? '',
      language: user.language,
      city: user.city,
      internalNotes,
    })
    setSheet('edit')
    setError(undefined)
    setNeedPassword(false)
  }

  const openActivationForRow = (customerId: string) => {
    setSelectedId(customerId)
    setAction('activation-link')
    setSheet('action')
    setError(undefined)
    setReason('')
    setVerificationNote('')
    setRecoveryId('')
    setNeedPassword(false)
  }

  const openAction = (next: Action) => {
    setAction(next)
    setSheet('action')
    setError(undefined)
    setReason('')
    setVerificationNote('')
    setRecoveryId('')
    setVerifiedChannel(details.data?.user.email ? 'email' : 'phone')
    setVerifiedContact(details.data?.user.email ?? details.data?.user.phone ?? '')
  }

  const perform = async (operation: () => Promise<{ link?: string; customer?: unknown }>) => {
    setBusy(true)
    setError(undefined)
    try {
      if (password) {
        const result = await authApi.reauthenticate(password)
        client.setQueryData(authKey, result)
        setPassword('')
        setNeedPassword(false)
      }
      const result = await operation()
      await client.invalidateQueries({ queryKey: ['account-admin'] })
      if (result.link) {
        setLink(result.link)
        setSheet('link')
      } else {
        setSheet(null)
        setToast({ tone: 'success', message: t('success') })
      }
    } catch (failure) {
      setError(failure)
      if (failure instanceof ApiClientError && failure.code === 'RECENT_AUTH_REQUIRED') setNeedPassword(true)
      if (failure instanceof ApiClientError && failure.status === 401) void client.invalidateQueries({ queryKey: authKey })
    } finally {
      setBusy(false)
    }
  }

  const save = (event: FormEvent) => {
    event.preventDefault()
    void perform(() => (sheet === 'create' ? authApi.createCustomer(form) : authApi.updateCustomer(selectedId, form)))
  }

  const applyAction = (event: FormEvent) => {
    event.preventDefault()
    void perform(() =>
      authApi.customerAction(
        selectedId,
        action,
        action === 'reset-link'
          ? { verificationNote, verifiedContact, verifiedChannel, recoveryRequestId: recoveryId || undefined }
          : action === 'activation-link'
            ? {}
            : { reason },
      ),
    )
  }

  const editFromDetails = () => {
    if (!details.data) return
    const { user, internalNotes } = details.data
    setForm({
      displayName: user.displayName,
      email: user.email ?? '',
      phone: user.phone ?? '',
      language: user.language,
      city: user.city,
      internalNotes,
    })
    setSheet('edit')
    setError(undefined)
  }

  const reauth = needPassword && (
    <PasswordInput
      id="admin-reauth"
      label={t('sensitiveConfirm')}
      autoComplete="current-password"
      value={password}
      onChange={(event) => setPassword(event.target.value)}
      required
    />
  )

  const dialogTitle =
    sheet === 'create'
      ? t('createCustomer')
      : sheet === 'edit'
        ? t('edit')
        : sheet === 'action'
          ? t(actions[action])
          : sheet === 'link'
            ? t('linkTitle')
            : sheet === 'recovery'
              ? t('recoveryRequests')
              : t('customerDetails')

  const statusOptions = useMemo(
    () => [
      { value: '', label: tCommon('admin.allStatuses') },
      { value: 'active', label: t('status.active') },
      { value: 'pending_activation', label: t('status.pending_activation') },
      { value: 'suspended', label: t('status.suspended') },
      { value: 'disabled', label: t('status.disabled') },
    ],
    [t, tCommon],
  )

  const languageOptions = useMemo(
    () => [
      { value: '', label: t('language') },
      { value: 'ar', label: tCommon('common.arabic') },
      { value: 'en', label: tCommon('common.english') },
    ],
    [t, tCommon],
  )

  return (
    <div className="aw-templates-page">
      <SeoMeta title={t('customers')} description={t('realAccount')} />

      <div className="aw-top-strip">
        <div className="aw-top-title">
          <h1>{t('customers')}</h1>
        </div>

        <div className="aw-kpi-strip">
          <div className="aw-kpi-chip aw-kpi-chip--featured">
            <span className="aw-kpi-chip-meta">
              <span className="aw-kpi-chip-icon"><UsersRound size={11} /></span>
              <span>{tCommon('admin.customers')}</span>
            </span>
            <strong className="cw-number">{summary.total}</strong>
          </div>
          <div className="aw-kpi-chip" data-tone="success">
            <span className="aw-kpi-chip-meta">
              <span className="aw-kpi-chip-icon"><CheckCircle2 size={11} /></span>
              <span>{t('status.active')}</span>
            </span>
            <strong className="cw-number">{summary.active}</strong>
          </div>
          <div className="aw-kpi-chip">
            <span className="aw-kpi-chip-meta">
              <span className="aw-kpi-chip-icon"><Clock3 size={11} /></span>
              <span>{t('status.pending_activation')}</span>
            </span>
            <strong className="cw-number">{summary.pendingActivation}</strong>
          </div>
          <div className="aw-kpi-chip">
            <span className="aw-kpi-chip-meta">
              <span className="aw-kpi-chip-icon"><ShieldAlert size={11} /></span>
              <span>{t('status.suspended')}</span>
            </span>
            <strong className="cw-number">{summary.restricted}</strong>
          </div>
        </div>

        <div className="aw-top-actions">
          <button
            type="button"
            className="cw-button cw-button--outline"
            onClick={() => {
              setSheet('recovery')
              setError(undefined)
            }}
          >
            <ShieldAlert size={13} />
            <span>{t('recoveryRequests')}</span>
            {pendingRecoveryCount > 0 && (
              <span className="rounded-full bg-[#241230] px-1.5 py-0.5 text-[0.65rem] font-bold text-[#fceac7]">
                {pendingRecoveryCount}
              </span>
            )}
          </button>
          <button
            type="button"
            className="cw-button cw-button--outline"
            onClick={() => {
              void query.refetch()
              void recovery.refetch()
            }}
          >
            <RefreshCw size={13} />
            <span>{tCommon('admin.ordersManager.refresh')}</span>
          </button>
          <button
            type="button"
            className="cw-button cw-button--gold"
            onClick={() => {
              setForm({ ...empty })
              setSheet('create')
              setError(undefined)
              setNeedPassword(false)
            }}
          >
            <Plus size={13} />
            <span>{t('createCustomer')}</span>
          </button>
        </div>
      </div>

      <div className="aw-filter-panel">
        <div className="aw-filter-row">
          <span className="aw-filter-count px-1.5">{tCommon('admin.resultCount', { count: items.length })}</span>
          <label className="aw-filter-search">
            <Search aria-hidden="true" size={14} />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t('identifier')}
              aria-label={t('identifier')}
              autoComplete="off"
            />
          </label>
          <div className="aw-filter-select">
            <Select
              aria-label={t('accountStatus')}
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value as AccountStatus | '')}
              options={statusOptions}
            />
          </div>
          <div className="aw-filter-select">
            <Select
              aria-label={t('language')}
              value={languageFilter}
              onChange={(event) => setLanguageFilter(event.target.value as 'ar' | 'en' | '')}
              options={languageOptions}
            />
          </div>
        </div>
      </div>

      {query.isError ? (
        <div className="cw-panel border-[#b95670]/45 bg-[#f7dfe5]/90 text-sm text-[#7d233d]" role="alert">
          <AuthError error={query.error} />
          <Button type="button" variant="outline" size="sm" className="mt-3" onClick={() => { void query.refetch() }}>
            {t('retry')}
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
            title={t('noCustomers')}
            description={t('realAccount')}
            action={
              <Button
                type="button"
                variant="gold"
                onClick={() => {
                  setForm({ ...empty })
                  setSheet('create')
                  setError(undefined)
                  setNeedPassword(false)
                }}
              >
                {t('createCustomer')}
              </Button>
            }
          />
        </div>
      ) : (
        <>
          <div className="aw-table-card hidden md:flex">
            <div className="aw-table-scroll">
              <table className="w-full min-w-[920px] text-start text-sm">
                <thead className="aw-table-head text-xs font-bold">
                  <tr>
                    <th className="w-[24%] px-4 py-3 text-start">{tCommon('admin.customer')}</th>
                    <th className="w-[24%] px-4 py-3 text-start">{tCommon('admin.contact')}</th>
                    <th className="w-[13%] px-3 py-3 text-start">{t('accountStatus')}</th>
                    <th className="w-[9%] px-3 py-3 text-start">{t('language')}</th>
                    <th className="w-[14%] px-3 py-3 text-start">{t('lastLogin')}</th>
                    <th className="w-[16%] px-4 py-3 text-start">{tCommon('admin.actions')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#241230]/10">
                  {items.map((entry) => {
                    const { user, internalNotes } = entry
                    const customerId = user.customerId ?? ''
                    return (
                      <tr key={user.id} className="transition-colors hover:bg-[#d8c6e3]/65">
                        <td className="px-4 py-3 align-middle">
                          <p className="font-bold text-[#241230]">{user.displayName}</p>
                          {user.city && (
                            <p className="mt-0.5 flex items-center gap-1 text-xs text-[#594362]">
                              <MapPin size={12} className="shrink-0 opacity-75" />
                              <span>{user.city}</span>
                            </p>
                          )}
                          {internalNotes && (
                            <p className="mt-0.5 max-w-[260px] truncate text-[0.72rem] text-[#594362]/90">
                              {internalNotes}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3 align-middle">
                          {user.phone && (
                            <p className="flex items-center gap-1.5 text-xs font-semibold text-[#241230]">
                              <Phone size={12} className="shrink-0 opacity-75" />
                              <span className="inline-block" dir="ltr">{user.phone}</span>
                            </p>
                          )}
                          {user.email && (
                            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-[#594362]">
                              <Mail size={12} className="shrink-0 opacity-75" />
                              <span className="inline-block max-w-[220px] truncate" dir="ltr">{user.email}</span>
                            </p>
                          )}
                        </td>
                        <td className="px-3 py-3 align-middle whitespace-nowrap">
                          <span className={`inline-flex items-center rounded-pill border px-2.5 py-0.5 text-xs font-bold ${statusBadgeClass(user.status)}`}>
                            {t(`status.${user.status}`)}
                          </span>
                        </td>
                        <td className="px-3 py-3 align-middle whitespace-nowrap">
                          <Badge tone="plum">{user.language === 'ar' ? tCommon('common.arabic') : tCommon('common.english')}</Badge>
                        </td>
                        <td className="px-3 py-3 align-middle whitespace-nowrap">
                          <p className="text-xs font-semibold text-[#241230]">
                            <span className="inline-block" dir="ltr">{formatShortDate(user.lastLoginAt)}</span>
                          </p>
                          <p className="mt-0.5 text-[0.7rem] text-[#594362]">
                            {t('created')}: <span className="inline-block" dir="ltr">{formatShortDate(user.createdAt)}</span>
                          </p>
                        </td>
                        <td className="px-4 py-3 align-middle whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            {user.status === 'pending_activation' && customerId && (
                              <button
                                type="button"
                                onClick={() => openActivationForRow(customerId)}
                                className="inline-flex min-h-8 items-center gap-1 rounded-pill border border-[#b9985e]/60 bg-[#241230] px-2.5 py-1 text-xs font-bold text-[#fceac7] transition hover:bg-[#41274f]"
                              >
                                <KeyRound size={12} />
                                <span>{t('activationLink')}</span>
                              </button>
                            )}
                            {customerId && (
                              <button
                                type="button"
                                onClick={() => openDetails(customerId)}
                                title={t('view')}
                                aria-label={t('view')}
                                className="grid size-8 place-items-center rounded-full border border-[#241230]/15 bg-[#d8c6e3] text-[#241230] transition hover:border-[#241230]"
                              >
                                <Eye size={14} />
                              </button>
                            )}
                            {customerId && (
                              <button
                                type="button"
                                onClick={() => openEditForRow(entry)}
                                title={t('edit')}
                                aria-label={t('edit')}
                                className="grid size-8 place-items-center rounded-full border border-[#241230]/15 bg-[#d8c6e3] text-[#241230] transition hover:border-[#241230]"
                              >
                                <Pencil size={14} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="grid gap-3 md:hidden">
            {items.map((entry) => {
              const { user, internalNotes } = entry
              const customerId = user.customerId ?? ''
              return (
                <article key={user.id} className="aw-template-card">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-bold text-[#241230]">{user.displayName}</h3>
                      {user.phone && (
                        <p className="mt-0.5 text-xs text-[#594362]">
                          <span className="inline-block" dir="ltr">{user.phone}</span>
                        </p>
                      )}
                      {user.email && (
                        <p className="text-xs text-[#594362]">
                          <span className="inline-block break-all" dir="ltr">{user.email}</span>
                        </p>
                      )}
                    </div>
                    <span className={`inline-flex shrink-0 items-center rounded-pill border px-2.5 py-0.5 text-xs font-bold ${statusBadgeClass(user.status)}`}>
                      {t(`status.${user.status}`)}
                    </span>
                  </div>
                  {internalNotes && <p className="mt-2 text-xs text-[#594362]">{internalNotes}</p>}
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#241230]/10 pt-3">
                    <span className="text-[0.72rem] text-[#594362]">
                      {t('lastLogin')}: <span className="inline-block" dir="ltr">{formatShortDate(user.lastLoginAt)}</span>
                    </span>
                    <div className="flex items-center gap-1.5">
                      {user.status === 'pending_activation' && customerId && (
                        <button
                          type="button"
                          onClick={() => openActivationForRow(customerId)}
                          className="inline-flex min-h-9 items-center gap-1 rounded-pill border border-[#b9985e]/60 bg-[#241230] px-3 text-xs font-bold text-[#fceac7]"
                        >
                          <KeyRound size={13} />
                          <span>{t('activationLink')}</span>
                        </button>
                      )}
                      {customerId && (
                        <button
                          type="button"
                          onClick={() => openDetails(customerId)}
                          aria-label={t('view')}
                          className="grid size-9 place-items-center rounded-full border border-[#241230]/20 bg-[#d8c6e3] text-[#241230]"
                        >
                          <Eye size={14} />
                        </button>
                      )}
                      {customerId && (
                        <button
                          type="button"
                          onClick={() => openEditForRow(entry)}
                          aria-label={t('edit')}
                          className="grid size-9 place-items-center rounded-full border border-[#241230]/20 bg-[#d8c6e3] text-[#241230]"
                        >
                          <Pencil size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        </>
      )}

      {toast && (
        <div className="fixed bottom-5 end-5 z-40">
          <Toast tone={toast.tone} title={toast.message} onClose={() => setToast(null)} />
        </div>
      )}

      {sheet && (
        <AccountDialog title={dialogTitle} onClose={close}>
          {sheet === 'recovery' ? (
            <div className="space-y-3">
              <AuthError error={recovery.error} />
              {recoveryList.length > 0 ? (
                recoveryList.map((request) => (
                  <div className="ra-session" key={request.id}>
                    <strong dir="auto">{request.identifier}</strong>
                    <p>{formatDate(request.createdAt)} · {t(request.status)}</p>
                    <p>{t('chooseCustomer')}</p>
                  </div>
                ))
              ) : (
                <p className="ra-note">{t('noRecovery')}</p>
              )}
            </div>
          ) : sheet === 'create' || sheet === 'edit' ? (
            <form className="ra-form" onSubmit={save}>
              {[
                { key: 'displayName', type: 'text', required: true },
                { key: 'email', type: 'email', required: false },
                { key: 'phone', type: 'tel', required: false },
                { key: 'city', type: 'text', required: false },
              ].map((field) => (
                <label className="ra-field" key={field.key}>
                  {t(field.key)}
                  <input
                    type={field.type}
                    dir={field.key === 'phone' || field.key === 'email' ? 'ltr' : undefined}
                    value={form[field.key as 'displayName' | 'email' | 'phone' | 'city']}
                    required={field.required}
                    maxLength={field.key === 'displayName' ? 160 : field.key === 'city' ? 140 : field.key === 'phone' ? 40 : 254}
                    autoComplete={field.key === 'email' ? 'email' : field.key === 'phone' ? 'tel' : 'off'}
                    onChange={(event) => setForm({ ...form, [field.key]: event.target.value })}
                  />
                </label>
              ))}
              <label className="ra-field">
                {t('language')}
                <select value={form.language} onChange={(event) => setForm({ ...form, language: event.target.value as 'ar' | 'en' })}>
                  <option value="ar">العربية</option>
                  <option value="en">English</option>
                </select>
              </label>
              <label className="ra-field">
                {t('internalNotes')}
                <textarea value={form.internalNotes} maxLength={4000} onChange={(event) => setForm({ ...form, internalNotes: event.target.value })} />
              </label>
              {sheet === 'edit' && <p className="ra-note">{t('identifierChange')}</p>}
              {reauth}
              <AuthError error={error} />
              <button className="ra-button" type="submit" disabled={busy || !(form.email || form.phone)}>
                {t(busy ? 'waiting' : 'save')}
              </button>
            </form>
          ) : sheet === 'link' ? (
            <>
              <p className="ra-note">{t('oneTimeLink')}</p>
              <p className="ra-link-box" dir="ltr">{link}</p>
              <button
                className="ra-button"
                type="button"
                onClick={() => {
                  void copyText(link)
                    .then(() => setToast({ tone: 'success', message: t('linkCopied') }))
                    .catch(() => setToast({ tone: 'warning', message: t('copyError') }))
                }}
              >
                {t('copyLink')}
              </button>
            </>
          ) : sheet === 'action' ? (
            <form className="ra-form" onSubmit={applyAction}>
              <p className="ra-note">{t('confirmationHint')}</p>
              {action === 'reset-link' ? (
                <>
                  <p className="ra-note">{t('verificationHint')}</p>
                  <label className="ra-field">
                    {t('verifiedChannel')}
                    <select
                      value={verifiedChannel}
                      onChange={(event) => {
                        const channel = event.target.value as 'email' | 'phone'
                        setVerifiedChannel(channel)
                        setVerifiedContact(details.data?.user[channel] ?? '')
                      }}
                    >
                      <option value="email" disabled={!details.data?.user.email}>{t('email')}</option>
                      <option value="phone" disabled={!details.data?.user.phone}>{t('phone')}</option>
                    </select>
                  </label>
                  <label className="ra-field">
                    {t('verifiedContact')}
                    <input value={verifiedContact} required onChange={(event) => setVerifiedContact(event.target.value)} dir="ltr" />
                  </label>
                  <label className="ra-field">
                    {t('verificationNote')}
                    <textarea required minLength={10} maxLength={1000} value={verificationNote} onChange={(event) => setVerificationNote(event.target.value)} />
                  </label>
                  {recoveryList.some((request) => request.userId === details.data?.user.id && request.status === 'pending') && (
                    <label className="ra-field">
                      {t('recoveryRequests')}
                      <select value={recoveryId} onChange={(event) => setRecoveryId(event.target.value)}>
                        <option value="">—</option>
                        {recoveryList
                          .filter((request) => request.userId === details.data?.user.id && request.status === 'pending')
                          .map((request) => (
                            <option value={request.id} key={request.id}>{formatDate(request.createdAt)}</option>
                          ))}
                      </select>
                    </label>
                  )}
                </>
              ) : (
                action !== 'activation-link' && (
                  <label className="ra-field">
                    {t('reason')}
                    <textarea required minLength={3} maxLength={500} value={reason} onChange={(event) => setReason(event.target.value)} />
                  </label>
                )
              )}
              {reauth}
              <AuthError error={error} />
              <button className="ra-button" type="submit" disabled={busy}>
                {t(busy ? 'waiting' : 'confirm')}
              </button>
            </form>
          ) : details.isPending ? (
            <p>{t('waiting')}</p>
          ) : details.data ? (
            <>
              <dl className="ra-note">
                {[
                  { key: 'displayName', value: details.data.user.displayName },
                  { key: 'email', value: details.data.user.email },
                  { key: 'phone', value: details.data.user.phone },
                  { key: 'city', value: details.data.user.city },
                  { key: 'accountStatus', value: t(`status.${details.data.user.status}`) },
                  { key: 'lastLogin', value: formatDate(details.data.user.lastLoginAt) },
                  { key: 'internalNotes', value: details.data.internalNotes },
                ].map((field) => (
                  <div className="ra-session" key={field.key}>
                    <dt>{t(field.key)}</dt>
                    <dd dir="auto">{field.value || '—'}</dd>
                  </div>
                ))}
              </dl>
              <h3>{t('linkedInvitations')}</h3>
              {details.data.invitations.length ? (
                details.data.invitations.map((invitation) => (
                  <p key={invitation.id}>{invitation.title} · {invitation.status}</p>
                ))
              ) : (
                <p className="ra-note">{t('noInvitations')}</p>
              )}
              <div className="ra-actions">
                <button className="ra-button" type="button" onClick={editFromDetails}>{t('edit')}</button>
                {(Object.keys(actions) as Action[])
                  .filter((value) =>
                    value === 'activation-link'
                      ? details.data.user.status === 'pending_activation'
                      : value === 'reset-link'
                        ? details.data.user.status === 'active'
                        : value === 'reactivate'
                          ? ['suspended', 'disabled'].includes(details.data.user.status)
                          : true,
                  )
                  .map((value) => (
                    <button className="ra-button ra-button--outline" type="button" key={value} onClick={() => openAction(value)}>
                      {t(actions[value])}
                    </button>
                  ))}
              </div>
            </>
          ) : (
            <AuthError error={details.error} />
          )}
        </AccountDialog>
      )}
    </div>
  )
}
