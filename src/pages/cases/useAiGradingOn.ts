import { useQuery } from '@tanstack/react-query'
import { aiApi } from '@/api'
import { useIsAdmin } from '@/hooks/useIsAdmin'
import { queryKeys } from '@/lib/queryClient'

/**
 * Đang bật AI chấm bài? Chỉ admin đọc được cấu hình AI; mentor coi như tắt (giữ trình soạn tiêu chí như cũ).
 * Lỗi / AI tắt → false để CMS chạy như trước.
 */
export function useAiGradingOn(): boolean {
  const admin = useIsAdmin()
  const status = useQuery({ queryKey: queryKeys.aiStatus, queryFn: aiApi.status, enabled: admin, staleTime: 60_000 })
  return Boolean(admin && status.data?.gradingEnabled)
}
