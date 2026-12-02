import type { AdminOrder, BillingSettings, BillingSettingsInput, OrderListQuery, Plan, PlanInput, PlanPermission } from '@/types'
import { request, requestPaged } from './client'

export const planApi = {
  /** Mọi gói (cả gói đang tắt), kèm số người đang dùng */
  list: () => request<Plan[]>('/admin/plans'),
  /** Danh mục quyền gán được cho gói */
  permissions: () => request<PlanPermission[]>('/admin/plans/permissions'),
  create: (input: PlanInput) => request<Plan>('/admin/plans', { method: 'POST', body: input }),
  update: (id: string, input: Partial<PlanInput>) => request<Plan>(`/admin/plans/${id}`, { method: 'PATCH', body: input }),
  /** 409 CACE_PLAN_RULE: gói mặc định hoặc gói đã có đơn hàng */
  remove: (id: string) => request<null>(`/admin/plans/${id}`, { method: 'DELETE' }),
}

export const orderApi = {
  list: (q: OrderListQuery, signal?: AbortSignal) => requestPaged<AdminOrder>('/admin/orders', { query: { ...q }, signal }),
  get: (id: string, signal?: AbortSignal) => request<AdminOrder>(`/admin/orders/${id}`, { signal }),
  /** Đơn pending / expired / failed → paid (provider manual), kích hoạt gói */
  confirm: (id: string, note: string) => request<AdminOrder>(`/admin/orders/${id}/confirm`, { method: 'POST', body: { note } }),
  cancel: (id: string, note: string) => request<AdminOrder>(`/admin/orders/${id}/cancel`, { method: 'POST', body: { note } }),
}

export const billingSettingsApi = {
  get: () => request<BillingSettings>('/admin/billing-settings'),
  save: (input: BillingSettingsInput) => request<BillingSettings>('/admin/billing-settings', { method: 'PUT', body: input }),
}
