import type { AiCaseSync, AiClaim, AiGradingView, AiReviewPage, AiRubric, AiRubricCriterion, AiRubricSummary, AiStatus } from '@/types/ai'
import { request } from './client'

/** CACE AI chấm bài: cấu hình, rubric (admin), hàng chờ duyệt (admin + mentor) */
export const aiApi = {
  status: () => request<AiStatus>('/admin/ai/status'),
  rubrics: () => request<AiRubricSummary[]>('/admin/ai/rubrics'),
  rubric: (field: string) => request<AiRubric>(`/admin/ai/rubrics/${field}`),
  saveRubric: (field: string, criteria: AiRubricCriterion[]) => request<AiRubric>(`/admin/ai/rubrics/${field}`, { method: 'PUT', body: { criteria } }),
  /** Lấy rubric AI đang dùng về CACE (lần đầu) */
  pullRubric: (field: string) => request<AiRubric>(`/admin/ai/rubrics/${field}/pull`, { method: 'POST' }),
  syncAllCases: () => request<{ queued: number }>('/admin/ai/cases/sync-all', { method: 'POST' }),
  syncCase: (caseId: string) => request<AiCaseSync>(`/admin/cases/${caseId}/ai-sync`, { method: 'POST' }),
  retryGrading: (submissionId: string) => request<null>(`/admin/ai/grading/${submissionId}/retry`, { method: 'POST' }),
  reviews: (cursor?: string | null, limit = 20) => request<AiReviewPage>('/admin/ai/reviews', { query: { limit, cursor } }),
  claim: (jobId: string) => request<AiClaim>(`/admin/ai/reviews/${jobId}/claim`, { method: 'POST' }),
  review: (jobId: string, body: { scores: Record<string, number>; note: string | null }) =>
    request<AiGradingView>(`/admin/ai/reviews/${jobId}`, { method: 'POST', body }),
}
