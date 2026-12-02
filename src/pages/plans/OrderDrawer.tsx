import { useState, type ReactNode } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { ArrowDownToLine, Ban, CircleCheck, Gem, SearchX, UserRound } from 'lucide-react'
import { ApiError, errorMessage, orderApi } from '@/api'
import { HistoryButton } from '@/components/history/HistoryButton'
import { Badge, Button, Dialog, Drawer, EmptyHero, ErrorState, Field, KeyValueGrid, Loading, Textarea, type KeyValueItem } from '@/components/ui'
import { useToast } from '@/contexts/toast'
import { queryKeys } from '@/lib/queryClient'
import type { AdminOrder } from '@/types'
import { formatDateTime, formatVnd } from '@/utils/format'
import { canCancelOrder, canConfirmOrder, ORDER_ACTION, ORDER_PROVIDER, ORDER_STATUS, orderCycle, orderPeriodEnd } from './planLabels'
import '@/styles/billing.css'

const NOTE_MIN = 5
const NOTE_MAX = 500

type Handling = 'confirm' | 'cancel'

/** Chi tiết đơn + xử lý tay: xác nhận đã nhận tiền, huỷ (cả hai bắt buộc ghi chú) */
export function OrderDrawer({ id, initial, onClose }: { id: string; initial?: AdminOrder; onClose(): void }) {
  const navigate = useNavigate()
  const detail = useQuery({
    queryKey: queryKeys.order(id),
    queryFn: ({ signal }) => orderApi.get(id, signal),
    placeholderData: initial,
  })
  const [handling, setHandling] = useState<Handling | null>(null)
  const o = detail.data
  const notFound = detail.error instanceof ApiError && detail.error.status === 404

  const status = o && <Badge tone={ORDER_STATUS[o.status]?.tone ?? 'gray'}>{ORDER_STATUS[o.status]?.label ?? o.status}</Badge>

  return (
    <>
      <Drawer
        open
        size="lg"
        title={o ? `Đơn ${o.code}` : 'Đơn hàng'}
        subtitle={status}
        // Hộp thoại ghi chú đang mở thì Esc chỉ đóng hộp thoại
        onClose={() => !handling && onClose()}
        footerLeft={o && <HistoryButton entityType="order" entityId={o.id} label={o.code} />}
        footer={
          o && (
            <>
              {canCancelOrder(o) && (
                <Button variant="danger-outline" icon={Ban} onClick={() => setHandling('cancel')}>
                  Huỷ đơn
                </Button>
              )}
              {canConfirmOrder(o) && (
                <Button variant="primary" icon={CircleCheck} onClick={() => setHandling('confirm')}>
                  Xác nhận đã nhận tiền
                </Button>
              )}
            </>
          )
        }
      >
        {o ? (
          <OrderBody
            o={o}
            links={
              <div className="row">
                <Button size="sm" icon={Gem} onClick={() => navigate(`/plans/${o.planId}`)}>
                  Xem gói
                </Button>
                <Button size="sm" icon={ArrowDownToLine} onClick={() => navigate(`/bank-transactions?order=${o.id}`)}>
                  Giao dịch ngân hàng
                </Button>
                <Button size="sm" icon={UserRound} onClick={() => navigate(`/users/${o.user.id}`)}>
                  Xem người mua
                </Button>
              </div>
            }
          />
        ) : detail.isError ? (
          notFound ? (
            <EmptyHero icon={SearchX} tone="gray" title="Không tìm thấy đơn hàng" message="Đơn có thể đã bị xoá." actions={<Button onClick={onClose}>Đóng</Button>} />
          ) : (
            <ErrorState error={detail.error} onRetry={() => detail.refetch()} />
          )
        ) : (
          <Loading />
        )}
      </Drawer>
      {o && handling && <HandleDialog key={handling} order={o} handling={handling} onClose={() => setHandling(null)} />}
    </>
  )
}

