/* ---------- CACE AI chấm bài (hợp đồng: cace-api/docs/ai-integration.md mục 4) ---------- */

import type { CaseFieldCode } from './index'

export type AiLang = 'vi' | 'en'
export type AiSyncStatus = 'synced' | 'pending' | 'failed'
export type AiJobStatus = 'pending' | 'queued' | 'running' | 'done' | 'needs_review' | 'rejected' | 'dead' | 'reviewed' | 'superseded' | 'send_failed'
export type AiViewState = 'waiting' | 'grading' | 'graded' | 'mentor_review' | 'rejected' | 'reviewed'

export interface AiHealth {
  ok: boolean
  version?: string | null
  env?: string | null
  ready?: string | null
  database?: string | null
  error?: string
}

export interface AiStatus {
  configured: boolean
  gradingEnabled: boolean
  webhookConfigured: boolean
  webhookUrl: string
  aiHost: string | null
  /** Host R2 đưa team AI (API có thể chưa trả) */
  r2Host?: string | null
  health: AiHealth
  outbox: { pending: number; failed: number; done24h: number; oldestPendingAt: string | null }
  jobs: Partial<Record<AiJobStatus, number>>
  cases: Partial<Record<AiSyncStatus, number>>
  lastWebhookAt: string | null
}

export interface AiBand {
  score: number
  descriptor: string
}

/** Tiêu chí rubric đúng dạng body PUT */
export interface AiRubricCriterion {
  key: string
  name: Record<AiLang, string>
  weight: number
  bands: Record<AiLang, AiBand[]>
  evalSteps?: Partial<Record<AiLang, string[]>>
  skills?: Record<string, number>
}

export interface AiRubricSummary {
  field: CaseFieldCode
  fieldName: string | null
  fieldNameEn: string | null
  exists: boolean
  criteriaCount: number
  version: string | null
  syncStatus: AiSyncStatus | null
  syncedAt: string | null
  lastError: string | null
  updatedAt: string | null
  updatedBy: { id: string; fullName: string } | null
}

export interface AiRubric extends AiRubricSummary {
  criteria: AiRubricCriterion[]
}

export interface AiCaseSync {
  status: AiSyncStatus
  syncedAt: string | null
  lastError: string | null
  warning: string | null
}

export interface AiCriterionResult {
  key: string
  name: string
  nameEn: string | null
  weight: number | null
  score: number
  rawScore: number
  maxScore: number
  rationale: string
  evidence: string[]
  feedback: string
}

export interface AiResult {
  lang: AiLang | null
  total: number | null
  score10: number | null
  level: number | null
  criteria: AiCriterionResult[]
  feedback: { strengths: string[]; improvements: string[]; nextStep: string } | null
}

export interface AiStaffView {
  status: AiJobStatus
  remoteJobId: string | null
  sentAt: string | null
  lastError: string | null
  appealReason: string | null
  reviewer: { id: string; fullName: string } | null
  aiResult: AiResult | null
}

export interface AiGradingView {
  jobId: string
  revision: number
  state: AiViewState
  gradingStartsAt: string | null
  result: AiResult | null
  reviewReasons: string[]
  canAppeal: boolean
  appeal: { status: 'sent' | 'received'; at: string } | null
  completedAt: string | null
  staff: AiStaffView | null
}

export interface AiRubricCriterionRef {
  key: string
  name: string
  nameEn: string | null
  weight: number
}

export interface AiReviewItem {
  jobId: string
  submissionId: string
  attemptNo: number
  case: { id: string; slug: string; title: string }
  learner: { id: string; fullName: string; avatarUrl: string | null }
  field: CaseFieldCode | null
  reason: 'needs_review' | 'appeal'
  reviewReasons: string[]
  aiResult: AiResult
  criteria: AiRubricCriterionRef[]
  studentReason: string | null
  createdAt: string
}

export interface AiReviewPage {
  items: AiReviewItem[]
  nextCursor: string | null
  skipped: number
}

export interface AiClaim {
  jobId: string
  claimedUntil: string
}
