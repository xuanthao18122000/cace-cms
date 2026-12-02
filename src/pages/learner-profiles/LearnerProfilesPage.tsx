import { useState } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { Inbox, SearchX, UserRoundCheck } from 'lucide-react'
import { learnerProfileApi } from '@/api'
import {
  Badge,
  Card,
  DataTable,
  EmptyHero,
  EntityCell,
  ErrorState,
  FilterBar,
  PageHeader,
  Pagination,
  ResultCount,
  SearchBox,
  type Column,
} from '@/components/ui'
import { useDebounce } from '@/hooks/useDebounce'
import { queryKeys } from '@/lib/queryClient'
import type { AdminLearnerProfile, LearnerProfileListQuery, LearnerReviewStatus } from '@/types'
import { formatDateTime, formatRelative } from '@/utils/format'
import { GOAL_LABEL, LEARNER_TYPE_LABEL, REVIEW_LABEL, REVIEW_TONE } from './learnerLabels'

const TABS: { label: string; status: LearnerReviewStatus | '' }[] = [
  { label: 'Chờ duyệt', status: 'pending' },
  { label: 'Đã duyệt', status: 'approved' },
  { label: 'Từ chối', status: 'rejected' },
  { label: 'Tất cả', status: '' },
]

/**
 * Hồ sơ rèn luyện người học gửi từ Tìm đồng đội (mục tiêu + câu hỏi cơ bản). Duyệt xong hồ sơ hiện trong danh bạ
 * và mở khoá giải case nhóm. Có Cấu hình duyệt nhiều cấp thì chỉ người duyệt cấp hiện tại bấm được.
 */
export function LearnerProfilesPage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  // Link trong email duyệt cũ: /learner-profiles?user=…
  const focusUser = params.get('user') ?? ''
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<LearnerReviewStatus | ''>('pending')
  const [pageSize, setPageSize] = useState(20)
  const debounced = useDebounce(search.trim(), 350)
  const filterKey = `${debounced}|${status}|${pageSize}`
  const [pageState, setPageState] = useState({ key: filterKey, page: 1 })
  const page = pageState.key === filterKey ? pageState.page : 1
  const setPage = (p: number) => setPageState({ key: filterKey, page: p })

  const query: LearnerProfileListQuery = { page, pageSize, q: debounced, status }
  const list = useQuery({
    queryKey: queryKeys.learnerProfileList(query),
    queryFn: ({ signal }) => learnerProfileApi.list(query, signal),
    placeholderData: keepPreviousData,
  })
  const rows = list.data?.items ?? []
  const total = list.data?.total ?? 0

  const columns: Column<AdminLearnerProfile>[] = [
    {
      key: 'user',
      header: 'Người học',
      main: true,
      skeleton: 'entity',
      render: (p) => (
        <EntityCell
          avatarName={p.user.fullName}
          avatarSrc={p.user.avatarUrl}
          title={p.user.fullName}
          subtitle={
            <>
              {p.email}
              {p.user.school && <> · {p.user.school}</>}
            </>
          }
        />
      ),
    },
    {
      key: 'goals',
      header: 'Mục tiêu',
      skeleton: 'badge',
      render: (p) => (
        <span className="chip-list">
          {p.goals.map((g) => (
            <Badge key={g} tone="blue" noDot>
              {GOAL_LABEL[g] ?? g}
            </Badge>
          ))}
        </span>
      ),
    },
    {
      key: 'who',
      header: 'Bạn đang là',
      hideOnMobile: true,
      render: (p) => (
        <span>
          {p.learnerType ? LEARNER_TYPE_LABEL[p.learnerType] : '-'}
          {p.major && <span className="entity-sub">{p.major}</span>}
        </span>
      ),
    },
    {
      key: 'submitted',
      header: 'Gửi lúc',
      hideOnMobile: true,
      className: 'nowrap',
      render: (p) => (p.submittedAt ? <span title={formatDateTime(p.submittedAt)}>{formatRelative(p.submittedAt)}</span> : '-'),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      skeleton: 'badge',
      render: (p) => <Badge tone={REVIEW_TONE[p.reviewStatus]}>{REVIEW_LABEL[p.reviewStatus]}</Badge>,
    },
  ]

  if (focusUser) return <Navigate to={`/learner-profiles/${focusUser}`} replace />

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Nội dung' }]}
        title="Hồ sơ rèn luyện"
        subtitle="Người học chọn mục tiêu và trả lời câu hỏi cơ bản ở Tìm đồng đội. Duyệt xong hồ sơ hiện trong danh bạ và mở khoá giải case nhóm."
      />
      <Card>
        <div className="tabs" role="tablist" aria-label="Lọc theo trạng thái">
          {TABS.map((t) => (
            <button
              key={t.label}
              type="button"
              role="tab"
              aria-selected={t.status === status}
              className={t.status === status ? 'tab active' : 'tab'}
              onClick={() => setStatus(t.status)}
            >
              {t.label}
            </button>
          ))}
        </div>
        <FilterBar>
          <SearchBox value={search} onChange={setSearch} placeholder="Tìm tên, email hoặc trường" />
          {list.data && <ResultCount>{`${total} hồ sơ`}</ResultCount>}
        </FilterBar>
        {list.isError && !list.data ? (
          <ErrorState error={list.error} onRetry={() => list.refetch()} />
        ) : !list.isPending && rows.length === 0 ? (
          debounced ? (
            <EmptyHero icon={SearchX} tone="gray" title="Không có hồ sơ phù hợp" message="Thử từ khoá khác." />
          ) : status === 'pending' ? (
            <EmptyHero icon={UserRoundCheck} title="Không có hồ sơ chờ duyệt" message="Hồ sơ mới người học gửi ở Tìm đồng đội sẽ hiện ở đây." />
          ) : (
            <EmptyHero icon={Inbox} tone="gray" title="Chưa có hồ sơ" message="Đổi sang tab khác để xem." />
          )
        ) : (
          <>
            <DataTable columns={columns} rows={rows} rowKey={(p) => p.user.id} loading={list.isFetching} onRowClick={(p) => navigate(`/learner-profiles/${p.user.id}`)} />
            {total > 0 && <Pagination page={page} pageSize={pageSize} total={total} onPageChange={setPage} onPageSizeChange={setPageSize} />}
          </>
        )}
      </Card>
    </>
  )
}
