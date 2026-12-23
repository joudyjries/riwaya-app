import { useState, type FormEvent } from 'react'
import { useInvitationDataStore } from '@/stores/invitation-data.store'
import { calculateCapacity } from '@/features/customer/customer-domain'
import { saveCapacityPreferences } from '@/services/customer-dashboard.gateway'
import { useCustomerAction, useCustomerWorkspace, useDashboardTranslation } from '@/features/customer/use-customer-workspace'

export function AttendanceCalculator({ expected }: { expected: number }) {
  const { customerId, invitationId } = useCustomerWorkspace(), { t, number } = useDashboardTranslation(), run = useCustomerAction()
  const settings = useInvitationDataStore((state) => invitationId ? state.data.preferences[invitationId] : undefined)
  const [capacity, setCapacity] = useState(settings?.capacity?.toString() ?? '')
  const [perTable, setPerTable] = useState(settings?.seatsPerTable?.toString() ?? '')
  const [reserve, setReserve] = useState(settings?.reserve.toString() ?? '0')
  const numeric = { capacity: capacity === '' ? null : Number(capacity), seatsPerTable: perTable === '' ? null : Number(perTable), reserve: reserve === '' ? 0 : Number(reserve) }
  let calculated: ReturnType<typeof calculateCapacity> | undefined
  try { calculated = calculateCapacity(expected, numeric.capacity, numeric.seatsPerTable, numeric.reserve) } catch { /* Validation stays inline until corrected. */ }
  const submit = (event: FormEvent) => { event.preventDefault(); if (invitationId && calculated) void run(() => saveCapacityPreferences(customerId, invitationId, numeric)) }
  return <form className="cw-form" onSubmit={submit}><div className="cw-form-grid"><label>{t('p2.capacity')}<input type="number" lang="en-GB" dir="ltr" min="0" max="1000000" step="1" inputMode="numeric" value={capacity} placeholder={t('p2.optional')} onChange={(event) => setCapacity(event.target.value)} /></label><label>{t('p2.perTable')}<input type="number" lang="en-GB" dir="ltr" min="1" max="1000" step="1" inputMode="numeric" value={perTable} placeholder={t('p2.optional')} onChange={(event) => setPerTable(event.target.value)} /></label></div><label>{t('p2.reserve')}<input type="number" lang="en-GB" dir="ltr" min="0" max="100000" step="1" inputMode="numeric" value={reserve} onChange={(event) => setReserve(event.target.value)} /></label>{calculated ? <><div className="cw-calculator-results">{[{ key: 'expected', value: expected }, { key: 'p2.requiredTables', value: calculated.requiredTables }, { key: 'p2.available', value: calculated.available }, { key: 'p2.exceeds', value: calculated.exceeds }, { key: 'p2.withReserve', value: calculated.tablesWithReserve }].map((item) => item.value !== null && <div key={item.key}><span>{t(item.key)}</span><strong className="cw-number">{number(item.value)}</strong></div>)}{calculated.utilization !== null && <div><span>{t('p2.utilization')}</span><strong>{number(calculated.utilization / 100, { style: 'percent', maximumFractionDigits: 1 })}</strong></div>}</div>{calculated.exceeds > 0 && <p className="cw-inline-warning" role="status">{t('p2.capacityWarning')} {number(calculated.exceeds)}</p>}{numeric.reserve > 0 && <p className="cw-note">{t('p2.reserveNote')} {calculated.reserveExceeds > 0 && `${t('p2.exceeds')}: ${number(calculated.reserveExceeds)}`}</p>}</> : <p className="cw-inline-warning" role="alert">{t('p2.invalidCapacity')}</p>}<button className="cw-button cw-button--gold" type="submit" disabled={!calculated}>{t('save')}</button></form>
}
