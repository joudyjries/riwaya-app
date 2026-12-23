import { lazy, type ComponentType } from 'react'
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

function lazyCustomerPage(loader: () => Promise<PageModule>): Pick<RouteObject, 'Component'> { return { Component: lazy(loader) } }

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
      { path: '/activate-account', ...lazyPage(() => import('@/pages/auth/ActivateAccountPage')) },
      { path: '/forgot-password', ...lazyPage(() => import('@/pages/auth/ForgotPasswordPage')) },
      { path: '/reset-password', ...lazyPage(() => import('@/pages/auth/ResetPasswordPage')) },
      { path: '/register', ...lazyPage(() => import('@/pages/auth/RegisterPage')) },
      { path: '*', ...lazyPage(() => import('@/pages/NotFoundPage')) },
    ],
  },
  {
    lazy: async () => ({ Component: (await import('@/features/auth/AdminAccountLayout')).default }),
    HydrateFallback: RouteHydrateFallback,
    children: [
      { path: '/admin', ...lazyPage(() => import('@/pages/admin/AdminHomePage')) },
      { path: '/admin/dashboard', ...lazyPage(() => import('@/pages/admin/AdminDashboardPage')) },
      { path: '/admin/templates', ...lazyPage(() => import('@/pages/admin/AdminTemplatesPage')) },
      { path: '/admin/categories', ...lazyPage(() => import('@/pages/admin/AdminCategoriesPage')) },
      { path: '/admin/orders', ...lazyPage(() => import('@/pages/admin/AdminOrdersPage')) },
      { path: '/admin/invitations', ...lazyPage(() => import('@/pages/admin/AdminInvitationsPage')) },
      { path: '/admin/customers', ...lazyPage(() => import('@/features/auth/AccountCustomersPage')) },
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
    lazy: async () => ({ Component: (await import('@/features/auth/CustomerAccountLayout')).default }),
    HydrateFallback: RouteHydrateFallback,
    children: [
      { path: '/dashboard', ...lazyCustomerPage(() => import('@/pages/dashboard/DashboardHomePage')) },
      { path: '/dashboard/attendance', ...lazyCustomerPage(() => import('@/pages/dashboard/CustomerRsvpPage')) },
      { path: '/dashboard/wishes', ...lazyCustomerPage(() => import('@/pages/dashboard/CustomerGuestbookPage')) },
      { path: '/dashboard/event', ...lazyCustomerPage(() => import('@/pages/dashboard/CustomerInvitationDetailsPage')) },
      { path: '/dashboard/invitations/:id/guests', ...lazyCustomerPage(() => import('@/pages/dashboard/CustomerGuestsPage')) },
      { path: '/dashboard/invitations/:id/rsvp', ...lazyCustomerPage(() => import('@/pages/dashboard/CustomerRsvpPage')) },
      { path: '/dashboard/invitations/:id/guestbook', ...lazyCustomerPage(() => import('@/pages/dashboard/CustomerGuestbookPage')) },
      { path: '/dashboard/invitations/:id', ...lazyCustomerPage(() => import('@/pages/dashboard/CustomerInvitationDetailsPage')) },
      { path: '/dashboard/invitations', ...lazyCustomerPage(() => import('@/pages/dashboard/CustomerInvitationsPage')) },
      { path: '/dashboard/orders/:id', ...lazyCustomerPage(() => import('@/pages/dashboard/CustomerOrderDetailsPage')) },
      { path: '/dashboard/orders', ...lazyCustomerPage(() => import('@/pages/dashboard/CustomerOrdersPage')) },
      { path: '/dashboard/payments', ...lazyCustomerPage(() => import('@/pages/dashboard/CustomerPaymentsPage')) },
      { path: '/dashboard/profile', ...lazyCustomerPage(() => import('@/pages/dashboard/CustomerProfilePage')) },
      { path: '/dashboard/analytics', ...lazyCustomerPage(() => import('@/pages/dashboard/CustomerAnalyticsPage')) },
      { path: '/dashboard/activity', ...lazyCustomerPage(() => import('@/pages/dashboard/CustomerActivityPage')) },
      { path: '/dashboard/notifications', ...lazyCustomerPage(() => import('@/pages/dashboard/CustomerNotificationsPage')) },
      { path: '/dashboard/support', ...lazyCustomerPage(() => import('@/pages/dashboard/CustomerSupportPage')) },
      { path: '/dashboard/settings', ...lazyCustomerPage(() => import('@/pages/dashboard/CustomerProfilePage')) },
      { path: '/dashboard/*', ...lazyCustomerPage(() => import('@/pages/dashboard/DashboardHomePage')) },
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
