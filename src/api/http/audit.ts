import type { AuditActor, AuditLog, AuditLogQuery } from '@/types'
import { request, requestPaged } from './client'

/** Kích thước trang tối đa API cho phép - dùng khi xuất CSV */
const MAX_PAGE_SIZE = 100
/** Trần số dòng một lần xuất, tránh treo trình duyệt */
export const AUDIT_EXPORT_LIMIT = 10_000

export const auditApi = {
  list: (q: AuditLogQuery, signal?: AbortSignal) => requestPaged<AuditLog>('/admin/audit-logs', { query: { ...q }, signal }),
  /** Bộ lọc người thực hiện (chỉ admin) */
  actors: () => request<AuditActor[]>('/admin/audit-logs/actors'),
  /** Lấy mọi trang theo bộ lọc (xuất CSV), tối đa AUDIT_EXPORT_LIMIT dòng */
  async listAll(q: Omit<AuditLogQuery, 'page' | 'pageSize'>): Promise<{ items: AuditLog[]; total: number }> {
    const items: AuditLog[] = []
    // Chốt mốc cuối: dòng mới ghi trong lúc xuất không làm lệch trang
    const to = q.to ?? new Date().toISOString()
    for (let page = 1; ; page++) {
      const res = await auditApi.list({ ...q, to, page, pageSize: MAX_PAGE_SIZE })
      items.push(...res.items)
      if (res.items.length === 0 || items.length >= res.total || items.length >= AUDIT_EXPORT_LIMIT)
        return { items: items.slice(0, AUDIT_EXPORT_LIMIT), total: res.total }
    }
  },
}
