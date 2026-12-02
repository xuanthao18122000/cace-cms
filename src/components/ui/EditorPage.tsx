import type { ReactNode } from 'react'
import { useBlocker } from 'react-router-dom'
import { useUnsavedChanges } from '@/hooks/useUnsavedChanges'
import { ConfirmDialog } from './Overlay'

/** Hỏi trước khi rời trang lúc còn thay đổi chưa lưu. `canLeave()` = true để đi luôn (vừa tạo / xoá xong). */
export function LeaveGuard({ dirty, canLeave, what }: { dirty: boolean; canLeave?: () => boolean; what: string }) {
  const blocker = useBlocker(({ currentLocation, nextLocation }) => dirty && !canLeave?.() && currentLocation.pathname !== nextLocation.pathname)
  useUnsavedChanges(dirty)
  return (
    <ConfirmDialog
      open={blocker.state === 'blocked'}
      title="Rời trang khi chưa lưu?"
      message={`Các thay đổi chưa lưu của ${what} sẽ mất.`}
      confirmLabel="Rời trang"
      cancelLabel="Ở lại"
      danger
      onConfirm={() => blocker.proceed?.()}
      onClose={() => blocker.reset?.()}
    />
  )
}

/** Thanh lưu dính đáy của trang sửa (`/…/:id`). */
export function SaveBar({ dirty, isNew, children }: { dirty: boolean; isNew?: boolean; children: ReactNode }) {
  return (
    <div className="case-savebar">
      <div className="savebar-info">
        <span className={dirty ? 'save-state dirty' : 'save-state'}>{dirty ? 'Có thay đổi chưa lưu' : isNew ? 'Chưa lưu' : 'Đã lưu'}</span>
      </div>
      {children}
    </div>
  )
}
