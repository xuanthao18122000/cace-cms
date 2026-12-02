import { MutationCache, QueryClient } from '@tanstack/react-query'
import { ApiError } from '@/api'

/** Tiền tố cache của mọi truy vấn lịch sử chỉnh sửa */
const AUDIT_LOGS_KEY = ['admin', 'audit-logs'] as const

export const queryClient: QueryClient = new QueryClient({
  // Mọi thao tác ghi thành công đều có thể sinh dòng lịch sử mới: làm mới lịch sử ở một chỗ duy nhất
  mutationCache: new MutationCache({
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: AUDIT_LOGS_KEY }),
  }),
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
      // Lỗi 4xx (quyền, không tìm thấy) không thử lại
      retry: (count, err) => !(err instanceof ApiError && err.status >= 400 && err.status < 500) && count < 2,
    },
    mutations: { retry: false },
  },
})

/** Khoá cache dùng chung để invalidate sau khi thay đổi dữ liệu */
export const queryKeys = {
  stats: ['admin', 'stats'] as const,
  users: ['admin', 'users'] as const,
  userList: (q: object) => ['admin', 'users', 'list', q] as const,
  user: (id: string) => ['admin', 'users', 'detail', id] as const,
  roles: ['admin', 'roles'] as const,
  taxonomies: ['admin', 'case-taxonomies'] as const,
  taxonomyList: (type: string) => ['admin', 'case-taxonomies', type] as const,
  cases: ['admin', 'cases'] as const,
  caseList: (q: object) => ['admin', 'cases', 'list', q] as const,
  case: (id: string) => ['admin', 'cases', 'detail', id] as const,
  /** Ô chọn case trong bộ lọc bài nộp */
  caseOptions: ['admin', 'cases', 'options'] as const,
  submissions: ['admin', 'submissions'] as const,
  submissionList: (q: object) => ['admin', 'submissions', 'list', q] as const,
  submission: (id: string) => ['admin', 'submissions', 'detail', id] as const,
  competitions: ['admin', 'competitions'] as const,
  competitionList: (q: object) => ['admin', 'competitions', 'list', q] as const,
  competition: (id: string) => ['admin', 'competitions', 'detail', id] as const,
  teamPosts: ['admin', 'team-posts'] as const,
  teamPostList: (q: object) => ['admin', 'team-posts', 'list', q] as const,
  approvalFlows: ['admin', 'approval-flows'] as const,
  approvers: (search: string) => ['admin', 'approval-flows', 'approvers', search] as const,
  approvalProgress: (type: string, id: string) => ['admin', 'approval-requests', type, id] as const,
  skills: ['admin', 'skills'] as const,
  homeSections: ['admin', 'home', 'sections'] as const,
  homeMentors: ['admin', 'home', 'mentors'] as const,
  homeReviews: ['admin', 'home', 'reviews'] as const,
  skillGrowth: ['admin', 'skills', 'growth'] as const,
  roadmaps: ['admin', 'skills', 'roadmaps'] as const,
  skillOverview: (q: object) => ['admin', 'skills', 'users', q] as const,
  userSkills: (userId: string) => ['admin', 'skills', 'users', 'detail', userId] as const,
  caseSkills: (caseId: string) => ['admin', 'skills', 'cases', caseId] as const,
  xpRules: ['admin', 'leaderboard', 'rules'] as const,
  teamMatch: ['admin', 'team-match', 'settings'] as const,
  plans: ['admin', 'plans'] as const,
  planPermissions: ['admin', 'plans', 'permissions'] as const,
  orders: ['admin', 'orders'] as const,
  order: (id: string) => ['admin', 'orders', 'detail', id] as const,
  orderList: (q: object) => ['admin', 'orders', 'list', q] as const,
  billingSettings: ['admin', 'billing-settings'] as const,
  sepaySettings: ['admin', 'sepay-settings'] as const,
  bankTransactions: ['admin', 'bank-transactions'] as const,
  bankTransaction: (id: string) => ['admin', 'bank-transactions', 'detail', id] as const,
  bankTransactionList: (q: object) => ['admin', 'bank-transactions', 'list', q] as const,
  auditLogs: AUDIT_LOGS_KEY,
  auditLogList: (q: object) => [...AUDIT_LOGS_KEY, 'list', q] as const,
  auditActors: [...AUDIT_LOGS_KEY, 'actors'] as const,
  entityHistory: (type: string, id: string) => [...AUDIT_LOGS_KEY, 'entity', type, id] as const,
  learnerProfiles: ['admin', 'learner-profiles'] as const,
  learnerProfileList: (q: object) => ['admin', 'learner-profiles', 'list', q] as const,
  ai: ['admin', 'ai'] as const,
  aiStatus: ['admin', 'ai', 'status'] as const,
  aiRubrics: ['admin', 'ai', 'rubrics'] as const,
  aiRubric: (field: string) => ['admin', 'ai', 'rubrics', field] as const,
  aiReviews: ['admin', 'ai', 'reviews'] as const,
}
