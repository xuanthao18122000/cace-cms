import { request } from './client'

export type HomeSectionKey =
  | 'hero'
  | 'caseDemo'
  | 'latestCases'
  | 'latestCompetitions'
  | 'journey'
  | 'reviews'
  | 'mentors'
  | 'pricing'
  | 'marquee'

export interface HomeSection {
  key: HomeSectionKey
  name: string
  /** Section bắt buộc, không tắt được (Mở đầu). */
  locked: boolean
  enabled: boolean
  sortOrder: number
}

export interface HomeMentor {
  id: string
  name: string
  title: string
  organization: string | null
  bio: string | null
  photoUrl: string | null
  sortOrder: number
  isActive: boolean
}
export type HomeMentorInput = Partial<Omit<HomeMentor, 'id'>>

export interface HomeReview {
  id: string
  authorName: string
  authorRole: string | null
  topic: string
  content: string
  avatarUrl: string | null
  isSample: boolean
  sortOrder: number
  isActive: boolean
}
export type HomeReviewInput = Partial<Omit<HomeReview, 'id'>>

/** Trang Home (trang hệ thống): bật tắt / thứ tự section, mentor, review. */
export const homeApi = {
  sections: () => request<HomeSection[]>('/admin/home/sections'),
  saveSections: (sections: Pick<HomeSection, 'key' | 'enabled' | 'sortOrder'>[]) =>
    request<HomeSection[]>('/admin/home/sections', { method: 'PUT', body: { sections } }),
  mentors: () => request<HomeMentor[]>('/admin/home/mentors'),
  createMentor: (input: HomeMentorInput) => request<HomeMentor>('/admin/home/mentors', { method: 'POST', body: input }),
  updateMentor: (id: string, input: HomeMentorInput) => request<HomeMentor>(`/admin/home/mentors/${id}`, { method: 'PATCH', body: input }),
  removeMentor: (id: string) => request<null>(`/admin/home/mentors/${id}`, { method: 'DELETE' }),
  reviews: () => request<HomeReview[]>('/admin/home/reviews'),
  createReview: (input: HomeReviewInput) => request<HomeReview>('/admin/home/reviews', { method: 'POST', body: input }),
  updateReview: (id: string, input: HomeReviewInput) => request<HomeReview>(`/admin/home/reviews/${id}`, { method: 'PATCH', body: input }),
  removeReview: (id: string) => request<null>(`/admin/home/reviews/${id}`, { method: 'DELETE' }),
}
