import { useEffect, useRef, type RefObject } from 'react'
import { lockScroll } from '@/utils/scrollLock'

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type=hidden]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/** Các lớp phủ đang mở, lớp trên cùng ở cuối: Esc chỉ đóng lớp trên cùng */
const stack: symbol[] = []

/** Khoá cuộn trang, đóng bằng Esc, giữ Tab trong khung, focus ô đầu tiên khi mở, trả focus khi đóng */
export function useOverlay(open: boolean, onClose: () => void, busy: boolean, panelRef: RefObject<HTMLElement | null>) {
  const closeRef = useRef(onClose)
  const busyRef = useRef(busy)
  useEffect(() => {
    closeRef.current = onClose
    busyRef.current = busy
  })

  useEffect(() => {
    if (!open) return
    const id = Symbol('overlay')
    stack.push(id)
    const prevFocus = document.activeElement as HTMLElement | null
    const onKey = (e: KeyboardEvent) => {
      if (stack[stack.length - 1] !== id) return
      if (e.key === 'Escape' && !busyRef.current) closeRef.current()
      if (e.key === 'Tab') trapTab(e, panelRef.current)
    }
    document.addEventListener('keydown', onKey)
    const unlock = lockScroll()
    const panel = panelRef.current
    const first = panel?.querySelector<HTMLElement>(
      '[data-autofocus], input:not([type=hidden]):not([disabled]):not([type=file]), textarea, .btn-primary, .btn-danger',
    )
    ;(first ?? panel)?.focus()
    return () => {
      stack.splice(stack.indexOf(id), 1)
      document.removeEventListener('keydown', onKey)
      unlock()
      prevFocus?.focus?.()
    }
  }, [open, panelRef])
}

function trapTab(e: KeyboardEvent, panel: HTMLElement | null) {
  // Focus đang ở nơi khác (vd menu vẽ ngoài khung): không can thiệp
  if (!panel?.contains(document.activeElement)) return
  const items = [...panel.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.offsetParent !== null)
  if (items.length === 0) return
  const first = items[0]
  const last = items[items.length - 1]
  const active = document.activeElement
  if (e.shiftKey && (active === first || active === panel)) {
    e.preventDefault()
    last.focus()
  } else if (!e.shiftKey && active === last) {
    e.preventDefault()
    first.focus()
  }
}
