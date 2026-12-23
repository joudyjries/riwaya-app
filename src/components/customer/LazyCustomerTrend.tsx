import { lazy, Suspense } from 'react'
import type { ComponentProps } from 'react'
const CustomerTrend = lazy(() => import('./CustomerTrend'))
export function LazyCustomerTrend(props: ComponentProps<typeof CustomerTrend>) {
  return <Suspense fallback={<div className="cw-skeleton" style={{ height: props.compact ? 130 : 180 }} />}><CustomerTrend {...props} /></Suspense>
}
