import type { Tone } from '@/components/ui'
import type { BankTransactionStatus } from '@/types'

export const TX_STATUS: Record<BankTransactionStatus, { label: string; tone: Tone }> = {
  review: { label: 'Cần xử lý', tone: 'orange' },
  matched: { label: 'Đã khớp đơn', tone: 'green' },
  resolved: { label: 'Đã xử lý', tone: 'gray' },
}
