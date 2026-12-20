import { LoaderCircle } from 'lucide-react'

interface LoadingProps {
  label: string
}

export function Loading({ label }: LoadingProps) {
  return (
    <div className="flex min-h-56 items-center justify-center gap-3 text-sm text-muted" role="status" aria-live="polite">
      <LoaderCircle aria-hidden="true" className="animate-spin text-brand-gold" size={20} />
      <span>{label}</span>
    </div>
  )
}
