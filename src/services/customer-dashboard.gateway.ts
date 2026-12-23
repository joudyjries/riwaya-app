import * as mock from './customer-dashboard.service'

/** Injectable async transport boundary. Phase 2 deliberately installs only the local adapter. */
const localAdapter = {
  getCustomerWorkspace: mock.getCustomerWorkspace, getCustomerAnalytics: mock.getCustomerAnalytics,
  saveDashboardGuest: mock.saveDashboardGuest, removeDashboardGuest: mock.removeDashboardGuest,
  checkInDashboardGuest: mock.checkInDashboardGuest, updateDashboardMessage: mock.updateDashboardMessage,
  changeDashboardInvitation: mock.changeDashboardInvitation, requestDashboardEdit: mock.requestDashboardEdit,
  saveCapacityPreferences: mock.saveCapacityPreferences, markAllCustomerNotifications: mock.markAllCustomerNotifications,
  markAllMessagesRead: mock.markAllMessagesRead,
}
export type CustomerDashboardAdapter = typeof localAdapter
let adapter: CustomerDashboardAdapter = localAdapter
export function configureCustomerDashboardAdapter(next: CustomerDashboardAdapter) { adapter = next }
export const getCustomerWorkspace: typeof mock.getCustomerWorkspace = (...args) => adapter.getCustomerWorkspace(...args)
export const getCustomerAnalytics: typeof mock.getCustomerAnalytics = (...args) => adapter.getCustomerAnalytics(...args)
export const saveDashboardGuest: typeof mock.saveDashboardGuest = (...args) => adapter.saveDashboardGuest(...args)
export const removeDashboardGuest: typeof mock.removeDashboardGuest = (...args) => adapter.removeDashboardGuest(...args)
export const checkInDashboardGuest: typeof mock.checkInDashboardGuest = (...args) => adapter.checkInDashboardGuest(...args)
export const updateDashboardMessage: typeof mock.updateDashboardMessage = (...args) => adapter.updateDashboardMessage(...args)
export const changeDashboardInvitation: typeof mock.changeDashboardInvitation = (...args) => adapter.changeDashboardInvitation(...args)
export const requestDashboardEdit: typeof mock.requestDashboardEdit = (...args) => adapter.requestDashboardEdit(...args)
export const saveCapacityPreferences: typeof mock.saveCapacityPreferences = (...args) => adapter.saveCapacityPreferences(...args)
export const markAllCustomerNotifications: typeof mock.markAllCustomerNotifications = (...args) => adapter.markAllCustomerNotifications(...args)
export const markAllMessagesRead: typeof mock.markAllMessagesRead = (...args) => adapter.markAllMessagesRead(...args)
export { getCustomerCatalog, resolveAnalyticsRange } from './customer-dashboard.service'
export type { AnalyticsRange } from './customer-dashboard.service'
