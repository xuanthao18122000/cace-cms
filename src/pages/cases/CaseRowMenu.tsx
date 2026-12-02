import { useNavigate } from 'react-router-dom'
import { Ellipsis, EyeOff, ExternalLink, Pencil, Send, Star, StarOff, Trash2 } from 'lucide-react'
import { HistoryMenuItem } from '@/components/history/HistoryButton'
import { DropdownMenu, IconButton, MenuDivider, MenuItem } from '@/components/ui'
import type { AdminCaseItem } from '@/types'
import { CASE_KIND, type CaseKind } from './caseKind'
import type { CaseActions } from './useCaseActions'

export function CaseRowMenu({ item, actions, kind }: { item: AdminCaseItem; actions: CaseActions; kind: CaseKind }) {
  const navigate = useNavigate()
  const published = item.status === 'published'
  return (
    <DropdownMenu
      label={`Thao tác với ${item.title}`}
      trigger={({ open, toggle }) => <IconButton icon={Ellipsis} label="Thao tác" plain aria-haspopup="menu" aria-expanded={open} onClick={toggle} />}
    >
      <MenuItem icon={Pencil} onSelect={() => navigate(`${CASE_KIND[kind].path}/${item.id}`)}>
        Sửa
      </MenuItem>
      {published && (
        <MenuItem icon={ExternalLink} onSelect={() => actions.openOnWeb(item)}>
          Xem trên web
        </MenuItem>
      )}
      <MenuItem icon={published ? EyeOff : Send} onSelect={() => actions.togglePublish(item)}>
        {published ? 'Ẩn' : 'Xuất bản'}
      </MenuItem>
      <MenuItem icon={item.isFeatured ? StarOff : Star} onSelect={() => actions.toggleFeatured(item)}>
        {item.isFeatured ? 'Bỏ nổi bật' : 'Đánh dấu nổi bật'}
      </MenuItem>
      <HistoryMenuItem entityType="case" entityId={item.id} label={item.title} />
      <MenuDivider />
      <MenuItem icon={Trash2} danger onSelect={() => actions.askDelete(item)}>
        Xoá
      </MenuItem>
    </DropdownMenu>
  )
}
