import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { ChevronRight, Scale } from 'lucide-react'
import { aiApi } from '@/api'
import { Card, DataTable, EntityCell, ErrorState, Icon, InfoBox, PageHeader, type Column } from '@/components/ui'
import { queryKeys } from '@/lib/queryClient'
import type { AiRubricSummary } from '@/types/ai'
import { formatDateTime, formatRelative } from '@/utils/format'
import { SyncBadge } from './aiBits'
import { AI_FIELD_LABEL } from './aiLabels'

const columns: Column<AiRubricSummary>[] = [
  {
    key: 'field',
    header: 'Lĩnh vực',
    main: true,
    skeleton: 'entity',
    render: (r) => <EntityCell icon={Scale} title={r.fieldName ?? AI_FIELD_LABEL[r.field]} subtitle={<span className="mono">{r.field}</span>} />,
  },
  {
    key: 'criteria',
    header: 'Tiêu chí',
    className: 'is-num',
    render: (r) => (r.exists ? <span className="num">{r.criteriaCount}</span> : <span className="mo">Chưa có rubric</span>),
  },
  {
    key: 'sync',
    header: 'Đồng bộ AI',
    skeleton: 'badge',
    render: (r) => (
      <div className="stack-xs">
        <SyncBadge status={r.syncStatus} />
        {r.lastError && (
          <span className="mo text-red" title={r.lastError}>
            {r.lastError.length > 80 ? `${r.lastError.slice(0, 80)}…` : r.lastError}
          </span>
        )}
      </div>
    ),
  },
  {
    key: 'version',
    header: 'Phiên bản AI',
    hideOnMobile: true,
    render: (r) => (r.version ? <span className="mono" title={r.version}>{r.version.slice(0, 12)}</span> : <span className="mo">-</span>),
  },
  {
    key: 'updated',
    header: 'Cập nhật',
    hideOnMobile: true,
    render: (r) =>
      r.updatedAt ? (
        <div className="min-w-0">
          <div title={formatDateTime(r.updatedAt)}>{formatRelative(r.updatedAt)}</div>
          {r.updatedBy && <div className="mo">{r.updatedBy.fullName}</div>}
        </div>
      ) : (
        <span className="mo">-</span>
      ),
  },
  { key: 'go', header: '', width: 40, skeleton: 'none', render: () => <span className="mo"><Icon icon={ChevronRight} /></span> },
]

/** Rubric chấm AI theo 5 lĩnh vực: CACE lưu và đẩy sang AI (chỉ admin) */
export function AiRubricsPage() {
  const navigate = useNavigate()
  const query = useQuery({ queryKey: queryKeys.aiRubrics, queryFn: aiApi.rubrics })
  const status = useQuery({ queryKey: queryKeys.aiStatus, queryFn: aiApi.status })
  const missing = (query.data ?? []).filter((r) => !r.exists).length

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'AI chấm bài' }]}
        title="Rubric chấm AI"
        subtitle="Mỗi lĩnh vực một bộ tiêu chí, thang 1–5. AI chấm mọi case của lĩnh vực theo rubric này."
      />
      <Card>
        {status.data && !status.data.configured && (
          <div className="mb16">
            <InfoBox>AI chưa bật trên máy chủ: xem được rubric đã lưu nhưng chưa lưu / lấy rubric từ AI được.</InfoBox>
          </div>
        )}
        {missing > 0 && status.data?.configured && (
          <div className="mb16">
            <InfoBox>{missing} lĩnh vực chưa có rubric: case thuộc lĩnh vực đó chưa gửi AI được. Mở từng dòng để lấy rubric từ AI hoặc soạn mới.</InfoBox>
          </div>
        )}
        {query.isError ? (
          <ErrorState error={query.error} onRetry={() => query.refetch()} />
        ) : (
          <DataTable
            columns={columns}
            rows={query.data ?? []}
            rowKey={(r) => r.field}
            loading={query.isPending}
            skeletonRows={5}
            onRowClick={(r) => navigate(`/ai-rubrics/${r.field}`)}
          />
        )}
      </Card>
    </>
  )
}
