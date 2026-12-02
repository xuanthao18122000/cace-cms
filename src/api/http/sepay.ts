import type { BankTransaction, BankTransactionQuery, SepaySettings, SepaySettingsInput } from '@/types'
import { request, requestPaged } from './client'

export const sepayApi = {
  get: () => request<SepaySettings>('/admin/billing-settings/sepay'),
  save: (input: SepaySettingsInput) => request<SepaySettings>('/admin/billing-settings/sepay', { method: 'PUT', body: input }),
  /** Gọi thử API SePay bằng token đã lưu */
  check: () => request<{ ok: boolean; message: string }>('/admin/billing-settings/sepay/check'),
}

export const bankTransactionApi = {
  list: (q: BankTransactionQuery, signal?: AbortSignal) => requestPaged<BankTransaction>('/admin/bank-transactions', { query: { ...q }, signal }),
  get: (id: string, signal?: AbortSignal) => request<BankTransaction>(`/admin/bank-transactions/${id}`, { signal }),
  /** Ghép tay vào đơn: kích hoạt gói */
  match: (id: string, orderCode: string, note: string) => request<BankTransaction>(`/admin/bank-transactions/${id}/match`, { method: 'POST', body: { orderCode, note } }),
  resolve: (id: string, note: string) => request<BankTransaction>(`/admin/bank-transactions/${id}/resolve`, { method: 'POST', body: { note } }),
}
