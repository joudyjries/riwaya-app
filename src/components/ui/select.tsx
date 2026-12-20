import { forwardRef, type SelectHTMLAttributes } from 'react'
import { ChevronDown } from 'lucide-react'

import { cn } from '@/lib/cn'

export interface SelectOption {
  label: string
  value: string
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string
  options: SelectOption[]
  hint?: string
  error?: string
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { className, id, label, options, hint, error, ...props },
  ref,
) {
  const fieldId = id ?? props.name
  const message = error ?? hint

  return (
    <label className="block" htmlFor={fieldId}>
      {label && <span className="mb-2 block text-sm font-semibold text-heading">{label}</span>}
      <span className="relative block">
        <select ref={ref} id={fieldId} className={cn('field appearance-none pe-10', className)} aria-invalid={Boolean(error)} {...props}>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown aria-hidden="true" className="pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 text-muted" size={16} />
      </span>
      {message && <span className={cn('mt-2 block text-xs', error ? 'text-danger' : 'text-muted')}>{message}</span>}
    </label>
  )
})
