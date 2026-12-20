import type { NavItem } from '@/types/common'

export const siteConfig = {
  name: 'RIWAYA',
  nameAr: 'رِواية',
  description: 'Interactive digital invitations for every meaningful occasion.',
  url: 'https://riwaya.example',
  whatsappNumber: '963947754167',
  whatsappUrl: import.meta.env.VITE_WHATSAPP_URL || 'https://wa.me/963947754167',
  facebookUrl: 'https://www.facebook.com/riwaya.roaya',
  instagramUrl: 'https://www.instagram.com/riwaya240/',
} as const

export const publicNavigation: NavItem[] = [
  { labelKey: 'navigation.templates', href: '/templates' },
  { labelKey: 'navigation.howItWorks', href: '/how-it-works' },
  { labelKey: 'navigation.pricing', href: '/pricing' },
  { labelKey: 'navigation.about', href: '/about' },
  { labelKey: 'navigation.faq', href: '/faq' },
]

export const dashboardNavigation: NavItem[] = [
  { labelKey: 'dashboard.overview', href: '/dashboard' },
  { labelKey: 'dashboard.invitations', href: '/dashboard/invitations' },
  { labelKey: 'dashboard.orders', href: '/dashboard/orders' },
  { labelKey: 'dashboard.payments', href: '/dashboard/payments' },
  { labelKey: 'dashboard.profile', href: '/dashboard/profile' },
]

export const adminNavigation: NavItem[] = [
  { labelKey: 'admin.dashboard', href: '/admin/dashboard' },
  { labelKey: 'admin.templates', href: '/admin/templates' },
  { labelKey: 'admin.categories', href: '/admin/categories' },
  { labelKey: 'admin.orders', href: '/admin/orders' },
  { labelKey: 'admin.invitations', href: '/admin/invitations' },
  { labelKey: 'admin.customers', href: '/admin/customers' },
  { labelKey: 'admin.guests', href: '/admin/guests' },
  { labelKey: 'admin.packages', href: '/admin/packages' },
  { labelKey: 'admin.payments', href: '/admin/payments' },
  { labelKey: 'admin.coupons', href: '/admin/coupons' },
  { labelKey: 'admin.content', href: '/admin/content' },
  { labelKey: 'admin.media', href: '/admin/media' },
  { labelKey: 'admin.reports', href: '/admin/reports' },
  { labelKey: 'admin.settings', href: '/admin/settings' },
]
