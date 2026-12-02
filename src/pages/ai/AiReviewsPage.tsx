import { useState } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { ArrowLeft, ArrowRight, ClipboardCheck, RefreshCw } from 'lucide-react'
import { aiApi } from '@/api'
import { Badge, Button, Card, DataTable, EmptyHero, EntityCell, ErrorState, PageHeader, ResultCount, type Column } from '@/components/ui'
import { queryKeys } from '@/lib/queryClient'
import type { AiReviewItem } from '@/types/ai'
import { formatDateTime, formatRelative } from '@/utils/format'
import { AiDisabledState } from './aiBits'
import { formatAiScore, isAiDisabled, LEVEL_LABEL, REVIEW_KIND_LABEL, reviewReasonLabel } from './aiLabels'
import { AiReviewDrawer } from './AiReviewDrawer'

const PAGE_SIZE = 20

const columns: Column<AiReviewItem>[] = [
  {
    key: 'learner',
    header: 'Người học',
    main: true,
    skeleton: 'entity',
    render: (r) => <EntityCell avatarName={r.learner.fullName} avatarSrc={r.learner.avatarUrl} title={r.learner.fullName} subtitle={`Lần #${r.attemptNo}`} />,
  },
  {
    key: 'case',
    header: 'Case',
    render: (r) => (
      <div className="min-w-0">
        <div className="sub-case-title" title={r.case.title}>
          {r.case.title}
        </div>
        {r.field && <div className="mo mono">{r.field}</div>}
      </div>
    ),
  },
  {
    key: 'reason',
    header: 'Lý do',
    skeleton: 'badge',
    render: (r) => (
      <div className="stack-xs">
        <Badge tone={r.reason === 'appeal' ? 'orange' : 'yellow'}>{REVIEW_KIND_LABEL[r.reason]}</Badge>
        {r.reviewReasons.length > 0 && <span className="mo">{r.reviewReasons.map(reviewReasonLabel).join(' · ')}</span>}
      </div>
    ),
  },
  {
    key: 'ai',
    header: 'Điểm AI',
    hideOnMobile: true,
    className: 'nowrap',
    render: (r) =>
      r.aiResult.total === null ? (
        <span className="mo">Chưa có</span>
      ) : (
        <span className="num">
          <b className="ink">{formatAiScore(r.aiResult.total)}</b>/5 · {LEVEL_LABEL(r.aiResult.level)}
        </span>
      ),
  },
  {
    key: 'wait',
    header: 'Đã chờ',
    className: 'nowrap',
    render: (r) => <span title={formatDateTime(r.createdAt)}>{formatRelative(r.createdAt)}</span>,
  },
]

/** Hàng chờ duyệt bài AI (mentor + admin): AI chưa chắc điểm hoặc người học khiếu nại */
export function AiReviewsPage() {
  // Phân trang theo con trỏ: giữ con trỏ của các trang đã qua để quay lại
  const [cursors, setCursors] = useState<(string | null)[]>([null])
  const cursor = cursors[cursors.length - 1]
  const [selected, setSelected] = useState<AiReviewItem | null>(null)
  const query = useQuery({
    queryKey: [...queryKeys.aiReviews, cursor],
    queryFn: () => aiApi.reviews(cursor, PAGE_SIZE),
    placeholderData: keepPreviousData,
    // AI tắt (503 CACE_AI_DISABLED): báo ngay, không thử lại
    retry: (n, err) => !isAiDisabled(err) && n < 2,
  })
  const items = query.data?.items ?? []
  const disabled = query.isError && isAiDisabled(query.error)

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Nội dung' }]}
        title="Duyệt bài AI"
        subtitle="Bài AI cần mentor xem lại hoặc bị người học khiếu nại. Nhận chấm để giữ bài 30 phút rồi chấm lại theo rubric."
        actions={
          <Button icon={RefreshCw} loading={query.isFetching && !query.isPending} onClick={() => query.refetch()}>
            Làm mới
          </Button>
        }
      />
      <Card>
        {disabled ? (
          <AiDisabledState message="Máy chủ đang tắt chấm bài AI nên không có hàng chờ duyệt. Mentor chấm tay ở trang Bài nộp như cũ." />
        ) : query.isError ? (
          <ErrorState error={query.error} onRetry={() => query.refetch()} />
        ) : (
          <>
            <DataTable
              columns={columns}
              rows={items}
              rowKey={(r) => r.jobId}
              loading={query.isPending || (query.isFetching && query.isPlaceholderData)}
              onRowClick={setSelected}
              empty={<EmptyHero icon={ClipboardCheck} tone="green" title="Không còn bài chờ duyệt" message="AI chấm chắc tay các bài gần đây và chưa có khiếu nại mới." />}
            />
            {(cursors.length > 1 || query.data?.nextCursor) && (
              <nav className="pagination" aria-label="Phân trang">
                <ResultCount>
                  Trang {cursors.length}
                  {query.data?.skipped ? ` · bỏ qua ${query.data.skipped} mục không thuộc CACE này` : ''}
                </ResultCount>
                <div className="row">
                  <Button size="sm" icon={ArrowLeft} disabled={cursors.length <= 1} onClick={() => setCursors((c) => c.slice(0, -1))}>
                    Trang trước
                  </Button>
                  <Button
                    size="sm"
                    iconRight={<ArrowRight className="i" aria-hidden="true" />}
                    disabled={!query.data?.nextCursor}
                    onClick={() => query.data?.nextCursor && setCursors((c) => [...c, query.data.nextCursor])}
                  >
                    Trang sau
                  </Button>
                </div>
              </nav>
            )}
          </>
        )}
      </Card>
      <AiReviewDrawer item={selected} onClose={() => setSelected(null)} />
    </>
  )
}
