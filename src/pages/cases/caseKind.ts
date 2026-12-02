import type { CaseMode } from '@/types'

/** Case cá nhân và case nhóm quản lý riêng, trùng hai lựa chọn ở trang Rèn luyện trên web */
export type CaseKind = 'individual' | 'team'

export const CASE_KIND: Record<CaseKind, { path: string; title: string; subtitle: string; add: string; empty: string }> = {
  individual: {
    path: '/cases',
    title: 'Case cá nhân',
    subtitle: 'Đề người học tự chọn ở mục Giải bài cá nhân',
    add: 'Thêm case cá nhân',
    empty: 'Soạn đề đầu tiên cho mục Giải bài cá nhân.',
  },
  team: {
    path: '/team-cases',
    title: 'Case nhóm',
    subtitle: 'Đề hệ thống bốc ngẫu nhiên theo lĩnh vực và độ khó cho các nhóm vừa ghép',
    add: 'Thêm case nhóm',
    empty: 'Soạn đề đầu tiên cho mục Giải bài theo nhóm.',
  },
}

/** Case "cả hai" (dữ liệu cũ) thuộc khu đang mở nó */
export const kindOf = (mode: CaseMode | undefined, opened: CaseKind): CaseKind => (!mode || mode === 'both' ? opened : mode)
