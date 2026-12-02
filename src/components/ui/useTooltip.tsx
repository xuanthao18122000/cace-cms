import { useCallback, useEffect, useLayoutEffect, useRef, useState, type FocusEvent, type PointerEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

export type TooltipSide = 'top' | 'right'

interface TooltipHook {
  props: {
    onPointerEnter(e: PointerEvent<HTMLElement>): void
    onPointerLeave(): void
    onFocus(e: FocusEvent<HTMLElement>): void
    onBlur(): void
    onPointerDown(): void
  }
  node: ReactNode
}

/** Tooltip vẽ vào body (không bị khung cuộn cắt). Gắn `props` vào phần tử và vẽ `node` cạnh nó. */
export function useTooltip(text: string | null | undefined, side: TooltipSide = 'top'): TooltipHook {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  const bubble = useRef<HTMLDivElement>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const visible = Boolean(text && anchor)

  const hide = useCallback(() => {
    clearTimeout(timer.current)
    setAnchor(null)
  }, [])
  useEffect(() => () => clearTimeout(timer.current), [])

  useLayoutEffect(() => {
    const el = bubble.current
    if (!visible || !el || !anchor) return
    const r = anchor.getBoundingClientRect()
    const w = el.offsetWidth
    const h = el.offsetHeight
    if (side === 'right') {
      el.style.left = `${r.right + 8}px`
      el.style.top = `${r.top + r.height / 2 - h / 2}px`
    } else {
      el.style.left = `${Math.min(Math.max(8, r.left + r.width / 2 - w / 2), window.innerWidth - w - 8)}px`
      el.style.top = `${r.top - h - 6 > 4 ? r.top - h - 6 : r.bottom + 6}px`
    }
  }, [visible, anchor, side, text])

  useEffect(() => {
    if (!visible) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && hide()
    window.addEventListener('scroll', hide, true)
    document.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('scroll', hide, true)
      document.removeEventListener('keydown', onKey)
    }
  }, [visible, hide])

  return {
    props: {
      onPointerEnter: (e) => {
        // Chạm trên điện thoại không bật tooltip
        if (e.pointerType === 'touch') return
        const el = e.currentTarget
        clearTimeout(timer.current)
        timer.current = setTimeout(() => setAnchor(el), 250)
      },
      onPointerLeave: hide,
      onFocus: (e) => {
        if (e.target.matches(':focus-visible')) setAnchor(e.currentTarget)
      },
      onBlur: hide,
      onPointerDown: hide,
    },
    node: visible
      ? createPortal(
          <div ref={bubble} className="tip-bubble" role="tooltip">
            {text}
          </div>,
          document.body,
        )
      : null,
  }
}
