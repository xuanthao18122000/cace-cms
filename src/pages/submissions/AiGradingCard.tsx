import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { BrainCircuit, RotateCw } from 'lucide-react'
import { aiApi, errorMessage } from '@/api'
import { Badge, Button, Card, CollapsibleCard, ErrorBox, InfoBox } from '@/components/ui'
import { useToast } from '@/contexts/toast'
import { useIsAdmin } from '@/hooks/useIsAdmin'
import { queryKeys } from '@/lib/queryClient'
import type { AiGradingView } from '@/types/ai'
import { formatDateTime, formatRelative } from '@/utils/format'
import { AiResultView, AiStateBadge } from '@/pages/ai/aiBits'
import { JOB_STATUS_LABEL, reviewReasonLabel } from '@/pages/ai/aiLabels'

/** Khối "Chấm bài AI" trên trang chi tiết bài nộp (DTO admin: có kết quả ở mọi trạng thái + phần staff) */
export function AiGradingCard({ ai, submissionId }: { ai: AiGradingView; submissionId: string }) {
  const toast = useToast()
  const admin = useIsAdmin()
  const queryClient = useQueryClient()
  const staff = ai.staff
  const retry = useMutation({
    mutationFn: () => aiApi.retryGrading(submissionId),
    onSuccess: () => {
      toast.success('Đã hẹn gửi lại bài sang AI')
      queryClient.invalidateQueries({ queryKey: queryKeys.submission(submissionId) })
      queryClient.invalidateQueries({ queryKey: queryKeys.aiStatus })
    },
    onError: (err) => toast.error(errorMessage(err)),
  })
  const inQueue = ai.state === 'mentor_review' || (ai.appeal && ai.state !== 'reviewed')

  return (
    <Card icon={BrainCircuit} title="Chấm bài AI" subtitle={ai.revision > 0 ? `Lượt nộp lại #${ai.revision + 1}` : undefined} actions={<AiStateBadge state={ai.state} />}>
      <div className="stack">
        {ai.state === 'waiting' && (
          <InfoBox>
            AI sẽ chấm sau khi hết thời gian rút bài
            {ai.gradingStartsAt && (
              <>
                {' '}
                (<b>{formatDateTime(ai.gradingStartsAt)}</b>, {formatRelative(ai.gradingStartsAt)})
              </>
            )}
            .
          </InfoBox>
        )}
        {ai.state === 'grading' && <InfoBox>AI đang chấm. Kết quả về qua webhook, thường trong vài phút.</InfoBox>}
        {ai.state === 'mentor_review' && (
          <InfoBox>
            AI chưa chắc điểm - bài nằm trong hàng chờ duyệt. Người học thấy "Mentor đang xem bài của bạn". <Link to="/ai-reviews">Mở hàng chờ duyệt</Link>
          </InfoBox>
        )}
        {ai.state === 'rejected' && <ErrorBox>AI từ chối chấm bài này. Mentor chấm tay ở khung bên dưới như cũ.</ErrorBox>}

        {ai.reviewReasons.length > 0 && (
          <div>
            <div className="rubric-section-title">{ai.state === 'rejected' ? 'Lý do từ chối' : 'Lý do cần mentor xem'}</div>
            <div className="ai-reasons">
              {ai.reviewReasons.map((r) => (
                <Badge key={r} tone="gray" noDot>
                  {reviewReasonLabel(r)}
                </Badge>
              ))}
            </div>
          </div>
        )}

        {ai.appeal && (
          <div>
            <div className="rubric-section-title">
              Khiếu nại của người học · {ai.appeal.status === 'received' ? 'AI đã nhận' : 'đang gửi AI'} · {formatDateTime(ai.appeal.at)}
            </div>
            {staff?.appealReason && <div className="ai-note">{staff.appealReason}</div>}
            {inQueue && (
              <p className="field-hint">
                Mentor chấm lại trong <Link to="/ai-reviews">hàng chờ duyệt</Link>.
              </p>
            )}
          </div>
        )}

        {ai.result && <AiResultView result={ai.result} />}

        {staff && (
          <dl className="meta-list">
            <div>
              <dt>Trạng thái gửi AI</dt>
              <dd>{JOB_STATUS_LABEL[staff.status]}</dd>
            </div>
            {staff.reviewer && (
              <div>
                <dt>Mentor chấm lại</dt>
                <dd>{staff.reviewer.fullName}</dd>
              </div>
            )}
            <div>
              <dt>Gửi AI lúc</dt>
              <dd>{formatDateTime(staff.sentAt)}</dd>
            </div>
            <div>
              <dt>Có kết quả lúc</dt>
              <dd>{formatDateTime(ai.completedAt)}</dd>
            </div>
            {staff.remoteJobId && (
              <div>
                <dt>Mã job bên AI</dt>
                <dd className="mono" title={staff.remoteJobId}>
                  {staff.remoteJobId.slice(0, 8)}…
                </dd>
              </div>
            )}
          </dl>
        )}

        {staff?.lastError && <ErrorBox>{staff.lastError}</ErrorBox>}

        {staff?.status === 'send_failed' && (
          <div>
            <p className="field-hint">Đã thử gửi nhiều lần không được. Sửa nguyên nhân (xem lỗi trên) rồi gửi lại; trong lúc chờ có thể chấm tay.</p>
            {admin ? (
              <Button icon={RotateCw} loading={retry.isPending} onClick={() => retry.mutate()} block>
                Gửi lại AI
              </Button>
            ) : (
              <p className="mo">Nhờ admin bấm Gửi lại AI.</p>
            )}
          </div>
        )}

        {staff?.aiResult && (
          <CollapsibleCard title="Kết quả AI ban đầu" subtitle="Trước khi mentor chấm lại">
            <AiResultView result={staff.aiResult} />
          </CollapsibleCard>
        )}
      </div>
    </Card>
  )
}
