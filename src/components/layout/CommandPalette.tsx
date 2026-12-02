import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { createPortal } from 'react-dom'
import clsx from 'clsx'
import { useNavigate } from 'react-router-dom'
import { Search, UserRound } from 'lucide-react'
import { Icon, Kbd, useOverlay } from '@/components/ui'
import { normalizeText } from '@/utils/text'
import type { NavGroup } from './nav'

/** Tìm nhanh trong menu: gõ không dấu vẫn ra, chọn bằng phím */
export function CommandPalette({ groups, onClose }: { groups: NavGroup[]; onClose(): void }) {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const panelRef = useRef<HTMLDivElement>(null)
  const listId = useId()
  useOverlay(true, onClose, false, panelRef)

  const items = useMemo(() => {
    const all = [...groups, { label: 'Tài khoản', items: [{ to: '/profile', label: 'Hồ sơ của tôi', icon: UserRound }] }].flatMap((g) =>
      g.items.map((item) => ({ ...item, group: g.label })),
    )
    const q = normalizeText(query)
    return q ? all.filter((i) => normalizeText(`${i.label} ${i.group} ${i.to}`).includes(q)) : all
  }, [groups, query])

  useEffect(() => {
    panelRef.current?.querySelector('.cmdk-item.active')?.scrollIntoView({ block: 'nearest' })
  }, [active, items])

  const go = (to: string) => {
    onClose()
    navigate(to)
  }

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      const n = items.length
      if (n > 0) setActive((i) => (e.key === 'ArrowDown' ? (i + 1) % n : (i - 1 + n) % n))
    } else if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
      e.preventDefault()
      if (items[active]) go(items[active].to)
    }
  }

  return createPortal(
    <div className="dialog-backdrop cmdk-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={panelRef} className="cmdk" role="dialog" aria-modal="true" aria-label="Tìm nhanh" onKeyDown={onKeyDown}>
        <div className="cmdk-input">
          <Icon icon={Search} />
          <input
            role="combobox"
            aria-expanded="true"
            aria-controls={listId}
            aria-activedescendant={items[active] ? `${listId}-${active}` : undefined}
            aria-label="Tìm trang"
            placeholder="Tìm trang trong menu"
            autoComplete="off"
            spellCheck={false}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setActive(0)
            }}
          />
          <Kbd>Esc</Kbd>
        </div>
        <div className="cmdk-list" role="listbox" id={listId} aria-label="Trang">
          {items.length === 0 && <div className="cmdk-empty">Không có trang nào khớp “{query}”</div>}
          {items.map((item, i) => (
            <div key={item.to} role="presentation">
              {item.group !== items[i - 1]?.group && (
                <div className="cmdk-group" role="presentation">
                  {item.group}
                </div>
              )}
              <div
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === active}
                className={clsx('cmdk-item', i === active && 'active')}
                onMouseMove={() => setActive(i)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => go(item.to)}
              >
                <Icon icon={item.icon} />
                <span>{item.label}</span>
                <code>{item.to}</code>
              </div>
            </div>
          ))}
        </div>
        <div className="cmdk-foot" aria-hidden="true">
          <span>
            <Kbd>↑</Kbd>
            <Kbd>↓</Kbd> di chuyển
          </span>
          <span>
            <Kbd>↵</Kbd> mở trang
          </span>
        </div>
      </div>
    </div>,
    document.body,
  )
}
