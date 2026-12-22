import { useEffect, useLayoutEffect, useState } from 'react'
import { Outlet, ScrollRestoration, useLocation } from 'react-router'
import { useTranslation } from 'react-i18next'

import { ErrorBoundary } from '@/app/ErrorBoundary'
import { MobileCta, SiteFooter, SiteNavbar, WhatsAppButton } from '@/components/shared'

function FloatingActions({ home }: { home: boolean }) {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const selector = home ? '#home-hero, #featured-templates, #invitation-experience, #home-features, #home-journey, #site-footer' : '#site-footer'
    const inView = new Set<Element>()
    const observed = new Set<Element>()
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!observed.has(entry.target)) return
        if (entry.isIntersecting) inView.add(entry.target)
        else inView.delete(entry.target)
      })
      setVisible(inView.size === 0)
    }, { rootMargin: '-1px 0px 0px' })
    const observeSections = () => {
      let changed = false
      let added = false
      observed.forEach((section) => {
        if (!section.isConnected) {
          observer.unobserve(section)
          observed.delete(section)
          inView.delete(section)
          changed = true
        }
      })
      document.querySelectorAll(selector).forEach((section) => {
        if (observed.has(section)) return
        observed.add(section)
        observer.observe(section)
        changed = true
        added = true
      })
      if (changed) setVisible(added ? false : inView.size === 0)
    }
    observeSections()
    const mutation = new MutationObserver(observeSections)
    mutation.observe(document.getElementById('main-content')?.parentElement ?? document.body, { childList: true, subtree: true })
    return () => {
      mutation.disconnect()
      observer.disconnect()
    }
  }, [home])

  if (!visible) return null
  return <MobileCta />
}

export function PublicLayout() {
  const { t } = useTranslation()
  const location = useLocation()
  const home = location.pathname === '/'
  const creatingInvitation = location.pathname.startsWith('/create-invitation')

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = 'riwaya'
    return () => { delete document.documentElement.dataset.theme }
  }, [])

  return (
    <div className="riwaya-site min-h-screen bg-canvas text-content" data-site-page={location.pathname.split('/')[1] || 'home'}>
      <a className="sr-only-focusable fixed start-4 top-4 z-[60] rounded-md bg-brand-gold px-4 py-2 text-sm font-bold text-brand-dark" href="#main-content">
        {t('common.skipToContent')}
      </a>
      <SiteNavbar />
      <main id="main-content">
        <div key={location.pathname} className={home || creatingInvitation ? 'site-page' : 'site-page page-transition'}>
          <ErrorBoundary>
            <Outlet />
          </ErrorBoundary>
        </div>
      </main>
      <SiteFooter />
      <FloatingActions key={location.pathname} home={home} />
      <WhatsAppButton />
      <ScrollRestoration />
    </div>
  )
}
