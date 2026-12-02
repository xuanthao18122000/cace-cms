import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { Gem, Pencil, Plus, ReceiptText, Trash2 } from 'lucide-react'
import { errorMessage, planApi } from '@/api'
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  DataTable,
  EmptyHero,
  ErrorState,
  IconButton,
  PageHeader,
  RowActions,
  Tooltip,
  type Column,
} from '@/components/ui'
import { useToast } from '@/contexts/toast'
import { usePlanPermissionsQuery, usePlansQuery } from '@/hooks/queries'
import { queryKeys } from '@/lib/queryClient'
import type { Plan } from '@/types'
import { formatNumber, formatVnd } from '@/utils/format'
import { activePrices, cycleLabel, planCaseLimit } from './planLabels'
import '@/styles/billing.css'

/** Gói dịch vụ: Free (mặc định) / Pro / Plus…, mỗi gói một bộ quyền */
export function PlansPage() {
  const toast = useToast()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const list = usePlansQuery()
  const perms = usePlanPermissionsQuery()
  const rows = list.data ?? []
  const permLabel = new Map((perms.data ?? []).map((p) => [p.code, p.label]))

  const [deleting, setDeleting] = useState<Plan | null>(null)

  // Đổi gói mặc định ảnh hưởng gói khác, nên tải lại cả danh sách
  const invalidate = () => queryClient.invalidateQueries({ queryKey: queryKeys.plans })

  const remove = useMutation({
    mutationFn: (p: Plan) => planApi.remove(p.id),
    onSuccess: (_, p) => {
      invalidate()
      setDeleting(null)
      toast.success(`Đã xoá gói ${p.name}`)
    },
    onError: (err) => {
      setDeleting(null)
      toast.error(errorMessage(err))
    },
  })

  const columns: Column<Plan>[] = [
    {
      key: 'name',
      header: 'Gói',
      main: true,
      render: (p) => (
        <span>
          <span className="entity-title">
            {p.name} <span className="code-tag">{p.code}</span>
          </span>
          <span className="entity-sub">EN: {p.nameEn || 'chưa có'}</span>
        </span>
      ),
    },
    {
      key: 'price',
      header: 'Chu kỳ giá',
      className: 'nowrap',
      render: (p) => {
        const prices = activePrices(p)
        if (prices.length === 0) return p.isDefault ? <b>Miễn phí</b> : <span className="mo">Chưa có chu kỳ đang bật</span>
        return (
          <span className="price-lines">
            {prices.map((x) => (
              <span key={x.id}>
                <b className="num">{formatVnd(x.price)}</b>
                {x.compareAtPrice !== null && <del className="num">{formatVnd(x.compareAtPrice)}</del>}
                <span className="mo">/ {cycleLabel(x.interval, x.intervalCount).toLowerCase()}</span>
                {x.isDefault && (
                  <Badge tone="purple" noDot>
                    Chọn sẵn
                  </Badge>
                )}
              </span>
            ))}
          </span>
        )
      },
    },
    { key: 'tier', header: 'Bậc', className: 'is-num', hideOnMobile: true, render: (p) => <span className="num">{p.tier}</span> },
    { key: 'caseLimit', header: 'Lượt giải', className: 'nowrap', render: (p) => <span className="num">{planCaseLimit(p)}</span> },
    {
      key: 'perms',
      header: 'Quyền',
      skeleton: 'badge',
      hideOnMobile: true,
      render: (p) =>
        p.permissions.length ? (
          <span className="chip-list">
            {p.permissions.map((code) => (
              <Badge key={code} tone="blue" noDot>
                {permLabel.get(code) ?? code}
              </Badge>
            ))}
          </span>
        ) : (
          <span className="mo">Chỉ quyền cơ bản</span>
        ),
    },
    {
      key: 'users',
      header: 'Đang dùng',
      className: 'is-num',
      render: (p) => (p.isDefault ? <span className="mo">-</span> : <b className="num">{formatNumber(p.activeUsers)}</b>),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      skeleton: 'badge',
      render: (p) => (
        <span className="chip-list">
          {p.isActive ? <Badge tone="green">Đang bật</Badge> : <Badge tone="gray">Đã tắt</Badge>}
          {p.isDefault && <Badge tone="purple">Mặc định</Badge>}
          {p.isHighlighted && <Badge tone="orange">Nổi bật</Badge>}
        </span>
      ),
    },
    {
      key: 'actions',
      header: <span className="sr-only">Thao tác</span>,
      className: 'actions',
      skeleton: 'none',
      render: (p) => {
        const blocker = p.isDefault ? 'Không xoá được gói mặc định' : null
        return (
          <RowActions>
            <IconButton icon={Pencil} label={`Sửa ${p.name}`} onClick={() => navigate(`/plans/${p.id}`)} />
            <Tooltip text={blocker}>
              <IconButton icon={Trash2} label={blocker ?? `Xoá ${p.name}`} danger disabled={Boolean(blocker)} onClick={() => setDeleting(p)} />
            </Tooltip>
          </RowActions>
        )
      },
    },
  ]

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Người dùng' }]}
        title="Gói dịch vụ"
        subtitle="Chu kỳ giá, bậc và quyền của từng gói hiển thị ở trang Bảng giá trên web"
        actions={
          <>
            <Button icon={ReceiptText} onClick={() => navigate('/orders')}>
              Xem đơn hàng
            </Button>
            <Button variant="primary" icon={Plus} onClick={() => navigate('/plans/new')}>
              Thêm gói
            </Button>
          </>
        }
      />

      <Card>
        {list.isError && !list.data ? (
          <ErrorState error={list.error} onRetry={() => list.refetch()} />
        ) : !list.isPending && rows.length === 0 ? (
          <EmptyHero
            icon={Gem}
            title="Chưa có gói nào"
            message="Tạo gói miễn phí mặc định trước, sau đó thêm các gói trả phí."
            actions={
              <Button variant="primary" icon={Plus} onClick={() => navigate('/plans/new')}>
                Thêm gói
              </Button>
            }
          />
        ) : (
          <DataTable
            columns={columns}
            rows={rows}
            rowKey={(p) => p.id}
            loading={list.isFetching}
            skeletonRows={3}
            onRowClick={(p) => navigate(`/plans/${p.id}`)}
            isRowDimmed={(p) => !p.isActive}
          />
        )}
      </Card>

      <ConfirmDialog
        open={deleting !== null}
        title="Xoá gói?"
        message={
          <>
            Xoá gói <b>{deleting?.name}</b>. Gói đã có đơn hàng thì không xoá được - khi đó hãy tắt gói để ẩn khỏi trang Bảng giá.
          </>
        }
        confirmLabel="Xoá"
        danger
        busy={remove.isPending}
        onClose={() => setDeleting(null)}
        onConfirm={() => deleting && remove.mutate(deleting)}
      />
    </>
  )
}
