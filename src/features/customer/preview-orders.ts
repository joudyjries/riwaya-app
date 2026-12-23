import { adminOrders } from '@/features/admin/data'
import { useAdminStore } from '@/stores/admin.store'
import { useInvitationDataStore } from '@/stores/invitation-data.store'
import { previewCustomerId, previewInvitationIds } from './preview-fixtures'

/** Fill the existing legacy order/payment pages using their browser-only actions. */
export function ensureCustomerPreviewOrders() {
  const date = new Date().toISOString().slice(0, 10)
  for (const [index, invitationId] of previewInvitationIds.entries()) {
    const source = adminOrders[index], orderId = `order-${invitationId}`, paymentId = `payment-${invitationId}`
    if (!useAdminStore.getState().orders.some(order => order.id === orderId)) useAdminStore.getState().addOrder({ ...structuredClone(source), id: orderId, invitationId, customerId: previewCustomerId, customerName: 'Layan Preview', createdAt: date, deliveryDate: useInvitationDataStore.getState().data.invitations[invitationId].event.date, adminNotes: 'Local development preview only.', statusHistory: source.statusHistory.map(entry => ({ ...entry, at: date })) })
    const amount = source.total - source.dueAmount
    if (amount > 0 && !useAdminStore.getState().payments.some(payment => payment.id === paymentId)) useAdminStore.getState().addPayment({ id: paymentId, orderId, customerId: previewCustomerId, customerName: 'Layan Preview', amount, currency: source.currency, method: 'manual', status: source.paymentStatus, createdAt: date, paidAt: date, note: 'Fictional preview record. No payment is processed.' })
  }
}
