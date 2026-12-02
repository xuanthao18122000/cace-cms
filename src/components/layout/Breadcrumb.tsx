import { Link, useLocation } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import { Icon } from '@/components/ui'
import type { NavGroup } from './nav'

/** Nhóm / danh sách / trang, suy từ menu; trang ngoài menu (hồ sơ) chỉ có tiêu đề */
export function Breadcrumb({ groups, title }: { groups: NavGroup[]; title: string }) {
  const { pathname } = useLocation()
  const match = groups
    .flatMap((g) => g.items.map((item) => ({ group: g.label, item })))
    .filter(({ item }) => pathname === item.to || (item.to !== '/' && pathname.startsWith(`${item.to}/`)))
    .sort((a, b) => b.item.to.length - a.item.to.length)[0]

  const crumbs: { label: string; to?: string }[] = []
  // Nhóm trùng tên mục (Người dùng / Người dùng) thì bỏ bớt
  if (match && match.group !== match.item.label) crumbs.push({ label: match.group })
  if (match && match.item.to !== pathname) crumbs.push({ label: match.item.label, to: match.item.to })
  crumbs.push({ label: title })

  return (
    <nav className="breadcrumb" aria-label="Vị trí trang">
      <ol>
        {crumbs.map((c, i) => (
          <li key={c.label + i} aria-current={i === crumbs.length - 1 ? 'page' : undefined}>
            {i > 0 && <Icon icon={ChevronRight} />}
            {c.to ? <Link to={c.to}>{c.label}</Link> : <span>{c.label}</span>}
          </li>
        ))}
      </ol>
    </nav>
  )
}
