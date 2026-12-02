import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { Activity, Bot, ClipboardList, Copy, Inbox, ListChecks, RefreshCw, Send, Server, Webhook } from 'lucide-react'
import { aiApi, errorMessage } from '@/api'
import { Badge, Button, Card, ConfirmDialog, ErrorState, InfoBox, Loading, PageHeader, StatCard } from '@/components/ui'
import { useToast } from '@/contexts/toast'
import { queryKeys } from '@/lib/queryClient'
import type { AiJobStatus, AiStatus, AiSyncStatus } from '@/types/ai'
import { formatDateTime, formatNumber, formatRelative } from '@/utils/format'
import { AiDisabledState } from './aiBits'
import { JOB_STATUS_LABEL, SYNC_LABEL } from './aiLabels'

/** Kết nối CACE AI: cấu hình máy chủ, AI sống không, hàng việc gửi AI, thông tin đưa team AI (chỉ admin) */
export function AiStatusPage() {
  const query = useQuery({ queryKey: queryKeys.aiStatus, queryFn: aiApi.status })
  if (query.isPending) return <Loading />
  if (!query.data)
    return (
      <>
        <PageHeader crumbs={[{ label: 'AI chấm bài' }]} title="Kết nối AI" />
        <Card>
          <ErrorState error={query.error} onRetry={() => query.refetch()} />
        </Card>
      </>
    )
  return <StatusView s={query.data} refetch={() => query.refetch()} refreshing={query.isFetching} />
}

function CopyField({ value, what }: { value: string; what: string }) {
  const toast = useToast()
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value)
      toast.success(`Đã sao chép ${what}`)
    } catch {
      toast.error('Không sao chép được, chọn và chép tay')
    }
  }
  return (
    <div className="ai-copy">
      <span className="mono">{value}</span>
      <Button size="sm" icon={Copy} onClick={copy} aria-label={`Sao chép ${what}`}>
        Sao chép
      </Button>
    </div>
  )
}

const JOB_ORDER: AiJobStatus[] = ['pending', 'queued', 'running', 'done', 'needs_review', 'dead', 'reviewed', 'rejected', 'send_failed', 'superseded']
const CASE_ORDER: AiSyncStatus[] = ['synced', 'pending', 'failed']

