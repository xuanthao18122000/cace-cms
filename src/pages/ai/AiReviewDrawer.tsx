import { useEffect, useState } from 'react'
import clsx from 'clsx'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { ExternalLink, Hand, Send } from 'lucide-react'
import { aiApi, ApiError, errorMessage } from '@/api'
import { Badge, Button, CollapsibleCard, Drawer, ErrorBox, Field, FormCard, InfoBox, Textarea } from '@/components/ui'
import { useToast } from '@/contexts/toast'
import { queryKeys } from '@/lib/queryClient'
import type { AiClaim, AiReviewItem } from '@/types/ai'
import { formatDateTime, formatRelative } from '@/utils/format'
import { AiResultView, AiTotals } from './aiBits'
import { formatAiScore, formatWeight, REVIEW_KIND_LABEL, reviewReasonLabel } from './aiLabels'

const NOTE_MAX = 5000
const SCORES = ['1', '2', '3', '4', '5'] as const

/** Ô chọn điểm 1–5 bằng phím mũi tên (radiogroup) */
function ScorePicker({ value, onChange, label, disabled, invalid }: { value: string; onChange(v: string): void; label: string; disabled?: boolean; invalid?: boolean }) {
  return (
    <div className={clsx('segmented', disabled && 'disabled', invalid && 'invalid')} role="radiogroup" aria-label={label} aria-invalid={invalid || undefined}>
      {SCORES.map((s) => (
        <button
          key={s}
          type="button"
          role="radio"
          aria-checked={value === s}
          tabIndex={value === s || (!value && s === '1') ? 0 : -1}
          className={value === s ? 'active' : undefined}
          disabled={disabled}
          onClick={() => onChange(s)}
          onKeyDown={(e) => {
            const i = SCORES.indexOf(s)
            const next = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? Math.min(4, i + 1) : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? Math.max(0, i - 1) : -1
            if (next < 0) return
            e.preventDefault()
            onChange(SCORES[next])
            ;(e.currentTarget.parentElement?.children[next] as HTMLElement | undefined)?.focus()
          }}
        >
          {s}
        </button>
      ))}
    </div>
  )
}

/** Chi tiết một bài chờ duyệt: kết quả AI, khiếu nại, nhận chấm, chấm lại 1–5 mọi tiêu chí */
export function AiReviewDrawer({ item, onClose }: { item: AiReviewItem | null; onClose(): void }) {
  if (!item) return null
  return <ReviewDrawerBody key={item.jobId} item={item} onClose={onClose} />
}

