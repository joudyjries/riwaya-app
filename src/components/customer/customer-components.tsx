import { Children, cloneElement, isValidElement, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/cn'
import { PageHeading } from './workspace-ui'

/** Compatibility components for the preserved orders and payments workflows. */
export function CustomerPageHeader({ title, description, actions }: { title: string; description: string; actions?: ReactNode }) {
  return <PageHeading title={title} description={description} actions={actions} />
}
export function CustomerStatusBadge({ status }: { status: string }) {
  const { t } = useTranslation()
  return <span className={`cw-status cw-status--${status}`}><span aria-hidden="true" />{t(`customer.statuses.${status}`, { defaultValue: status.replaceAll('_', ' ') })}</span>
}
export function CustomerTable({ headers, children }: { headers: string[]; children: ReactNode }) {
  const rows = Children.map(children, (row) => {
    if (!isValidElement<{ children?: ReactNode }>(row)) return row
    return cloneElement(row, { children: Children.map(row.props.children, (cell, index) => isValidElement<{ label?: string }>(cell) ? cloneElement(cell, { label: headers[index] }) : cell) })
  })
  return <div className="cw-panel cw-table-shell"><table className="cw-responsive-table"><thead><tr>{headers.map((header) => <th key={header} scope="col">{header}</th>)}</tr></thead><tbody>{rows}</tbody></table></div>
}
export function CustomerTableCell({ children, muted = false, className, label }: { children: ReactNode; muted?: boolean; className?: string; label?: string }) {
  return <td className={cn('px-4 py-4 align-middle', muted ? 'text-xs text-brand-primary/70' : 'text-brand-dark', className)}>{label && <span className="cw-cell-label">{label}</span>}{children}</td>
}
