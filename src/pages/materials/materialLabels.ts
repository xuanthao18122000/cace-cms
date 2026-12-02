import { FileText, Link2, Newspaper, PlayCircle } from 'lucide-react'
import type { IconType, SelectOption } from '@/components/ui'
import type { MaterialAccess, MaterialKind, MaterialStatus } from '@/types/library'

export const MATERIALS_PATH = '/materials'
export const MATERIAL_CATEGORIES_PATH = '/materials/categories'

export const KIND_LABEL: Record<MaterialKind, string> = { pdf: 'PDF', video: 'Video', article: 'Bài viết', link: 'Liên kết' }
export const KIND_ICON: Record<MaterialKind, IconType> = { pdf: FileText, video: PlayCircle, article: Newspaper, link: Link2 }
export const KIND_HINT: Record<MaterialKind, string> = {
  pdf: 'Tải file PDF lên, người học xem và tải về',
  video: 'Dán link YouTube / Vimeo / Google Drive',
  article: 'Viết bài trực tiếp bằng trình soạn thảo',
  link: 'Dẫn sang một trang bên ngoài',
}
export const STATUS_LABEL: Record<MaterialStatus, string> = { draft: 'Bản nháp', published: 'Đã xuất bản' }
export const ACCESS_LABEL: Record<MaterialAccess, string> = { free: 'Free', premium: 'Trả phí' }

export const KIND_OPTIONS: SelectOption[] = (Object.keys(KIND_LABEL) as MaterialKind[]).map((k) => ({ value: k, label: KIND_LABEL[k] }))
export const STATUS_OPTIONS: SelectOption[] = [
  { value: 'draft', label: STATUS_LABEL.draft },
  { value: 'published', label: STATUS_LABEL.published },
]
export const ACCESS_OPTIONS: SelectOption[] = [
  { value: 'free', label: ACCESS_LABEL.free },
  { value: 'premium', label: ACCESS_LABEL.premium },
]

export const materialWebUrl = (webUrl: string, slug: string) => `${webUrl}/kho-tai-lieu/${encodeURIComponent(slug)}`
