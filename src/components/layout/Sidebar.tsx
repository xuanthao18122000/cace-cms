import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { ChevronDown, ChevronsLeft, ChevronsRight, X } from 'lucide-react'
import { BrandLogo, Icon, IconButton, LogoMark, useTooltip } from '@/components/ui'
import { config } from '@/config'
import type { NavGroup, NavItem } from './nav'

const CLOSED_GROUPS_KEY = 'cace.cms.nav-closed'

function readClosed(): string[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(CLOSED_GROUPS_KEY) ?? '[]')
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []
  } catch {
    return []
  }
}

interface SidebarProps {
  groups: NavGroup[]
  collapsed: boolean
  /** Đang mở dạng ngăn kéo trên màn nhỏ */
  open: boolean
  onToggleCollapsed(): void
  onClose(): void
}

export function Sidebar({ groups, collapsed, open, onToggleCollapsed, onClose }: SidebarProps) {
  const { pathname } = useLocation()
  const [closed, setClosed] = useState(readClosed)
  const ref = useRef<HTMLElement>(null)
  const closeRef = useRef(onClose)
  useEffect(() => {
    closeRef.current = onClose
  })

  const toggleGroup = (label: string) => {
    const next = closed.includes(label) ? closed.filter((l) => l !== label) : [...closed, label]
    setClosed(next)
    try {
      localStorage.setItem(CLOSED_GROUPS_KEY, JSON.stringify(next))
    } catch {
      // bỏ qua
    }
  }

  // Trang đang mở nằm ngoài tầm nhìn (menu dài): cuộn tới
  useEffect(() => {
    ref.current?.querySelector('.nav-link.active')?.scrollIntoView({ block: 'nearest' })
  }, [pathname])

  // Ngăn kéo: Esc để đóng, focus vào trong, trả focus khi đóng
  useEffect(() => {
    if (!open) return
    const prev = document.activeElement as HTMLElement | null
    ref.current?.querySelector<HTMLElement>('.nav-link.active, .nav-link')?.focus({ preventScroll: true })
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && closeRef.current()
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      prev?.focus()
    }
  }, [open])

  return (
    <aside ref={ref} className="sidebar">
      <div className="sidebar-head">
        <Link to="/" className="sidebar-logo" aria-label={`${config.appName} - Trang chủ`}>
          <LogoMark className="sidebar-logo-icon" />
          <span className="sidebar-brand">
            <BrandLogo className="sidebar-wordmark" tone="auto" />
          </span>
        </Link>
        <IconButton className="sidebar-close" plain icon={X} label="Đóng menu" onClick={onClose} />
        <button type="button" className="sidebar-toggle" aria-label={collapsed ? 'Mở rộng menu' : 'Thu gọn menu'} aria-expanded={!collapsed} onClick={onToggleCollapsed}>
          <Icon icon={collapsed ? ChevronsRight : ChevronsLeft} />
        </button>
      </div>
      <nav className="sidebar-nav" aria-label="Điều hướng chính">
        {groups.map((group) => {
          // Thu gọn thì luôn hiện đủ icon
          const shown = collapsed || !closed.includes(group.label)
          return (
            <div key={group.label} className="nav-section">
              <button type="button" className="nav-group" aria-expanded={shown} tabIndex={collapsed ? -1 : undefined} onClick={() => toggleGroup(group.label)}>
                {group.label}
                <Icon icon={ChevronDown} />
              </button>
              {shown && group.items.map((item) => <SidebarLink key={item.to} item={item} collapsed={collapsed} onClick={onClose} />)}
            </div>
          )
        })}
      </nav>
    </aside>
  )
}

function SidebarLink({ item, collapsed, onClick }: { item: NavItem; collapsed: boolean; onClick(): void }) {
  const tip = useTooltip(collapsed ? item.label : null, 'right')
  return (
    <>
      <NavLink to={item.to} end={item.end} className="nav-link" onClick={onClick} {...tip.props}>
        <Icon icon={item.icon} />
        <span>{item.label}</span>
      </NavLink>
      {tip.node}
    </>
  )
}
