import { forwardRef, type InputHTMLAttributes } from 'react'

import { cn } from '@/lib/cn'

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  hint?: string
  error?: string
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { className, id, label, hint, error, ...props },
  ref,
) {
  const fieldId = id ?? props.name
  const message = error ?? hint

  return (
    <label className="block" htmlFor={fieldId}>
      {label && <span className="mb-2 block text-sm font-semibold text-heading">{label}</span>}
      <input
        ref={ref}
        id={fieldId}
        className={cn('field', className)}
        aria-invalid={Boolean(error)}
        aria-describedby={message ? `${fieldId}-message` : undefined}
        {...props}
      />
      {message && (
        <span id={`${fieldId}-message`} className={cn('mt-2 block text-xs', error ? 'text-danger' : 'text-muted')}>
          {message}
        </span>
      )}
    </label>
  )
})
