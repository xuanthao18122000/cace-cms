/** Kho tài liệu CACE - khớp API `/admin/materials`, `/admin/material-categories` */

export type MaterialKind = 'pdf' | 'video' | 'article' | 'link'
export type MaterialAccess = 'free' | 'premium'
export type MaterialStatus = 'draft' | 'published'

export interface MaterialCategory {
  id: string
  name: string
  nameEn: string | null
  slug: string
  sortOrder: number
  isActive: boolean
  /** Số tài liệu (mọi trạng thái) */
  materialCount: number
}

export interface MaterialCategoryInput {
  name: string
  nameEn: string | null
  sortOrder: number
  isActive: boolean
}

export interface MaterialCategoryRef {
  id: string
  name: string
  nameEn: string | null
  slug: string
}

export interface AdminMaterial {
  id: string
  slug: string
  title: string
  summary: string
  kind: MaterialKind
  coverUrl: string | null
  category: MaterialCategoryRef | null
  access: MaterialAccess
  locked: boolean
  isFeatured: boolean
  viewCount: number
  publishedAt: string | null
  /** Danh sách trả rỗng; chi tiết trả HTML */
  content: string
  fileUrl: string | null
  fileName: string | null
  fileSize: number | null
  externalUrl: string | null
  status: MaterialStatus
  sortOrder: number
  createdBy: { id: string; fullName: string } | null
  createdAt: string
  updatedAt: string
}

export interface MaterialInput {
  title: string
  kind: MaterialKind
  slug?: string | null
  summary: string
  content: string
  fileUrl: string | null
  fileName: string | null
  fileSize: number | null
  externalUrl: string | null
  coverUrl: string | null
  categoryId: string | null
  access: MaterialAccess
  status: MaterialStatus
  isFeatured: boolean
  sortOrder: number
}

export interface MaterialListQuery {
  page: number
  pageSize: number
  search: string
  status: MaterialStatus | ''
  kind: MaterialKind | ''
  access: MaterialAccess | ''
  category: string
}
