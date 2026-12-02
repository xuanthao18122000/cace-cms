import { ApiError } from '@/api'
import type { Tone } from '@/components/ui'
import type { CaseFieldCode } from '@/types'
import type { AiJobStatus, AiSyncStatus, AiViewState } from '@/types/ai'

export const AI_FIELDS: CaseFieldCode[] = ['business', 'finance', 'hr', 'innovation', 'marketing']

/** Tên dự phòng khi danh mục chưa có tên */
export const AI_FIELD_LABEL: Record<CaseFieldCode, string> = {
  business: 'Kinh doanh',
  finance: 'Tài chính',
  hr: 'Nhân sự',
  innovation: 'Đổi mới sáng tạo',
  marketing: 'Marketing',
}

export const SYNC_LABEL: Record<AiSyncStatus, string> = { synced: 'Đã đồng bộ', pending: 'Đang chờ gửi', failed: 'Lỗi đồng bộ' }
export const SYNC_TONE: Record<AiSyncStatus, Tone> = { synced: 'green', pending: 'yellow', failed: 'red' }

export const VIEW_STATE_LABEL: Record<AiViewState, string> = {
  waiting: 'Chờ hết thời gian rút bài',
  grading: 'AI đang chấm',
  graded: 'AI đã chấm',
  mentor_review: 'Chờ mentor duyệt',
  rejected: 'AI từ chối chấm',
  reviewed: 'Mentor đã chấm lại',
}
export const VIEW_STATE_TONE: Record<AiViewState, Tone> = {
  waiting: 'gray',
  grading: 'blue',
  graded: 'green',
  mentor_review: 'yellow',
  rejected: 'red',
  reviewed: 'purple',
}

export const JOB_STATUS_LABEL: Record<AiJobStatus, string> = {
  pending: 'Chờ gửi AI',
  queued: 'AI đã nhận, chờ chấm',
  running: 'AI đang chấm',
  done: 'Đã chấm xong',
  needs_review: 'Cần mentor duyệt',
  rejected: 'Bị từ chối',
  dead: 'AI lỗi, cần mentor chấm',
  reviewed: 'Mentor đã chấm lại',
  superseded: 'Đã bị thay (bài rút / nộp lại)',
  send_failed: 'Gửi AI thất bại',
}

/** Job còn hiệu lực: chấm tay bị khoá (API trả CACE_AI_GRADING_ACTIVE) */
export const AI_ACTIVE_STATUSES = new Set<AiJobStatus>(['pending', 'queued', 'running', 'done', 'needs_review', 'dead', 'reviewed'])

export const LEVEL_LABEL = (level: number | null | undefined) => (level ? `Level ${level}/4` : '-')

/** Lý do AI chuyển mentor / từ chối. Mã có hậu tố ":<tiêu chí>" được tách riêng. */
const REASON_LABEL: Record<string, string> = {
  too_short: 'Bài quá ngắn (dưới 30 chữ)',
  too_long: 'Bài quá dài',
  unsupported_language: 'Không phải tiếng Việt hoặc tiếng Anh',
  near_level_threshold: 'Tổng điểm sát ranh giới hai level',
  injection_rule: 'Nghi có câu lệnh gian lận trong bài',
  injection_model: 'Nghi có câu lệnh gian lận trong bài',
  injection_screen_error: 'Không kiểm được câu lệnh gian lận',
  evidence_not_verbatim: 'AI không trích được câu nguyên văn',
  llm_output_error: 'Mô hình AI trả sai định dạng',
  feedback_error: 'Mô hình AI trả sai định dạng nhận xét',
  reference_leak: 'Nhận xét trùng dẫn giải mẫu (đã xoá câu trùng)',
  unknown_case_field: 'Lĩnh vực của case chưa có rubric',
  attachment_unavailable: 'Không tải được file đính kèm',
  attachment_unsupported: 'File đính kèm không hỗ trợ',
  attachment_unreadable: 'Không đọc được file đính kèm',
  attachment_too_large: 'File đính kèm quá lớn',
  attachment_no_text: 'File đính kèm không có chữ',
  dead_letter: 'AI lỗi sau 3 lần thử',
}

export function reviewReasonLabel(code: string): string {
  const i = code.indexOf(':')
  const head = i < 0 ? code : code.slice(0, i)
  const tail = i < 0 ? '' : code.slice(i + 1)
  const label = REASON_LABEL[head]
  if (!label) return code
  return tail ? `${label} (${tail})` : label
}

export const REVIEW_KIND_LABEL: Record<'needs_review' | 'appeal', string> = { needs_review: 'AI cần mentor duyệt', appeal: 'Người học khiếu nại' }

/** Giải thích lỗi đồng bộ case */
export function caseSyncErrorLabel(err: string | null): string | null {
  if (!err) return null
  if (err === 'field_unmapped') return 'Lĩnh vực của case chưa gắn mã AI - chọn một trong 5 lĩnh vực AI.'
  if (err === 'field_without_rubric') return 'AI chưa có rubric cho lĩnh vực này - lưu rubric ở mục Rubric chấm AI rồi đồng bộ lại.'
  if (err.startsWith('validation:')) return `AI từ chối dữ liệu case: ${err.slice(11).trim()}`
  return `Lỗi gửi AI: ${err}`
}

export const WARNING_LABEL: Record<string, string> = {
  brief_from_pdf_missing:
    'Đề chủ yếu nằm trong file PDF nhưng AI hiện chỉ đọc phần chữ của "Nội dung đề". Hãy chép phần chính của đề vào ô nội dung để AI chấm đúng bối cảnh (AI chưa nhận được file đề).',
}
export const warningLabel = (w: string | null) => (w ? (WARNING_LABEL[w] ?? w) : null)

/** Điểm thang 1–5 một chữ số thập phân: 3,8 */
export const formatAiScore = (n: number | null | undefined) => (n === null || n === undefined ? '-' : n.toLocaleString('vi-VN', { maximumFractionDigits: 1 }))
/** Trọng số 0–1 → phần trăm: 25% */
export const formatWeight = (w: number | null | undefined) => (w === null || w === undefined ? '-' : `${(Math.round(w * 1000) / 10).toLocaleString('vi-VN')}%`)

/** Máy chủ trả 503 CACE_AI_DISABLED: AI chưa bật */
export const isAiDisabled = (err: unknown) => err instanceof ApiError && err.code === 'CACE_AI_DISABLED'
