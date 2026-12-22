import type { ComponentType } from 'react'
import { createBrowserRouter, type RouteObject } from 'react-router'

import { PublicLayout } from '@/layouts/PublicLayout'
import { RouteHydrateFallback } from './route-hydrate-fallback'

type PageModule = { default: ComponentType }

function lazyPage(loader: () => Promise<PageModule>): Pick<RouteObject, 'lazy'> {
  return {
    lazy: async () => {
      const module = await loader()
      return { Component: module.default }
    },
  }
}

export const appRouter = createBrowserRouter([
  {
    element: <PublicLayout />,
    HydrateFallback: RouteHydrateFallback,
    children: [
      { path: '/', ...lazyPage(() => import('@/pages/public/HomePage')) },
      { path: '/templates', ...lazyPage(() => import('@/pages/public/TemplatesPage')) },
      { path: '/templates/interactive', ...lazyPage(() => import('@/pages/public/InteractiveTemplatesPage')) },
      { path: '/templates/:slug/preview', ...lazyPage(() => import('@/pages/public/TemplatePreviewPage')) },
      { path: '/templates/:slug', ...lazyPage(() => import('@/pages/public/TemplateDetailPage')) },
      { path: '/create-invitation', ...lazyPage(() => import('@/pages/public/CreateInvitationPage')) },
      { path: '/how-it-works', ...lazyPage(() => import('@/pages/public/HowItWorksPage')) },
      { path: '/pricing', ...lazyPage(() => import('@/pages/public/PricingPage')) },
      { path: '/about', ...lazyPage(() => import('@/pages/public/AboutPage')) },
      { path: '/contact', ...lazyPage(() => import('@/pages/public/ContactPage')) },
      { path: '/faq', ...lazyPage(() => import('@/pages/public/FaqPage')) },
      { path: '/privacy', ...lazyPage(() => import('@/pages/public/PrivacyPage')) },
      { path: '/terms', ...lazyPage(() => import('@/pages/public/TermsPage')) },
      { path: '/login', ...lazyPage(() => import('@/pages/auth/LoginPage')) },
      { path: '/register', ...lazyPage(() => import('@/pages/auth/RegisterPage')) },
      { path: '*', ...lazyPage(() => import('@/pages/NotFoundPage')) },
    ],
  },
  {
    lazy: async () => ({ Component: (await import('@/layouts/AdminLayout')).AdminLayout }),
    HydrateFallback: RouteHydrateFallback,
    children: [
      { path: '/admin', ...lazyPage(() => import('@/pages/admin/AdminHomePage')) },
      { path: '/admin/dashboard', ...lazyPage(() => import('@/pages/admin/AdminDashboardPage')) },
      { path: '/admin/templates', ...lazyPage(() => import('@/pages/admin/AdminTemplatesPage')) },
      { path: '/admin/categories', ...lazyPage(() => import('@/pages/admin/AdminCategoriesPage')) },
      { path: '/admin/orders', ...lazyPage(() => import('@/pages/admin/AdminOrdersPage')) },
      { path: '/admin/invitations', ...lazyPage(() => import('@/pages/admin/AdminInvitationsPage')) },
      { path: '/admin/customers', ...lazyPage(() => import('@/pages/admin/AdminCustomersPage')) },
      { path: '/admin/guests', ...lazyPage(() => import('@/pages/admin/AdminGuestsPage')) },
      { path: '/admin/packages', ...lazyPage(() => import('@/pages/admin/AdminPackagesPage')) },
      { path: '/admin/payments', ...lazyPage(() => import('@/pages/admin/AdminPaymentsPage')) },
      { path: '/admin/coupons', ...lazyPage(() => import('@/pages/admin/AdminCouponsPage')) },
      { path: '/admin/content', ...lazyPage(() => import('@/pages/admin/AdminContentPage')) },
      { path: '/admin/media', ...lazyPage(() => import('@/pages/admin/AdminMediaPage')) },
      { path: '/admin/reports', ...lazyPage(() => import('@/pages/admin/AdminReportsPage')) },
      { path: '/admin/settings', ...lazyPage(() => import('@/pages/admin/AdminSettingsPage')) },
      { path: '/admin/*', ...lazyPage(() => import('@/pages/admin/AdminHomePage')) },
    ],
  },
  {
    lazy: async () => ({ Component: (await import('@/layouts/CustomerLayout')).CustomerLayout }),
    HydrateFallback: RouteHydrateFallback,
    children: [
      { path: '/dashboard', ...lazyPage(() => import('@/pages/dashboard/DashboardHomePage')) },
      { path: '/dashboard/invitations/:id/guests', ...lazyPage(() => import('@/pages/dashboard/CustomerGuestsPage')) },
      { path: '/dashboard/invitations/:id/rsvp', ...lazyPage(() => import('@/pages/dashboard/CustomerRsvpPage')) },
      { path: '/dashboard/invitations/:id/guestbook', ...lazyPage(() => import('@/pages/dashboard/CustomerGuestbookPage')) },
      { path: '/dashboard/invitations/:id', ...lazyPage(() => import('@/pages/dashboard/CustomerInvitationDetailsPage')) },
      { path: '/dashboard/invitations', ...lazyPage(() => import('@/pages/dashboard/CustomerInvitationsPage')) },
      { path: '/dashboard/orders/:id', ...lazyPage(() => import('@/pages/dashboard/CustomerOrderDetailsPage')) },
      { path: '/dashboard/orders', ...lazyPage(() => import('@/pages/dashboard/CustomerOrdersPage')) },
      { path: '/dashboard/payments', ...lazyPage(() => import('@/pages/dashboard/CustomerPaymentsPage')) },
      { path: '/dashboard/profile', ...lazyPage(() => import('@/pages/dashboard/CustomerProfilePage')) },
      { path: '/dashboard/analytics', ...lazyPage(() => import('@/pages/dashboard/DashboardHomePage')) },
      { path: '/dashboard/settings', ...lazyPage(() => import('@/pages/dashboard/CustomerProfilePage')) },
      { path: '/dashboard/*', ...lazyPage(() => import('@/pages/dashboard/DashboardHomePage')) },
    ],
  },
  {
    lazy: async () => ({ Component: (await import('@/layouts/InvitationLayout')).InvitationLayout }),
    HydrateFallback: RouteHydrateFallback,
    children: [
      { path: '/invite/:slug/preview', ...lazyPage(() => import('@/pages/invitation/InvitationPreviewPage')) },
      { path: '/invite/:slug/g/:token', ...lazyPage(() => import('@/pages/invitation/InvitationPage')) },
      { path: '/invite/:slug/check-in', ...lazyPage(() => import('@/pages/invitation/InvitationCheckInPage')) },
      { path: '/invite/:slug', ...lazyPage(() => import('@/pages/invitation/InvitationPage')) },
    ],
  },
] satisfies RouteObject[])
