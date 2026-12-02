import { useState } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowDownToLine, SearchX, Webhook } from 'lucide-react'
import { bankTransactionApi } from '@/api'
import { Badge, Button, Card, DataTable, EmptyHero, EntityCell, ErrorState, FilterBar, PageHeader, Pagination, ResultCount, SearchBox, Select, type Column, type Tone } from '@/components/ui'
import { useDebounce } from '@/hooks/useDebounce'
import { queryKeys } from '@/lib/queryClient'
import type { BankTransaction, BankTransactionQuery, BankTransactionStatus } from '@/types'
import { formatDateTime, formatNumber, formatVnd } from '@/utils/format'
import { BankTransactionDrawer } from './BankTransactionDrawer'
import { TX_STATUS } from './bankTransactionLabels'

/** Tiền vào do SePay báo: khoản nào tự khớp đơn, khoản nào cần xử lý tay (chỉ admin) */
export function BankTransactionsPage() {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const viewingId = params.get('tx')
  const orderId = params.get('order')
  const setParam = (key: 'tx' | 'order', value: string | null) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (value) next.set(key, value)
        else next.delete(key)
        return next
      },
      { replace: true },
    )
  const [status, setStatus] = useState<BankTransactionStatus | ''>('')
  const [search, setSearch] = useState('')
  const [pageSize, setPageSize] = useState(20)
  const debounced = useDebounce(search.trim(), 350)
  const filterKey = `${status}|${debounced}|${pageSize}|${orderId ?? ''}`
  const [pageState, setPageState] = useState({ key: filterKey, page: 1 })
  const page = pageState.key === filterKey ? pageState.page : 1
  const setPage = (p: number) => setPageState({ key: filterKey, page: p })

  const query: BankTransactionQuery = { page, pageSize, status: status || undefined, search: debounced || undefined, orderId: orderId ?? undefined }
  const list = useQuery({
    queryKey: queryKeys.bankTransactionList(query),
    queryFn: ({ signal }) => bankTransactionApi.list(query, signal),
    placeholderData: keepPreviousData,
  })
  const rows = list.data?.items ?? []
  const total = list.data?.total ?? 0
  const lastPage = Math.max(1, Math.ceil(total / pageSize))
  if (list.data && !list.isPlaceholderData && page > lastPage) setPage(lastPage)
  const filtered = Boolean(debounced || status || orderId)
  const clear = () => {
    setSearch('')
    setStatus('')
    setParam('order', null)
  }

  const columns: Column<BankTransaction>[] = [
    { key: 'at', header: 'Thời gian', className: 'nowrap', render: (t) => formatDateTime(t.transactedAt) },
    { key: 'amount', header: 'Số tiền', className: 'is-num nowrap', render: (t) => <b className="num">{formatVnd(t.amount)}</b> },
    {
      key: 'content',
      header: 'Nội dung chuyển khoản',
      main: true,
      skeleton: 'entity',
      render: (t) => <EntityCell title={t.content || 'Không có nội dung'} subtitle={[t.bankName, t.reference].filter(Boolean).join(' · ')} compact />,
    },
    {
      key: 'order',
      header: 'Đơn',
      render: (t) =>
        t.order ? (
          <span>
            <span className="code-tag">{t.order.code}</span>
            <span className="entity-sub">{t.order.userName}</span>
          </span>
        ) : (
          <span className="mo">Chưa khớp</span>
        ),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      skeleton: 'badge',
      render: (t) => (
        <span>
          <Badge tone={TX_STATUS[t.status].tone as Tone}>{TX_STATUS[t.status].label}</Badge>
          {t.testMode && (
            <Badge tone="yellow" noDot>
              Thử
            </Badge>
          )}
          {t.reason && t.status === 'review' && <span className="entity-sub">{t.reason}</span>}
        </span>
      ),
    },
  ]

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Người dùng' }]}
        title="Giao dịch ngân hàng"
        subtitle="Mọi khoản tiền vào SePay báo về. Khoản không khớp đơn nằm ở trạng thái Cần xử lý."
        actions={
          <Button icon={Webhook} onClick={() => navigate('/billing-settings/sepay')}>
            Cổng SePay
          </Button>
        }
      />
      <Card>
        <FilterBar>
          <SearchBox value={search} onChange={setSearch} placeholder="Tìm nội dung, mã tham chiếu, mã đơn" />
          <Select
            variant="chip"
            value={status}
            onChange={(v) => setStatus(v as BankTransactionStatus | '')}
            placeholder="Mọi trạng thái"
            aria-label="Trạng thái"
            options={(Object.keys(TX_STATUS) as BankTransactionStatus[]).map((s) => ({ value: s, label: TX_STATUS[s].label }))}
          />
          {orderId && (
            <Button size="sm" onClick={() => setParam('order', null)}>
              Đang lọc theo một đơn, bỏ lọc
            </Button>
          )}
          {list.data && <ResultCount>{`${formatNumber(total)} giao dịch`}</ResultCount>}
        </FilterBar>
        {list.isError && !list.data ? (
          <ErrorState error={list.error} onRetry={() => list.refetch()} />
        ) : !list.isPending && rows.length === 0 ? (
          filtered ? (
            <EmptyHero icon={SearchX} tone="gray" title="Không có giao dịch phù hợp" message="Thử từ khoá hoặc trạng thái khác." actions={<Button onClick={clear}>Xoá bộ lọc</Button>} />
          ) : (
            <EmptyHero icon={ArrowDownToLine} title="Chưa có giao dịch" message="Khi SePay báo có tiền vào, giao dịch sẽ hiện ở đây." />
          )
        ) : (
          <>
            <DataTable columns={columns} rows={rows} rowKey={(t) => t.id} loading={list.isFetching} onRowClick={(t) => setParam('tx', t.id)} />
            {total > 0 && <Pagination page={page} pageSize={pageSize} total={total} onPageChange={setPage} onPageSizeChange={setPageSize} />}
          </>
        )}
      </Card>
      {viewingId && <BankTransactionDrawer key={viewingId} id={viewingId} initial={rows.find((t) => t.id === viewingId)} onClose={() => setParam('tx', null)} />}
    </>
  )
}
