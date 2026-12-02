import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { CircleCheck, Link2, ReceiptText } from 'lucide-react'
import { ApiError, bankTransactionApi, errorMessage } from '@/api'
import { HistoryButton } from '@/components/history/HistoryButton'
import { Badge, Button, Dialog, Drawer, ErrorState, Field, InfoBox, Input, KeyValueGrid, Loading, Textarea, type KeyValueItem } from '@/components/ui'
import { useToast } from '@/contexts/toast'
import { queryKeys } from '@/lib/queryClient'
import { ORDER_STATUS } from '@/pages/plans/planLabels'
import type { BankTransaction } from '@/types'
import { formatDateTime, formatVnd } from '@/utils/format'
import { TX_STATUS } from './bankTransactionLabels'
import '@/styles/billing.css'

type Handling = 'match' | 'resolve'

/** Chi tiết khoản tiền vào + xử lý tay: ghép vào đơn hoặc đánh dấu đã xử lý (hoàn tiền…) */
export function BankTransactionDrawer({ id, initial, onClose }: { id: string; initial?: BankTransaction; onClose(): void }) {
  const navigate = useNavigate()
  const detail = useQuery({ queryKey: queryKeys.bankTransaction(id), queryFn: ({ signal }) => bankTransactionApi.get(id, signal), placeholderData: initial })
  const [handling, setHandling] = useState<Handling | null>(null)
  const t = detail.data

  const items: KeyValueItem[] = t
    ? [
        { label: 'Số tiền', value: formatVnd(t.amount) },
        { label: 'Thời gian', value: formatDateTime(t.transactedAt) },
        { label: 'Ngân hàng', value: t.bankName ?? '-' },
        { label: 'Tài khoản nhận', value: t.subAccount ? `${t.accountNumber} (${t.subAccount})` : t.accountNumber || '-' },
        { label: 'Mã tham chiếu', value: t.reference ?? '-' },
        { label: 'Nguồn', value: t.source === 'webhook' ? 'Webhook SePay' : 'Quét bù' },
        ...(t.handledBy ? [{ label: 'Người xử lý', value: `${t.handledBy.fullName}, ${formatDateTime(t.handledAt)}` }] : []),
        ...(t.note ? [{ label: 'Ghi chú xử lý', value: t.note }] : []),
      ]
    : []

  return (
    <>
      <Drawer
        open
        size="lg"
        title="Giao dịch ngân hàng"
        subtitle={t && <Badge tone={TX_STATUS[t.status].tone}>{TX_STATUS[t.status].label}</Badge>}
        onClose={() => !handling && onClose()}
        footerLeft={t && <HistoryButton entityType="bank_transaction" entityId={t.id} label={t.content} />}
        footer={
          t && (
            <>
              {t.status === 'review' && (
                <Button icon={CircleCheck} onClick={() => setHandling('resolve')}>
                  Đánh dấu đã xử lý
                </Button>
              )}
              {t.status === 'review' && t.order?.status !== 'paid' && (
                <Button variant="primary" icon={Link2} onClick={() => setHandling('match')}>
                  Ghép vào đơn
                </Button>
              )}
            </>
          )
        }
      >
        {t ? (
          <>
            {t.status === 'review' && t.reason && <InfoBox>{t.reason}</InfoBox>}
            <div className="form-card-title">Nội dung chuyển khoản</div>
            <p className="order-note">{t.content || <span className="mo">Không có nội dung</span>}</p>
            <div className="mt16">
              <KeyValueGrid columns={2} items={items} />
            </div>
            {t.order && (
              <div className="mt16">
                <div className="form-card-title">Đơn hàng</div>
                <KeyValueGrid
                  columns={2}
                  items={[
                    { label: 'Mã đơn', value: <span className="code-tag">{t.order.code}</span> },
                    { label: 'Trạng thái đơn', value: ORDER_STATUS[t.order.status]?.label ?? t.order.status },
                    { label: 'Người mua', value: `${t.order.userName} (${t.order.userEmail})` },
                    { label: 'Gói', value: `${t.order.planName}, ${formatVnd(t.order.amount)}` },
                  ]}
                />
                <div className="mt16">
                  <Button size="sm" icon={ReceiptText} onClick={() => navigate(`/orders?order=${t.order?.id}`)}>
                    Xem đơn
                  </Button>
                </div>
              </div>
            )}
          </>
        ) : detail.isError ? (
          <ErrorState error={detail.error} onRetry={() => detail.refetch()} />
        ) : (
          <Loading />
        )}
      </Drawer>
      {t && handling && <HandleDialog key={handling} tx={t} handling={handling} onClose={() => setHandling(null)} />}
    </>
  )
}

function HandleDialog({ tx, handling, onClose }: { tx: BankTransaction; handling: Handling; onClose(): void }) {
  const toast = useToast()
  const queryClient = useQueryClient()
  const [code, setCode] = useState(tx.order?.code ?? '')
  const [note, setNote] = useState('')
  const [errors, setErrors] = useState<{ code?: string; note?: string }>({})
  const match = handling === 'match'

  const mutation = useMutation({
    mutationFn: () => (match ? bankTransactionApi.match(tx.id, code.trim(), note.trim()) : bankTransactionApi.resolve(tx.id, note.trim())),
    onSuccess: (saved) => {
      queryClient.setQueryData(queryKeys.bankTransaction(tx.id), saved)
      for (const queryKey of [queryKeys.bankTransactions, queryKeys.orders, queryKeys.users, queryKeys.plans]) queryClient.invalidateQueries({ queryKey })
      toast.success(match ? `Đã ghép vào đơn ${saved.order?.code ?? ''} và kích hoạt gói` : 'Đã đánh dấu đã xử lý')
      onClose()
    },
    onError: (err) => {
      if (match && err instanceof ApiError && err.status === 404) return setErrors({ code: 'Không có đơn với mã này' })
      setErrors({ note: errorMessage(err) })
    },
  })
  const submit = () => {
    const e = { code: match && code.trim().length < 3 ? 'Nhập mã đơn' : undefined, note: note.trim().length < 5 ? 'Nhập ghi chú, tối thiểu 5 ký tự' : undefined }
    setErrors(e)
    if (!e.code && !e.note) mutation.mutate()
  }

  return (
    <Dialog
      open
      title={match ? 'Ghép giao dịch vào đơn?' : 'Đánh dấu đã xử lý?'}
      description={
        match ? (
          <>
            Khoản <b>{formatVnd(tx.amount)}</b> được tính cho đơn và gói kích hoạt ngay, kể cả khi số tiền lệch. Kiểm tra kỹ trước khi ghép.
          </>
        ) : (
          'Dùng khi đã hoàn tiền hoặc khoản này không liên quan đơn nào. Không kích hoạt gói.'
        )
      }
      submitLabel={match ? 'Ghép đơn' : 'Đã xử lý'}
      busy={mutation.isPending}
      onClose={onClose}
      onSubmit={submit}
    >
      {match && (
        <Field label="Mã đơn" htmlFor="tx-code" required error={errors.code}>
          <Input id="tx-code" className="mono" placeholder="Vd: CACE-7F3K9Q" invalid={Boolean(errors.code)} value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} />
        </Field>
      )}
      <Field label="Ghi chú" htmlFor="tx-note" required error={errors.note} hint="Lưu vào giao dịch và lịch sử chỉnh sửa">
        <Textarea id="tx-note" rows={3} maxLength={500} invalid={Boolean(errors.note)} value={note} onChange={(e) => setNote(e.target.value)} />
      </Field>
    </Dialog>
  )
}
