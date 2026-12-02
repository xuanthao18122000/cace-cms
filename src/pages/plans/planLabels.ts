import type { Tone } from '@/components/ui'
import type { AdminOrder, CaseLimitPeriod, OrderAction, OrderProvider, OrderStatus, Plan, PlanInterval, PlanPrice } from '@/types'
import { formatDateTime, formatNumber, formatVnd } from '@/utils/format'

/** Mốc hạn của gói trọn đời (năm 9999). */
export const isLifetime = (iso: string | null | undefined) => !!iso && new Date(iso).getUTCFullYear() >= 9999

/* ---------- Chu kỳ giá ---------- */

export const INTERVAL_LABEL: Record<PlanInterval, string> = { day: 'Ngày', month: 'Tháng', year: 'Năm', lifetime: 'Trọn đời' }
export const INTERVAL_OPTIONS = (Object.keys(INTERVAL_LABEL) as PlanInterval[]).map((v) => ({ value: v, label: INTERVAL_LABEL[v] }))

/** "30 ngày", "3 tháng", "1 năm", "Trọn đời" */
export const cycleLabel = (interval: PlanInterval, count: number) =>
  interval === 'lifetime' ? INTERVAL_LABEL.lifetime : `${formatNumber(count)} ${(INTERVAL_LABEL[interval] ?? interval).toLowerCase()}`

type Cycle = Pick<PlanPrice, 'interval' | 'intervalCount' | 'price'>

/** Giá quy về một tháng (30 ngày); null = trọn đời hoặc thiếu dữ liệu */
export function monthlyPrice({ interval, intervalCount, price }: Cycle): number | null {
  if (!(price > 0) || !(intervalCount > 0)) return null
  if (interval === 'day') return Math.round((price / intervalCount) * 30)
  if (interval === 'month') return Math.round(price / intervalCount)
  if (interval === 'year') return Math.round(price / (intervalCount * 12))
  return null
}

/** Chu kỳ đang bật, theo thứ tự hiển thị */
export const activePrices = (p: Pick<Plan, 'prices'>) => (p.prices ?? []).filter((x) => x.isActive).sort((a, b) => a.sortOrder - b.sortOrder)

/** "99.000 ₫ / 1 tháng" */
export const priceLine = (p: Cycle) => `${formatVnd(p.price)} / ${cycleLabel(p.interval, p.intervalCount).toLowerCase()}`

/** Mọi chu kỳ đang bật trên một dòng, dùng trong ô chọn gói */
export const planPriceLine = (p: Pick<Plan, 'prices' | 'isDefault'>) => {
  const prices = activePrices(p)
  if (prices.length) return prices.map(priceLine).join(' · ')
  return p.isDefault ? 'Miễn phí' : 'Chưa có chu kỳ giá'
}

/* ---------- Lượt giải ---------- */

export const CASE_LIMIT_PERIODS: { value: CaseLimitPeriod; label: string; description: string }[] = [
  { value: 'total', label: 'Tổng cộng', description: 'Tính mọi bài đã bắt đầu của tài khoản' },
  { value: 'month', label: 'Mỗi tháng', description: 'Tính lại từ đầu mỗi tháng dương lịch' },
]

/** "3 lượt", "20 lượt/tháng", "Không giới hạn" */
export const planCaseLimit = (p: Pick<Plan, 'caseLimit' | 'caseLimitPeriod'>) =>
  p.caseLimit == null ? 'Không giới hạn' : `${formatNumber(p.caseLimit)} lượt${p.caseLimitPeriod === 'month' ? '/tháng' : ''}`

/* ---------- Đơn hàng ---------- */

export const ORDER_STATUSES: OrderStatus[] = ['pending', 'paid', 'failed', 'expired', 'cancelled']

export const ORDER_STATUS: Record<OrderStatus, { label: string; tone: Tone }> = {
  pending: { label: 'Chờ thanh toán', tone: 'yellow' },
  paid: { label: 'Đã thanh toán', tone: 'green' },
  failed: { label: 'Thất bại', tone: 'red' },
  expired: { label: 'Hết hạn', tone: 'orange' },
  cancelled: { label: 'Đã huỷ', tone: 'gray' },
}

export const ORDER_ACTION: Record<OrderAction, { label: string; tone: Tone }> = {
  new: { label: 'Mua mới', tone: 'blue' },
  renew: { label: 'Gia hạn', tone: 'green' },
  upgrade: { label: 'Nâng gói', tone: 'purple' },
  downgrade: { label: 'Hạ gói', tone: 'orange' },
  switch: { label: 'Đổi gói', tone: 'mute' },
}

export const ORDER_PROVIDER: Record<OrderProvider, string> = {
  qr: 'Chuyển khoản QR',
  sepay: 'SePay tự xác nhận',
  mock: 'Giả lập',
  free: 'Khấu trừ hết, không phải trả',
  manual: 'Xác nhận tay',
}

export const orderCycle = (o: Pick<AdminOrder, 'interval' | 'intervalCount'>) => cycleLabel(o.interval, o.intervalCount)

/** Hạn gói của đơn: "Trọn đời" / ngày giờ / "-" */
export const orderPeriodEnd = (o: Pick<AdminOrder, 'lifetime' | 'periodEnd'>) =>
  o.periodEnd ? (o.lifetime || isLifetime(o.periodEnd) ? 'Trọn đời' : formatDateTime(o.periodEnd)) : '-'

/** Xử lý tay được (xác nhận / huỷ): đơn chưa thanh toán và chưa huỷ */
export const canConfirmOrder = (o: Pick<AdminOrder, 'status'>) => o.status === 'pending' || o.status === 'expired' || o.status === 'failed'
export const canCancelOrder = canConfirmOrder