function OrderBody({ o, links }: { o: AdminOrder; links: ReactNode }) {
  const items: KeyValueItem[] = [
    { label: 'Người mua', value: o.user.fullName },
    { label: 'Email', value: <a href={`mailto:${o.user.email}`}>{o.user.email}</a> },
    {
      label: 'Gói',
      value: (
        <>
          {o.planName} <span className="code-tag">{o.planCode}</span>
        </>
      ),
    },
    { label: 'Chu kỳ', value: orderCycle(o) },
    { label: 'Loại giao dịch', value: ORDER_ACTION[o.action]?.label ?? o.action },
    { label: 'Hình thức thanh toán', value: ORDER_PROVIDER[o.provider] ?? o.provider },
    { label: 'Tạo lúc', value: formatDateTime(o.createdAt) },
    { label: 'Hạn thanh toán', value: formatDateTime(o.expiresAt) },
    { label: 'Thanh toán lúc', value: formatDateTime(o.paidAt) },
    { label: 'Bắt đầu hiệu lực', value: formatDateTime(o.periodStart) },
    { label: 'Hết hạn gói', value: orderPeriodEnd(o) },
    { label: 'Người xử lý', value: o.handledBy?.fullName ?? 'Tự động' },
    ...(o.failReason ? [{ label: 'Lý do', value: o.failReason, state: 'bad' as const }] : []),
  ]
  return (
    <>
      <dl className="order-amounts">
        <div>
          <dt>Giá chu kỳ</dt>
          <dd>{formatVnd(o.price)}</dd>
        </div>
        <div className="credit">
          <dt>Khấu trừ phần chưa dùng của gói cũ</dt>
          <dd>{o.credit > 0 ? `-${formatVnd(o.credit)}` : formatVnd(0)}</dd>
        </div>
        <div className="total">
          <dt>Số tiền phải trả</dt>
          <dd>{formatVnd(o.amount)}</dd>
        </div>
      </dl>
      <KeyValueGrid columns={2} items={items} />
      <div className="mt16">
        <div className="form-card-title">Ghi chú xử lý</div>
        <p className="order-note">{o.note || <span className="mo">Chưa có ghi chú</span>}</p>
      </div>
      <div className="mt16">{links}</div>
    </>
  )
}

function HandleDialog({ order, handling, onClose }: { order: AdminOrder; handling: Handling; onClose(): void }) {
  const toast = useToast()
  const queryClient = useQueryClient()
  const [note, setNote] = useState('')
  const [error, setError] = useState<string | null>(null)
  const confirm = handling === 'confirm'

  const mutation = useMutation({
    mutationFn: (text: string) => (confirm ? orderApi.confirm(order.id, text) : orderApi.cancel(order.id, text)),
    onSuccess: (saved) => {
      queryClient.setQueryData(queryKeys.order(order.id), saved)
      queryClient.invalidateQueries({ queryKey: queryKeys.orders })
      // Kích hoạt gói: hạn Premium của người mua và số người đang dùng gói đổi theo
      queryClient.invalidateQueries({ queryKey: queryKeys.users })
      queryClient.invalidateQueries({ queryKey: queryKeys.plans })
      toast.success(confirm ? `Đã xác nhận thanh toán đơn ${saved.code}` : `Đã huỷ đơn ${saved.code}`)
      onClose()
    },
    onError: (err) => {
      if (err instanceof ApiError && err.fieldErrors.note) return setError(err.fieldErrors.note)
      if (!(err instanceof ApiError) || err.status !== 409) return setError(errorMessage(err))
      toast.error(errorMessage(err))
      // Đơn vừa đổi trạng thái (khách vừa trả tiền, hết hạn…): tải lại rồi đóng
      queryClient.invalidateQueries({ queryKey: queryKeys.orders })
      onClose()
    },
  })

  const submit = () => {
    const text = note.trim()
    if (text.length < NOTE_MIN) return setError(`Nhập ghi chú, tối thiểu ${NOTE_MIN} ký tự`)
    setError(null)
    mutation.mutate(text)
  }

  return (
    <Dialog
      open
      title={confirm ? 'Xác nhận đã nhận tiền?' : 'Huỷ đơn hàng?'}
      description={
        confirm ? (
          <>
            Chỉ xác nhận khi đã thấy <b>{formatVnd(order.amount)}</b> của đơn <b>{order.code}</b> trong sao kê. Gói <b>{order.planName}</b> được kích hoạt ngay cho{' '}
            <b>{order.user.fullName}</b> và email xác nhận được gửi đi.
          </>
        ) : (
          <>
            Đơn <b>{order.code}</b> của <b>{order.user.fullName}</b> sẽ chuyển sang đã huỷ, khách không thanh toán được nữa.
          </>
        )
      }
      submitLabel={confirm ? 'Xác nhận' : 'Huỷ đơn'}
      danger={!confirm}
      busy={mutation.isPending}
      onClose={onClose}
      onSubmit={submit}
    >
      <Field
        label="Ghi chú"
        htmlFor="order-note"
        required
        error={error ?? undefined}
        hint={confirm ? 'Vd: mã giao dịch, thời điểm nhận tiền. Lưu vào đơn và lịch sử chỉnh sửa.' : 'Vd: khách yêu cầu huỷ. Lưu vào đơn và lịch sử chỉnh sửa.'}
      >
        <Textarea
          id="order-note"
          data-autofocus
          rows={3}
          maxLength={NOTE_MAX}
          value={note}
          invalid={Boolean(error)}
          onChange={(e) => {
            setNote(e.target.value)
            if (error) setError(null)
          }}
        />
      </Field>
    </Dialog>
  )
}
