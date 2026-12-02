import type { AdminStats } from '@/types'
import { request } from './client'

export const statsApi = {
  get: () => request<AdminStats>('/admin/stats'),
  /** Người học đang mở web */
  online: () => request<{ online: number }>('/admin/presence/count'),
}
