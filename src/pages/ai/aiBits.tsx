import type { ReactNode } from 'react'
import { BotOff, Quote } from 'lucide-react'
import { Badge, EmptyHero, Icon } from '@/components/ui'
import type { AiResult, AiSyncStatus, AiViewState } from '@/types/ai'
import { formatAiScore, formatWeight, LEVEL_LABEL, SYNC_LABEL, SYNC_TONE, VIEW_STATE_LABEL, VIEW_STATE_TONE } from './aiLabels'
import '@/styles/ai.css'

export function SyncBadge({ status }: { status: AiSyncStatus | null }) {
  if (!status) return <Badge tone="gray">Chưa có</Badge>
  return <Badge tone={SYNC_TONE[status]}>{SYNC_LABEL[status]}</Badge>
}

export function AiStateBadge({ state }: { state: AiViewState }) {
  return <Badge tone={VIEW_STATE_TONE[state]}>{VIEW_STATE_LABEL[state]}</Badge>
}

/** Trạng thái "AI chưa bật": máy chủ thiếu cấu hình hoặc đang tắt chấm AI */
export function AiDisabledState({ message, actions }: { message?: ReactNode; actions?: ReactNode }) {
  return (
    <EmptyHero
      icon={BotOff}
      tone="gray"
      title="AI chưa bật"
      message={
        message ??
        'Máy chủ chưa cấu hình CACE AI (AI_BASE_URL, AI_SERVICE_TOKEN…) hoặc đang tắt chấm bài AI. Mọi chức năng chấm bài vẫn chạy như cũ: mentor chấm tay ở trang Bài nộp.'
      }
      actions={actions}
    />
  )
}

/** Tổng điểm AI: thang 5, thang 10, level */
export function AiTotals({ result }: { result: AiResult }) {
  return (
    <div className="ai-totals">
      <div>
        <span className="ai-total-label">Tổng (thang 5)</span>
        <strong className="num">{formatAiScore(result.total)}</strong>
      </div>
      <div>
        <span className="ai-total-label">Điểm bài (thang 10)</span>
        <strong className="num">{result.score10 === null ? '-' : result.score10.toLocaleString('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}</strong>
      </div>
      <div>
        <span className="ai-total-label">Level</span>
        <strong className="num">{LEVEL_LABEL(result.level)}</strong>
      </div>
    </div>
  )
}

/** Kết quả từng tiêu chí: điểm, lý do, câu trích, góp ý + nhận xét chung */
export function AiResultView({ result, showTotals = true }: { result: AiResult; showTotals?: boolean }) {
  return (
    <div className="ai-result">
      {showTotals && <AiTotals result={result} />}
      {result.criteria.length === 0 ? (
        <p className="mo">AI không trả điểm từng tiêu chí.</p>
      ) : (
        <ol className="ai-crit-list">
          {result.criteria.map((c) => (
            <li key={c.key} className="ai-crit">
              <div className="ai-crit-head">
                <div className="min-w-0">
                  <div className="entity-title">{c.name}</div>
                  <div className="mo">
                    <span className="mono">{c.key}</span> · trọng số {formatWeight(c.weight)}
                  </div>
                </div>
                <div className="ai-crit-score" title={`AI chấm thô ${c.rawScore}/5, sau hiệu chỉnh ${formatAiScore(c.score)}/5`}>
                  <b className="num">{formatAiScore(c.score)}</b>
                  <span className="mo">/ {c.maxScore}</span>
                  {c.rawScore !== c.score && <span className="mo ai-raw">thô {c.rawScore}</span>}
                </div>
              </div>
              {c.rationale && (
                <div className="ai-crit-row">
                  <span className="ai-crit-label">Lý do</span>
                  <p>{c.rationale}</p>
                </div>
              )}
              {c.evidence.length > 0 && (
                <div className="ai-crit-row">
                  <span className="ai-crit-label">Trích từ bài</span>
                  <ul className="ai-quotes">
                    {c.evidence.map((q, i) => (
                      <li key={i}>
                        <Icon icon={Quote} />
                        <span>{q}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {c.feedback && (
                <div className="ai-crit-row">
                  <span className="ai-crit-label">Góp ý</span>
                  <p>{c.feedback}</p>
                </div>
              )}
            </li>
          ))}
        </ol>
      )}
      {result.feedback && <AiFeedbackView feedback={result.feedback} />}
    </div>
  )
}

function AiFeedbackView({ feedback }: { feedback: NonNullable<AiResult['feedback']> }) {
  return (
    <div className="ai-feedback">
      {feedback.strengths.length > 0 && (
        <div>
          <div className="ai-crit-label">Điểm mạnh</div>
          <ul>
            {feedback.strengths.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ul>
        </div>
      )}
      {feedback.improvements.length > 0 && (
        <div>
          <div className="ai-crit-label">Cần cải thiện</div>
          <ul>
            {feedback.improvements.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ul>
        </div>
      )}
      {feedback.nextStep && (
        <div>
          <div className="ai-crit-label">Bước tiếp theo</div>
          <p>{feedback.nextStep}</p>
        </div>
      )}
    </div>
  )
}
