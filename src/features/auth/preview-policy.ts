export interface PreviewUser { id: string; email: string | null; role: string; status: string }
export interface PreviewEnvironment { development: boolean; enabled: boolean; hostname: string }

/** A preview preference is never an identity or an authorization credential. */
export function canPreviewCustomerDashboard(user: PreviewUser, environment: PreviewEnvironment) {
  return environment.development && environment.enabled &&
    ['127.0.0.1', 'localhost', '[::1]'].includes(environment.hostname) &&
    user.role === 'customer' && user.status === 'active' &&
    user.email?.toLowerCase() === 'customer.preview@riwaya.test'
}

export const previewPreferenceKey = (userId: string) => `riwaya-authenticated-preview-v1:${userId}`
