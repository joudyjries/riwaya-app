import { forwardRef, type TextareaHTMLAttributes } from 'react'

import { cn } from '@/lib/cn'

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string
  hint?: string
  error?: string
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { className, id, label, hint, error, ...props },
  ref,
) {
  const fieldId = id ?? props.name
  const message = error ?? hint

  return (
    <label className="block" htmlFor={fieldId}>
      {label && <span className="mb-2 block text-sm font-semibold text-heading">{label}</span>}
      <textarea
        ref={ref}
        id={fieldId}
        className={cn('field min-h-32 resize-y', className)}
        aria-invalid={Boolean(error)}
        {...props}
      />
      {message && <span className={cn('mt-2 block text-xs', error ? 'text-danger' : 'text-muted')}>{message}</span>}
    </label>
  )
})