function StatusView({ s, refetch, refreshing }: { s: AiStatus; refetch(): void; refreshing: boolean }) {
  const toast = useToast()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [confirmSync, setConfirmSync] = useState(false)
  const syncAll = useMutation({
    mutationFn: aiApi.syncAllCases,
    onSuccess: (r) => {
      setConfirmSync(false)
      toast.success(`Đã hẹn đồng bộ ${formatNumber(r.queued)} case sang AI`)
      queryClient.invalidateQueries({ queryKey: queryKeys.aiStatus })
      queryClient.invalidateQueries({ queryKey: queryKeys.cases })
    },
    onError: (err) => {
      setConfirmSync(false)
      toast.error(errorMessage(err))
    },
  })

  const local = /\/\/(localhost|127\.)/.test(s.webhookUrl)
  const health = s.health
  const healthText = !s.configured ? 'Chưa cấu hình' : health.ok ? 'Hoạt động' : 'Không kết nối được'
  const jobsTotal = JOB_ORDER.reduce((n, k) => n + (s.jobs[k] ?? 0), 0)
  const casesTotal = CASE_ORDER.reduce((n, k) => n + (s.cases[k] ?? 0), 0)

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'AI chấm bài' }]}
        title="Kết nối AI"
        subtitle="Tình trạng kết nối CACE AI, việc đang chờ gửi và thông tin cần đưa cho team AI"
        actions={
          <>
            <Button icon={RefreshCw} loading={refreshing} onClick={refetch}>
              Làm mới
            </Button>
            <Button variant="primary" icon={Send} disabled={!s.configured} onClick={() => setConfirmSync(true)}>
              Đồng bộ tất cả case
            </Button>
          </>
        }
      />

      {!s.configured && (
        <Card className="mb16">
          <AiDisabledState />
        </Card>
      )}

      <div className="grid ai-stats mb16">
        <StatCard
          label="Chấm bài AI"
          value={s.gradingEnabled ? 'Đang bật' : 'Đang tắt'}
          sub={s.configured ? (s.gradingEnabled ? 'Bài nộp mới được gửi AI chấm' : 'Chỉ đồng bộ case / rubric, mentor chấm tay') : 'Máy chủ chưa cấu hình AI'}
          icon={Bot}
          tone={s.gradingEnabled ? 'green' : 'gray'}
        />
        <StatCard
          label="Dịch vụ AI"
          value={healthText}
          sub={health.ok ? [health.version && `Phiên bản ${health.version}`, health.env].filter(Boolean).join(' · ') || 'healthz + readyz ổn' : (health.error ?? '-')}
          icon={Activity}
          tone={!s.configured ? 'gray' : health.ok ? 'green' : 'red'}
        />
        <StatCard
          label="Việc chờ gửi AI"
          value={formatNumber(s.outbox.pending)}
          sub={
            s.outbox.failed > 0
              ? `${formatNumber(s.outbox.failed)} việc lỗi hẳn · ${formatNumber(s.outbox.done24h)} xong trong 24 giờ`
              : `${formatNumber(s.outbox.done24h)} xong trong 24 giờ${s.outbox.oldestPendingAt ? ` · cũ nhất ${formatRelative(s.outbox.oldestPendingAt)}` : ''}`
          }
          icon={Inbox}
          tone={s.outbox.failed > 0 ? 'red' : s.outbox.pending > 0 ? 'yellow' : 'brand'}
        />
        <StatCard
          label="Webhook gần nhất"
          value={s.lastWebhookAt ? formatRelative(s.lastWebhookAt) : 'Chưa có'}
          sub={s.lastWebhookAt ? formatDateTime(s.lastWebhookAt) : s.webhookConfigured ? 'Chưa nhận kết quả nào từ AI' : 'Chưa có AI_WEBHOOK_SECRET'}
          icon={Webhook}
          tone={s.webhookConfigured ? 'brand' : 'red'}
        />
      </div>

      <div className="grid g21 top">
        <div className="stack">
          <Card icon={Server} title="Cấu hình máy chủ">
            <dl className="meta-list ai-meta">
              <div>
                <dt>Địa chỉ AI (AI_BASE_URL + token)</dt>
                <dd>{s.configured ? <Badge tone="green">Đã cấu hình</Badge> : <Badge tone="gray">Chưa cấu hình</Badge>}</dd>
              </div>
              <div>
                <dt>Chấm bài AI (AI_GRADING_ENABLED)</dt>
                <dd>{s.gradingEnabled ? <Badge tone="green">Bật</Badge> : <Badge tone="gray">Tắt</Badge>}</dd>
              </div>
              <div>
                <dt>Khoá webhook (AI_WEBHOOK_SECRET)</dt>
                <dd>{s.webhookConfigured ? <Badge tone="green">Đã có</Badge> : <Badge tone="red">Chưa có</Badge>}</dd>
              </div>
              <div>
                <dt>Máy chủ AI</dt>
                <dd className="mono">{s.aiHost ?? '-'}</dd>
              </div>
              {s.configured && health.ok && (
                <div>
                  <dt>AI sẵn sàng / cơ sở dữ liệu</dt>
                  <dd>
                    {health.ready ?? '-'} / {health.database ?? '-'}
                  </dd>
                </div>
              )}
            </dl>
          </Card>

          <div className="grid ai-two top">
            <Card icon={ListChecks} title="Bài gửi AI" subtitle={jobsTotal ? `${formatNumber(jobsTotal)} lượt chấm` : 'Chưa có lượt chấm nào'}>
              <dl className="meta-list ai-meta">
                {JOB_ORDER.filter((k) => s.jobs[k]).map((k) => (
                  <div key={k}>
                    <dt>{JOB_STATUS_LABEL[k]}</dt>
                    <dd className="num">{formatNumber(s.jobs[k] ?? 0)}</dd>
                  </div>
                ))}
              </dl>
              {(s.jobs.needs_review ?? 0) + (s.jobs.dead ?? 0) > 0 && (
                <div className="mt16">
                  <Button size="sm" onClick={() => navigate('/ai-reviews')}>
                    Mở hàng chờ duyệt
                  </Button>
                </div>
              )}
            </Card>
            <Card icon={ClipboardList} title="Case trên AI" subtitle={casesTotal ? `${formatNumber(casesTotal)} case đã đẩy` : 'Chưa đẩy case nào'}>
              <dl className="meta-list ai-meta">
                {CASE_ORDER.map((k) => (
                  <div key={k}>
                    <dt>{SYNC_LABEL[k]}</dt>
                    <dd className={k === 'failed' && (s.cases.failed ?? 0) > 0 ? 'num text-red' : 'num'}>{formatNumber(s.cases[k] ?? 0)}</dd>
                  </div>
                ))}
              </dl>
              {(s.cases.failed ?? 0) > 0 && <p className="field-hint">Mở case lỗi, đọc lý do ở thẻ "Đồng bộ AI" rồi bấm Đồng bộ lại.</p>}
            </Card>
          </div>
        </div>

        <aside className="stack">
          <Card icon={Webhook} title="Thông tin đưa team AI">
            <div className="stack">
              <div>
                <div className="rubric-section-title">Địa chỉ webhook nhận kết quả</div>
                <CopyField value={s.webhookUrl} what="địa chỉ webhook" />
                {local && <p className="field-hint">Địa chỉ máy cá nhân: AI không gọi tới được. Trên máy chủ thật đây là tên miền của web.</p>}
              </div>
              <div>
                <div className="rubric-section-title">Host lưu file bài nộp (R2)</div>
                {s.r2Host ? (
                  <CopyField value={s.r2Host} what="host R2" />
                ) : (
                  <p className="field-hint">Lấy từ biến R2_ENDPOINT của máy chủ (không hiện ở đây). AI cần cho phép tải file từ host này để đọc file đính kèm của bài nộp.</p>
                )}
              </div>
            </div>
          </Card>
          <Card title="Bật AI lần đầu">
            <ol className="ai-steps">
              <li>Điền 4 biến AI trên máy chủ, để AI_GRADING_ENABLED=false.</li>
              <li>
                Vào <b>Rubric chấm AI</b>: lấy rubric từ AI hoặc soạn cho đủ 5 lĩnh vực.
              </li>
              <li>
                Bấm <b>Đồng bộ tất cả case</b>, chờ "Lỗi đồng bộ" = 0.
              </li>
              <li>Đưa team AI địa chỉ webhook và host R2.</li>
              <li>Đặt AI_GRADING_ENABLED=true, khởi động lại API và worker.</li>
            </ol>
            <div className="mt16">
              <InfoBox>Tắt khẩn: đặt AI_GRADING_ENABLED=false - bài mới không gửi AI, mentor chấm tay như cũ.</InfoBox>
            </div>
          </Card>
        </aside>
      </div>

      <ConfirmDialog
        open={confirmSync}
        title="Đồng bộ tất cả case sang AI?"
        message="Mọi case (cả nháp) được hẹn gửi lại sang AI. Việc chạy nền, an toàn khi bấm nhiều lần."
        confirmLabel="Đồng bộ"
        busy={syncAll.isPending}
        onConfirm={() => syncAll.mutate()}
        onClose={() => setConfirmSync(false)}
      />
    </>
  )
}
