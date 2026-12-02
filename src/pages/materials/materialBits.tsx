import { Badge } from '@/components/ui'
import type { MaterialAccess, MaterialStatus } from '@/types/library'
import { STATUS_LABEL } from './materialLabels'

export function AccessBadge({ access }: { access: MaterialAccess }) {
  return access === 'free' ? (
    <Badge tone="green" noDot>
      Free
    </Badge>
  ) : (
    <Badge tone="yellow" noDot>
      Trả phí
    </Badge>
  )
}

export function MaterialStatusBadge({ status }: { status: MaterialStatus }) {
  return <Badge tone={status === 'published' ? 'green' : 'gray'}>{STATUS_LABEL[status]}</Badge>
}
