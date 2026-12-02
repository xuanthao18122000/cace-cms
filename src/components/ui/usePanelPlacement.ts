import { useLayoutEffect, type RefObject } from 'react'

/** Lật bảng chọn lên trên / canh phải khi sắp tràn khỏi màn hình (hoặc khỏi thân drawer) */
export function usePanelPlacement(open: boolean, rootRef: RefObject<HTMLElement | null>, panelRef: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const root = rootRef.current
    const panel = panelRef.current
    if (!open || !root || !panel) return
    panel.classList.remove('up', 'align-end')
    const r = root.getBoundingClientRect()
    const clip = root.closest('.drawer-body')?.getBoundingClientRect()
    const top = Math.max(0, clip?.top ?? 0)
    const bottom = Math.min(window.innerHeight, clip?.bottom ?? window.innerHeight)
    const h = panel.offsetHeight
    if (bottom - r.bottom < h + 12 && r.top - top > h + 12) panel.classList.add('up')
    if (r.left + panel.offsetWidth > document.documentElement.clientWidth - 8 && r.right - panel.offsetWidth > 8) panel.classList.add('align-end')
  }, [open, rootRef, panelRef])
}
