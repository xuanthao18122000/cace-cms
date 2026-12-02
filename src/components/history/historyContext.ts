import { createContext, useContext } from 'react'
import { useAuth } from '@/contexts/auth'
import { canManageContent, isAdmin } from '@/hooks/useIsAdmin'
import type { AuditEntityType } from '@/types'

export interface HistoryTarget {
  entityType: AuditEntityType
  /** Bỏ trống: lịch sử của cả loại (các trang cấu hình chỉ có một bản ghi) */
  entityId?: string
  /** Tên đối tượng, hiện dưới tiêu đề ngăn kéo */
  label?: string
}

export interface HistoryDrawerApi {
  open(target: HistoryTarget): void
}

export const HistoryContext = createContext<HistoryDrawerApi | null>(null)

export function useHistoryDrawer() {
  const ctx = useContext(HistoryContext)
  if (!ctx) throw new Error('useHistoryDrawer phải nằm trong HistoryProvider')
  return ctx
}

/** Loại nội dung mà nhân sự không phải admin cũng mở được; các loại còn lại API chỉ cho admin */
const CONTENT_TYPES = new Set<AuditEntityType>([
  'case',
  'taxonomy',
  'submission',
  'competition',
  'competition_suggestion',
  'team_post',
  'learner_profile',
  'support_report',
  'material',
  'material_category',
])

/** Người đang đăng nhập xem được lịch sử của loại này không (ẩn nút thay vì để API trả 403) */
export function useCanViewHistory({ entityType, entityId }: HistoryTarget) {
  const { user } = useAuth()
  if (isAdmin(user)) return true
  return canManageContent(user) && Boolean(entityId) && CONTENT_TYPES.has(entityType)
}
