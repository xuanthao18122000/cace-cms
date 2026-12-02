import type { SupportReportType } from '@/api'

/** Nhãn khớp lựa chọn trên web (cace-web profile-hub/lib/labels.ts) */
export const CATEGORY_LABEL: Record<string, string> = {
  bug: 'Lỗi chức năng',
  ui: 'Lỗi hiển thị / giao diện',
  performance: 'Chậm / không tải được',
  account: 'Tài khoản & đăng nhập',
  content: 'Nội dung',
  payment: 'Thanh toán / Premium',
  new_feature: 'Tính năng mới',
  improve: 'Cải thiện tính năng',
  other: 'Khác',
}
export const AREA_LABEL: Record<string, string> = {
  home: 'Trang chủ',
  practice: 'Rèn luyện',
  competition: 'Cuộc thi',
  teammate: 'Ghép Teammate',
  profile: 'Hồ sơ',
  other: 'Khác',
}
export const TYPE_LABEL: Record<SupportReportType, string> = { report: 'Báo cáo vấn đề', feedback: 'Góp ý tính năng' }
