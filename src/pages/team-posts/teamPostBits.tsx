import { Badge, type Tone } from '@/components/ui'
import type { AdminTeamPost, TeamPostStatus } from '@/types'
import { roleLabel, STATUS_LABEL } from './teamPostLabels'

const STATUS_TONES: Record<TeamPostStatus, Tone> = { open: 'green', closed: 'gray', paused: 'yellow', hidden: 'red' }

export function TeamPostStatusBadge({ status }: { status: TeamPostStatus }) {
  return <Badge tone={STATUS_TONES[status]}>{STATUS_LABEL[status]}</Badge>
}

export function RoleChips({ roles }: { roles: string[] }) {
  if (roles.length === 0) return <span className="mo">-</span>
  return (
    <span className="badge-stack">
      {roles.map((r) => (
        <Badge key={r} tone="blue" noDot>
          {roleLabel(r)}
        </Badge>
      ))}
    </span>
  )
}

/** Tiêu đề + đoạn trích; mô tả đầy đủ xem ở drawer chi tiết */
export function TeamPostCell({ item }: { item: Pick<AdminTeamPost, 'title' | 'excerpt'> }) {
  return (
    <div className="min-w-0 team-post-cell">
      <div className="entity-title case-title">{item.title}</div>
      <div className="entity-sub team-post-excerpt">{item.excerpt}</div>
    </div>
  )
}
