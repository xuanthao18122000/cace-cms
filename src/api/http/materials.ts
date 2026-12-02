import type { AdminMaterial, MaterialCategory, MaterialCategoryInput, MaterialInput, MaterialListQuery } from '@/types/library'
import { request, requestPaged } from './client'

/** Khoá cache React Query của Kho tài liệu (để riêng, không đụng queryKeys chung) */
export const materialKeys = {
  all: ['admin', 'materials'] as const,
  list: (q: object) => ['admin', 'materials', 'list', q] as const,
  detail: (id: string) => ['admin', 'materials', 'detail', id] as const,
  categories: ['admin', 'material-categories'] as const,
}

export const materialApi = {
  list: (q: MaterialListQuery, signal?: AbortSignal) => requestPaged<AdminMaterial>('/admin/materials', { query: { ...q }, signal }),
  get: (id: string) => request<AdminMaterial>(`/admin/materials/${id}`),
  create: (input: MaterialInput) => request<AdminMaterial>('/admin/materials', { method: 'POST', body: input }),
  update: (id: string, input: Partial<MaterialInput>) => request<AdminMaterial>(`/admin/materials/${id}`, { method: 'PATCH', body: input }),
  remove: (id: string) => request<null>(`/admin/materials/${id}`, { method: 'DELETE' }),
}

export const materialCategoryApi = {
  list: () => request<MaterialCategory[]>('/admin/material-categories'),
  create: (input: MaterialCategoryInput) => request<MaterialCategory>('/admin/material-categories', { method: 'POST', body: input }),
  update: (id: string, input: Partial<MaterialCategoryInput>) =>
    request<MaterialCategory>(`/admin/material-categories/${id}`, { method: 'PATCH', body: input }),
  remove: (id: string) => request<null>(`/admin/material-categories/${id}`, { method: 'DELETE' }),
}
