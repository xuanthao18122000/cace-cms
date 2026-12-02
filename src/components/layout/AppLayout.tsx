import { Suspense, useEffect, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import clsx from 'clsx'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { ChevronDown, LogOut, Menu, Search, UserRound } from 'lucide-react'
import { Avatar, ConfirmDialog, DropdownMenu, Icon, IconButton, Kbd, Loading, MenuDivider, MenuHeader, MenuItem } from '@/components/ui'
import { config } from '@/config'
import { useAuth } from '@/contexts/auth'
import { canManageContent, isAdmin } from '@/hooks/useIsAdmin'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { Breadcrumb } from './Breadcrumb'
import { CommandPalette } from './CommandPalette'
import { NAV_GROUPS, pageTitle } from './nav'
import { Sidebar } from './Sidebar'
import { ThemeToggle } from './ThemeToggle'

const COLLAPSE_KEY = 'cace.cms.sidebar-collapsed'
const IS_MAC = /Mac|iPhone|iPad/.test(navigator.userAgent)

const readCollapsed = () => {
  try {
    return localStorage.getItem(COLLAPSE_KEY) === '1'
  } catch {
    return false
  }
}

/** Nhóm tab của mọi trang: mũi tên trái / phải chuyển qua lại giữa các tab */
function moveTabFocus(e: ReactKeyboardEvent) {
  const tab = (e.target as HTMLElement).closest('[role=tab]')
  if (!tab || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return
  const tabs = [...(tab.closest('[role=tablist]')?.querySelectorAll<HTMLElement>('[role=tab]') ?? [])]
  const step = e.key === 'ArrowRight' ? 1 : -1
  e.preventDefault()
  tabs[(tabs.indexOf(tab as HTMLElement) + step + tabs.length) % tabs.length]?.focus()
}

export function AppLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [collapsed, setCollapsed] = useState(readCollapsed)
  // Mở menu điện thoại gắn với trang hiện tại: chuyển trang là tự đóng
  const [navOpenAt, setNavOpenAt] = useState<string | null>(null)
  const [confirmLogout, setConfirmLogout] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const wide = useMediaQuery('(min-width: 901px)')
  const navOpen = navOpenAt === location.pathname && !wide
  const title = pageTitle(location.pathname)

  useEffect(() => {
    document.title = `${title} · ${config.appName}`
  }, [title])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== 'k' || !(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey) return
      e.preventDefault()
      // Đang mở drawer / hộp thoại thì không chen ngang
      setSearchOpen((o) => !o && !document.querySelector('[aria-modal=true]'))
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  if (!user) return null

  const toggleCollapsed = () => {
    setCollapsed((c) => {
      try {
        localStorage.setItem(COLLAPSE_KEY, c ? '0' : '1')
      } catch {
        // bỏ qua
      }
      return !c
    })
  }

  const groups = NAV_GROUPS.filter((g) => (g.access === 'admin' ? isAdmin(user) : g.access === 'content' ? canManageContent(user) : true))

  return (
    <div className={clsx('app', collapsed && 'collapsed', navOpen && 'nav-open')}>
      <a href="#noi-dung" className="skip-link">
        Tới nội dung chính
      </a>
      <Sidebar groups={groups} collapsed={collapsed && wide} open={navOpen} onToggleCollapsed={toggleCollapsed} onClose={() => setNavOpenAt(null)} />
      <div className="sidebar-scrim" onClick={() => setNavOpenAt(null)} aria-hidden="true" />

      <div className="main">
        <header className="topbar">
          <IconButton className="menu-toggle" plain icon={Menu} label="Mở menu" onClick={() => setNavOpenAt(location.pathname)} />
          <Breadcrumb groups={groups} title={title} />
          <div className="topbar-right">
            <button type="button" className="search-trigger" aria-label="Tìm nhanh trang" aria-haspopup="dialog" aria-keyshortcuts="Control+K Meta+K" onClick={() => setSearchOpen(true)}>
              <Icon icon={Search} />
              <span>Tìm nhanh</span>
              <Kbd>{IS_MAC ? '⌘ K' : 'Ctrl K'}</Kbd>
            </button>
            <ThemeToggle />
            <DropdownMenu
              label="Tài khoản"
              trigger={({ open, toggle }) => (
                <button type="button" className="account-btn" aria-label={`Tài khoản ${user.fullName}`} aria-haspopup="menu" aria-expanded={open} onClick={toggle}>
                  <Avatar name={user.fullName} src={user.avatarUrl} size="sm" />
                  <span className="account-meta">
                    <b>{user.fullName}</b>
                    <small>{user.role.name}</small>
                  </span>
                  <Icon icon={ChevronDown} />
                </button>
              )}
            >
              <MenuHeader title={user.fullName} subtitle={user.email} />
              <MenuItem icon={UserRound} onSelect={() => navigate('/profile')}>
                Hồ sơ của tôi
              </MenuItem>
              <MenuDivider />
              <MenuItem icon={LogOut} danger onSelect={() => setConfirmLogout(true)}>
                Đăng xuất
              </MenuItem>
            </DropdownMenu>
          </div>
        </header>
        <main className="page" id="noi-dung" tabIndex={-1} onKeyDown={moveTabFocus}>
          <Suspense fallback={<Loading />}>
            <Outlet />
          </Suspense>
        </main>
      </div>

      {searchOpen && <CommandPalette groups={groups} onClose={() => setSearchOpen(false)} />}
      <ConfirmDialog
        open={confirmLogout}
        title="Đăng xuất?"
        message="Bạn sẽ cần đăng nhập lại để vào trang quản trị."
        confirmLabel="Đăng xuất"
        busy={loggingOut}
        onClose={() => setConfirmLogout(false)}
        onConfirm={async () => {
          setLoggingOut(true)
          await logout()
          navigate('/login', { replace: true })
        }}
      />
    </div>
  )
}
