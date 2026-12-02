import { History } from 'lucide-react'
import { Button, MenuItem, type ButtonVariant } from '@/components/ui'
import { useCanViewHistory, useHistoryDrawer, type HistoryTarget } from './historyContext'

/** Nút mở lịch sử chỉnh sửa: đầu trang, chân drawer, trong thẻ. Tự ẩn khi không có quyền. */
export function HistoryButton({ children = 'Lịch sử', size, variant, ...target }: HistoryTarget & { children?: string; size?: 'md' | 'sm'; variant?: ButtonVariant }) {
  const history = useHistoryDrawer()
  if (!useCanViewHistory(target)) return null
  return (
    <Button icon={History} size={size} variant={variant} title="Xem lịch sử chỉnh sửa" onClick={() => history.open(target)}>
      {children}
    </Button>
  )
}

/** Mục "Lịch sử chỉnh sửa" trong menu dòng */
export function HistoryMenuItem(target: HistoryTarget) {
  const history = useHistoryDrawer()
  if (!useCanViewHistory(target)) return null
  return (
    <MenuItem icon={History} onSelect={() => history.open(target)}>
      Lịch sử chỉnh sửa
    </MenuItem>
  )
}