function ReviewDrawerBody({ item, onClose }: { item: AiReviewItem; onClose(): void }) {
  const toast = useToast()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [claim, setClaim] = useState<AiClaim | null>(null)
  const [conflict, setConflict] = useState<string | null>(null)
  const [scores, setScores] = useState<Record<string, string>>({})
  const [note, setNote] = useState('')
  const [tried, setTried] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)
  // Đồng hồ để hiện "còn x phút" và biết lượt giữ đã hết
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!claim) return
    const t = window.setInterval(() => setNow(Date.now()), 30_000)
    return () => window.clearInterval(t)
  }, [claim])
  const claimExpired = claim ? new Date(claim.claimedUntil).getTime() <= now : false
  const holding = Boolean(claim) && !claimExpired

  const refreshQueue = () => queryClient.invalidateQueries({ queryKey: queryKeys.aiReviews })

  const claimMut = useMutation({
    mutationFn: () => aiApi.claim(item.jobId),
    onSuccess: (c) => {
      setClaim(c)
      setNow(Date.now())
      setConflict(null)
      toast.success('Đã nhận chấm - bạn giữ bài 30 phút')
    },
    onError: (err) => {
      if (err instanceof ApiError && err.status === 409) {
        setConflict(errorMessage(err))
        setClaim(null)
        refreshQueue()
        return
      }
      toast.error(errorMessage(err))
    },
  })

  const missing = item.criteria.filter((c) => !scores[c.key])
  const noteTooLong = note.trim().length > NOTE_MAX

  const submit = useMutation({
    mutationFn: () =>
      aiApi.review(item.jobId, {
        scores: Object.fromEntries(item.criteria.map((c) => [c.key, Number(scores[c.key])])),
        note: note.trim() || null,
      }),
    onSuccess: () => {
      toast.success('Đã chấm lại - kết quả đã gửi người học')
      refreshQueue()
      queryClient.invalidateQueries({ queryKey: queryKeys.submission(item.submissionId) })
      queryClient.invalidateQueries({ queryKey: queryKeys.submissions })
      queryClient.invalidateQueries({ queryKey: queryKeys.aiStatus })
      onClose()
    },
    onError: (err) => {
      if (err instanceof ApiError && err.status === 409) {
        setConflict(errorMessage(err))
        setClaim(null)
        refreshQueue()
        return
      }
      if (err instanceof ApiError && Array.isArray(err.details) && err.details.length) {
        const parts = (err.details as { field?: string; messages?: string[] }[]).map((d) => (d.messages ?? []).join(', ')).filter(Boolean)
        setServerError(`${errorMessage(err)}${parts.length ? `: ${parts.join('; ')}` : ''}`)
        return
      }
      setServerError(errorMessage(err))
    },
  })

  const onSubmit = () => {
    setTried(true)
    setServerError(null)
    if (!holding) return toast.error('Bấm "Nhận chấm" trước khi gửi điểm')
    if (missing.length) return toast.error(`Chưa chấm ${missing.length} tiêu chí`)
    if (noteTooLong) return toast.error(`Ghi chú tối đa ${NOTE_MAX} ký tự`)
    submit.mutate()
  }

  const aiByKey = new Map(item.aiResult.criteria.map((c) => [c.key, c]))
  const minutesLeft = claim ? Math.max(0, Math.round((new Date(claim.claimedUntil).getTime() - now) / 60_000)) : 0

  return (
    <Drawer
      open
      size="lg"
      title={`Duyệt bài của ${item.learner.fullName}`}
      subtitle={
        <>
          {item.case.title} · Lần #{item.attemptNo} · chờ {formatRelative(item.createdAt)}
        </>
      }
      onClose={onClose}
      busy={submit.isPending}
      footerLeft={
        <Button variant="ghost" icon={ExternalLink} onClick={() => navigate(`/submissions/${item.submissionId}`)}>
          Mở bài nộp
        </Button>
      }
      footer={
        <>
          <Button onClick={onClose} disabled={submit.isPending}>
            Đóng
          </Button>
          <Button variant="primary" icon={Send} loading={submit.isPending} disabled={!holding} onClick={onSubmit}>
            Gửi điểm
          </Button>
        </>
      }
    >
      <FormCard title="Vì sao cần duyệt">
        <div className="ai-reasons">
          <Badge tone={item.reason === 'appeal' ? 'orange' : 'yellow'}>{REVIEW_KIND_LABEL[item.reason]}</Badge>
          {item.reviewReasons.map((r) => (
            <Badge key={r} tone="gray" noDot>
              {reviewReasonLabel(r)}
            </Badge>
          ))}
        </div>
        {item.studentReason && (
          <div className="mt16">
            <div className="rubric-section-title">Lý do khiếu nại của người học</div>
            <div className="ai-note">{item.studentReason}</div>
          </div>
        )}
      </FormCard>

      <FormCard title="Nhận chấm">
        {conflict ? (
          <ErrorBox>{conflict}. Hàng chờ đã được tải lại.</ErrorBox>
        ) : holding && claim ? (
          <InfoBox>
            Bạn đang giữ bài tới <b>{formatDateTime(claim.claimedUntil)}</b> (còn khoảng {minutesLeft} phút). Mentor khác không nhận được bài này trong thời gian đó.
          </InfoBox>
        ) : (
          <InfoBox>
            {claimExpired ? 'Lượt giữ bài đã hết hạn. Nhận lại để tiếp tục chấm.' : 'Nhận chấm để giữ bài 30 phút, tránh hai mentor chấm cùng lúc. Nếu mentor khác đang giữ, hệ thống sẽ báo.'}
          </InfoBox>
        )}
        <div className="mt16 row">
          <Button variant={holding ? 'secondary' : 'primary'} icon={Hand} loading={claimMut.isPending} onClick={() => claimMut.mutate()}>
            {holding ? 'Gia hạn 30 phút' : 'Nhận chấm'}
          </Button>
        </div>
      </FormCard>

      <FormCard title="Chấm lại (1–5 cho mọi tiêu chí)">
        {item.criteria.length === 0 ? (
          <ErrorBox>Không tìm thấy rubric của lĩnh vực case này ở CACE - kiểm tra trang Rubric chấm AI.</ErrorBox>
        ) : (
          <div className="criteria-list">
            {item.criteria.map((c, i) => {
              const ai = aiByKey.get(c.key)
              const invalid = tried && !scores[c.key]
              return (
                <div key={c.key} className="criterion">
                  <span className="criterion-no">{i + 1}</span>
                  <div className="criterion-body">
                    <div className="review-score-row">
                      <div className="min-w-0">
                        <div className="entity-title">{c.name}</div>
                        <div className="mo">
                          Trọng số {formatWeight(c.weight)} · AI chấm {ai ? `${formatAiScore(ai.score)}/5` : '-'}
                        </div>
                      </div>
                      <ScorePicker label={`Điểm ${c.name}`} value={scores[c.key] ?? ''} disabled={!holding || submit.isPending} invalid={invalid} onChange={(v) => setScores((s) => ({ ...s, [c.key]: v }))} />
                    </div>
                    {invalid && <div className="field-error">Chọn điểm từ 1 đến 5</div>}
                  </div>
                </div>
              )
            })}
          </div>
        )}
        <div className="mt16">
          <Field label="Ghi chú nội bộ" htmlFor="rv-note" hint="Gửi AI để hiệu chỉnh, người học không thấy." error={noteTooLong ? `Tối đa ${NOTE_MAX} ký tự` : undefined}>
            <Textarea id="rv-note" rows={3} value={note} disabled={submit.isPending} invalid={noteTooLong} onChange={(e) => setNote(e.target.value)} placeholder="Không bắt buộc" />
          </Field>
        </div>
        {serverError && <ErrorBox>{serverError}</ErrorBox>}
      </FormCard>

      <CollapsibleCard title="Kết quả AI" subtitle="Điểm, lý do và câu trích AI đưa ra" defaultOpen>
        <AiTotals result={item.aiResult} />
        <AiResultView result={item.aiResult} showTotals={false} />
      </CollapsibleCard>
    </Drawer>
  )
}
