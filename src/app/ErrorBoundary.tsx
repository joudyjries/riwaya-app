import { Component, type ErrorInfo, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

interface ErrorBoundaryProps {
  children: ReactNode
}

interface ErrorBoundaryState {
  hasError: boolean
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true }
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('RIWAYA application error', error, errorInfo)
  }

  render() {
    if (this.state.hasError) {
      return <ErrorFallback />
    }

    return this.props.children
  }
}

function ErrorFallback() {
  const { t } = useTranslation()

  return (
    <main className="min-h-screen bg-canvas px-6 py-24 text-center text-heading">
      <div className="mx-auto max-w-lg rounded-card border border-brand-champagne/60 bg-surface p-10 shadow-card">
        <p className="eyebrow">RIWAYA / ERROR</p>
        <h1 className="mt-4 font-display text-4xl text-content">{t('errors.genericTitle')}</h1>
        <p className="mt-4 text-muted">{t('errors.genericDescription')}</p>
        <button className="button button-primary mt-8" type="button" onClick={() => window.location.reload()}>
          {t('errors.refresh')}
        </button>
      </div>
    </main>
  )
}
