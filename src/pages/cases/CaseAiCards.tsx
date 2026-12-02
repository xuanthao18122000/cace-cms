import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useWatch, type Control } from 'react-hook-form'
import { Link } from 'react-router-dom'
import { BrainCircuit, ListChecks, RefreshCw } from 'lucide-react'
import { aiApi, errorMessage } from '@/api'
import { Button, Card, DataTable, ErrorBox, InfoBox, Loading, type Column } from '@/components/ui'
import { useToast } from '@/contexts/toast'
import { useTaxonomiesQuery } from '@/hooks/queries'
import { useIsAdmin } from '@/hooks/useIsAdmin'
import { queryKeys } from '@/lib/queryClient'
import type { AdminCase } from '@/types'
import type { AiRubricCriterion } from '@/types/ai'
import { formatDateTime } from '@/utils/format'
import { SyncBadge } from '@/pages/ai/aiBits'
import { caseSyncErrorLabel, formatWeight, warningLabel } from '@/pages/ai/aiLabels'
import type { CaseFormValues } from './caseForm'

/** Thẻ "Đồng bộ AI" ở cột bên trang sửa case */
export function CaseAiSyncCard({ item }: { item: AdminCase }) {
  const toast = useToast()
  const queryClient = useQueryClient()
  const admin = useIsAdmin()
  const status = useQuery({ queryKey: queryKeys.aiStatus, queryFn: aiApi.status, enabled: admin, staleTime: 60_000 })
  const sync = item.aiSync ?? null
  const resync = useMutation({
    mutationFn: () => aiApi.syncCase(item.id),
    onSuccess: (r) => {
      queryClient.setQueryData<AdminCase>(queryKeys.case(item.id), (old) => (old ? { ...old, aiSync: r } : old))
      queryClient.invalidateQueries({ queryKey: queryKeys.cases })
      if (r.status === 'synced') toast.success('Đã đồng bộ case sang AI')
      else if (r.status === 'pending') toast.success('Đã hẹn gửi lại - AI tạm thời chưa nhận')
      else toast.error(caseSyncErrorLabel(r.lastError) ?? 'AI chưa nhận case')
    },
    onError: (err) => toast.error(errorMessage(err)),
  })

  // AI tắt hẳn (API trả aiSync null và không đọc được cấu hình): ẩn thẻ, CMS như cũ
  if (!sync && !status.data?.configured) return null

  const error = sync?.status === 'failed' || sync?.status === 'pending' ? caseSyncErrorLabel(sync.lastError) : null
  const warning = warningLabel(sync?.warning ?? null)
  return (
    <Card icon={BrainCircuit} title="Đồng bộ AI" actions={<SyncBadge status={sync?.status ?? null} />}>
      {sync ? (
        <dl className="meta-list ai-meta">
          <div>
            <dt>Đồng bộ lúc</dt>
            <dd>{formatDateTime(sync.syncedAt)}</dd>
          </div>
        </dl>
      ) : (
        <p className="mo">Case chưa được gửi sang AI.</p>
      )}
      {error && (
        <div className="mt16">
          <ErrorBox>{error}</ErrorBox>
        </div>
      )}
      {warning && (
        <div className="mt16">
          <InfoBox>{warning}</InfoBox>
        </div>
      )}
      <div className="mt16">
        <Button icon={RefreshCw} loading={resync.isPending} onClick={() => resync.mutate()} block>
          Đồng bộ lại
        </Button>
      </div>
      <p className="field-hint">Lưu case là tự gửi AI. Đồng bộ lại khi vừa sửa rubric / lĩnh vực hoặc case báo lỗi.</p>
    </Card>
  )
}

type RubricRow = AiRubricCriterion & { no: number }

const rubricColumns: Column<RubricRow>[] = [
  {
    key: 'name',
    header: 'Tiêu chí',
    main: true,
    render: (c) => (
      <div className="min-w-0">
        <div className="entity-title">
          {c.no}. {c.name.vi}
        </div>
        <div className="entity-sub">
          {c.name.en} · <span className="mono">{c.key}</span>
        </div>
      </div>
    ),
  },
  { key: 'weight', header: 'Trọng số', className: 'is-num', render: (c) => <span className="num">{formatWeight(c.weight)}</span> },
  { key: 'max', header: 'Thang điểm', className: 'is-num', render: () => <span className="num">1–5</span> },
]

/** Bật AI chấm: tiêu chí chấm = rubric của lĩnh vực (chỉ xem). Thay cho trình soạn tiêu chí riêng của case. */
export function CaseAiRubric({ control }: { control: Control<CaseFormValues> }) {
  const fieldId = useWatch({ control, name: 'fieldId' })
  const fields = useTaxonomiesQuery('field').data ?? []
  const field = fields.find((t) => t.id === fieldId)
  const code = field?.code ?? null
  const rubric = useQuery({ queryKey: queryKeys.aiRubric(code ?? ''), queryFn: () => aiApi.rubric(code ?? ''), enabled: Boolean(code) })
  const rows: RubricRow[] = (rubric.data?.criteria ?? []).map((c, i) => ({ ...c, no: i + 1 }))

  return (
    <Card
      icon={ListChecks}
      title="Tiêu chí chấm (rubric AI)"
      subtitle="Đang bật AI chấm bài: case chấm theo rubric chung của lĩnh vực, thang 1–5"
      actions={code ? <Link className="link-btn" to={`/ai-rubrics/${code}`}>Sửa rubric</Link> : undefined}
    >
      {!fieldId ? (
        <InfoBox>Chọn lĩnh vực ở thẻ Phân loại để xem rubric AI sẽ dùng.</InfoBox>
      ) : !code ? (
        <ErrorBox>Lĩnh vực này chưa gắn mã AI nên case chưa gửi AI chấm được. Chọn một trong 5 lĩnh vực của AI.</ErrorBox>
      ) : rubric.isPending ? (
        <Loading />
      ) : rubric.isError ? (
        <ErrorBox>{errorMessage(rubric.error)}</ErrorBox>
      ) : rows.length === 0 ? (
        <ErrorBox>
          Lĩnh vực {field?.name} chưa có rubric - AI chưa chấm được case này. <Link to={`/ai-rubrics/${code}`}>Tạo rubric</Link>
        </ErrorBox>
      ) : (
        <DataTable columns={rubricColumns} rows={rows} rowKey={(r) => r.key} density="compact" />
      )}
    </Card>
  )
}
