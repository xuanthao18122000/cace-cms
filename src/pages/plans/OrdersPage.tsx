import { useState } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'
import { ReceiptText, SearchX } from 'lucide-react'
import { orderApi } from '@/api'
import {
  Badge,
  Button,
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
  Select,
  type Column,
} from '@/components/ui'
import { useDebounce } from '@/hooks/useDebounce'
import { queryKeys } from '@/lib/queryClient'
import type { AdminOrder, OrderListQuery, OrderStatus } from '@/types'
import { formatDateTime, formatNumber, formatRelative, formatVnd } from '@/utils/format'
import { OrderDrawer } from './OrderDrawer'
import { ORDER_ACTION, ORDER_PROVIDER, ORDER_STATUS, ORDER_STATUSES, orderCycle, orderPeriodEnd } from './planLabels'

/** Đơn mua gói từ trang Bảng giá trên web: xem, xác nhận đã nhận tiền, huỷ */
export function OrdersPage() {
  // Đơn đang mở nằm trên URL để mở thẳng được từ lịch sử chỉnh sửa (/orders?order=…)
  const [params, setParams] = useSearchParams()
  const viewingId = params.get('order')
  const setViewingId = (id: string | null) => setParams(id ? { order: id } : {}, { replace: true })
  const [status, setStatus] = useState<OrderStatus | ''>('')
  const [search, setSearch] = useState('')
  const [pageSize, setPageSize] = useState(20)
  const debounced = useDebounce(search.trim(), 350)

  const filterKey = `${status}|${debounced}|${pageSize}`
  const [pageState, setPageState] = useState({ key: filterKey, page: 1 })
  const page = pageState.key === filterKey ? pageState.page : 1
  const setPage = (p: number) => setPageState({ key: filterKey, page: p })

  const query: OrderListQuery = { page, pageSize, status: status || undefined, search: debounced || undefined }
  const list = useQuery({
    queryKey: queryKeys.orderList(query),
    queryFn: ({ signal }) => orderApi.list(query, signal),
    placeholderData: keepPreviousData,
  })
  const rows = list.data?.items ?? []
  const total = list.data?.total ?? 0
  const lastPage = Math.max(1, Math.ceil(total / pageSize))
  if (list.data && !list.isPlaceholderData && page > lastPage) setPage(lastPage)

  const columns: Column<AdminOrder>[] = [
    { key: 'code', header: 'Mã đơn', className: 'nowrap', render: (o) => <span className="code-tag">{o.code}</span> },
    {
      key: 'user',
      header: 'Người mua',
      main: true,
      skeleton: 'entity',
      render: (o) => <EntityCell title={o.user.fullName} subtitle={o.user.email} avatarName={o.user.fullName} compact />,
    },
    {
      key: 'plan',
      header: 'Gói',
      render: (o) => (
        <span>
          <span className="entity-title">{o.planName}</span>
          <span className="entity-sub">{orderCycle(o)}</span>
        </span>
      ),
    },
    {
      key: 'action',
      header: 'Giao dịch',
      skeleton: 'badge',
      hideOnMobile: true,
      render: (o) => (
        <Badge tone={ORDER_ACTION[o.action]?.tone ?? 'gray'} noDot>
          {ORDER_ACTION[o.action]?.label ?? o.action}
        </Badge>
      ),
    },
    {
      key: 'amount',
      header: 'Số tiền',
      className: 'is-num nowrap',
      render: (o) => (
        <span>
          <b className="num">{formatVnd(o.amount)}</b>
          {o.credit > 0 && <span className="entity-sub num">Khấu trừ {formatVnd(o.credit)}</span>}
        </span>
      ),
    },
    { key: 'provider', header: 'Thanh toán qua', hideOnMobile: true, render: (o) => ORDER_PROVIDER[o.provider] ?? o.provider },
    {
      key: 'status',
      header: 'Trạng thái',
      skeleton: 'badge',
      render: (o) => <Badge tone={ORDER_STATUS[o.status]?.tone ?? 'gray'}>{ORDER_STATUS[o.status]?.label ?? o.status}</Badge>,
    },
    { key: 'paid', header: 'Thanh toán lúc', className: 'nowrap', hideOnMobile: true, render: (o) => formatDateTime(o.paidAt) },
    { key: 'end', header: 'Hết hạn', className: 'nowrap', hideOnMobile: true, render: orderPeriodEnd },
    {
      key: 'created',
      header: 'Tạo lúc',
      className: 'nowrap',
      hideOnMobile: true,
      render: (o) => <span title={formatDateTime(o.createdAt)}>{formatRelative(o.createdAt)}</span>,
    },
  ]

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Người dùng' }]}
        title="Đơn hàng"
        subtitle="Đơn mua, gia hạn và đổi gói từ trang Bảng giá trên web. Bật SePay thì đơn chuyển khoản tự xác nhận, chưa bật thì đối chiếu sao kê rồi xác nhận tay."
      />
      <Card>
        <FilterBar>
          <SearchBox value={search} onChange={setSearch} placeholder="Tìm mã đơn, tên, email" />
          <Select
            variant="chip"
            value={status}
            onChange={(v) => setStatus(v as OrderStatus | '')}
            placeholder="Mọi trạng thái"
            aria-label="Trạng thái"
            options={ORDER_STATUSES.map((s) => ({ value: s, label: ORDER_STATUS[s].label }))}
          />
          {list.data && <ResultCount>{`${formatNumber(total)} đơn`}</ResultCount>}
        </FilterBar>
        {list.isError && !list.data ? (
          <ErrorState error={list.error} onRetry={() => list.refetch()} />
        ) : !list.isPending && rows.length === 0 ? (
          debounced || status ? (
            <EmptyHero
              icon={SearchX}
              tone="gray"
              title="Không có đơn phù hợp"
              message="Thử từ khoá hoặc trạng thái khác."
              actions={
                <Button
                  onClick={() => {
                    setSearch('')
                    setStatus('')
                  }}
                >
                  Xoá bộ lọc
                </Button>
              }
            />
          ) : (
            <EmptyHero icon={ReceiptText} title="Chưa có đơn hàng" message="Đơn mua gói từ trang Bảng giá trên web sẽ hiện ở đây." />
          )
        ) : (
          <>
            <DataTable columns={columns} rows={rows} rowKey={(o) => o.id} loading={list.isFetching} onRowClick={(o) => setViewingId(o.id)} />
            {total > 0 && <Pagination page={page} pageSize={pageSize} total={total} onPageChange={setPage} onPageSizeChange={setPageSize} />}
          </>
        )}
      </Card>
      {viewingId && <OrderDrawer key={viewingId} id={viewingId} initial={rows.find((o) => o.id === viewingId)} onClose={() => setViewingId(null)} />}
    </>
  )
}
