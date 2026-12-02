import { ArrowDownToLine, Bot, BrainCircuit, ClipboardCheck, Scale, Webhook, CreditCard, Gem, History, ReceiptText, LifeBuoy, ChartColumn, FileCheck2, FolderOpen, GitPullRequestArrow, FolderTree, LayoutDashboard, LayoutTemplate, LibraryBig, Lightbulb, Radar, ShieldCheck, Sparkles, Swords, Trophy, UserRoundCheck, Users, UsersRound } from 'lucide-react'
import type { IconType } from '@/components/ui'

export interface NavItem {
  to: string
  label: string
  icon: IconType
  /** Chỉ sáng khi đúng đường dẫn (trang chủ) */
  end?: boolean
}

export interface NavGroup {
  label: string
  /** admin: chỉ vai admin; content: admin hoặc mentor (chưa có RBAC) */
  access?: 'admin' | 'content'
  items: NavItem[]
}

export const NAV_GROUPS: NavGroup[] = [
  { label: 'Tổng quan', items: [{ to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true }] },
  {
    label: 'Nội dung',
    access: 'content',
    items: [
      { to: '/cases', label: 'Case cá nhân', icon: LibraryBig },
      { to: '/team-cases', label: 'Case nhóm', icon: UsersRound },
      { to: '/case-taxonomies', label: 'Danh mục case', icon: FolderTree },
      { to: '/submissions', label: 'Bài nộp', icon: FileCheck2 },
      { to: '/ai-reviews', label: 'Duyệt bài AI', icon: ClipboardCheck },
      { to: '/materials', label: 'Kho tài liệu', icon: FolderOpen },
      { to: '/competitions', label: 'Cuộc thi', icon: Trophy },
      { to: '/competition-suggestions', label: 'Gợi ý cuộc thi', icon: Lightbulb },
      { to: '/team-posts', label: 'Tìm Đồng Gà', icon: UsersRound },
      { to: '/learner-profiles', label: 'Hồ sơ rèn luyện', icon: UserRoundCheck },
      { to: '/skill-overview', label: 'Kỹ năng người học', icon: ChartColumn },
      { to: '/support-reports', label: 'Báo cáo & góp ý', icon: LifeBuoy },
    ],
  },
  {
    label: 'Người dùng',
    access: 'admin',
    items: [
      { to: '/users', label: 'Người dùng', icon: Users },
      { to: '/roles', label: 'Vai trò', icon: ShieldCheck },
      { to: '/plans', label: 'Gói dịch vụ', icon: Gem },
      { to: '/orders', label: 'Đơn hàng', icon: ReceiptText },
      { to: '/bank-transactions', label: 'Giao dịch ngân hàng', icon: ArrowDownToLine },
      { to: '/billing-settings', label: 'Cấu hình thanh toán', icon: CreditCard, end: true },
      { to: '/billing-settings/sepay', label: 'Cổng SePay', icon: Webhook },
      { to: '/waitlist/coach', label: 'Danh sách chờ Coach', icon: Bot },
    ],
  },
  {
    label: 'AI chấm bài',
    access: 'admin',
    items: [
      { to: '/ai-connection', label: 'Kết nối AI', icon: BrainCircuit },
      { to: '/ai-rubrics', label: 'Rubric chấm AI', icon: Scale },
    ],
  },
  {
    label: 'Hệ thống',
    access: 'admin',
    items: [
      { to: '/home-page', label: 'Trang Home', icon: LayoutTemplate },
      { to: '/xp-rules', label: 'Luật điểm XP', icon: Sparkles },
      { to: '/team-match', label: 'Ghép nhóm giải case', icon: Swords },
      { to: '/skills', label: 'Kỹ năng & lộ trình', icon: Radar },
      { to: '/approval-settings', label: 'Cấu hình duyệt', icon: GitPullRequestArrow },
      { to: '/audit-logs', label: 'Lịch sử chỉnh sửa', icon: History },
    ],
  },
]

/** Tiêu đề trên topbar theo đường dẫn */
export function pageTitle(pathname: string): string {
  if (pathname === '/') return 'Dashboard'
  if (pathname === '/users') return 'Người dùng'
  if (pathname.startsWith('/users/')) return 'Chi tiết người dùng'
  if (pathname === '/roles') return 'Vai trò'
  if (pathname === '/plans') return 'Gói dịch vụ'
  if (pathname === '/plans/new') return 'Thêm gói'
  if (pathname.startsWith('/plans/')) return 'Sửa gói'
  if (pathname === '/orders') return 'Đơn hàng'
  if (pathname === '/bank-transactions') return 'Giao dịch ngân hàng'
  if (pathname === '/billing-settings/sepay') return 'Cổng SePay'
  if (pathname === '/billing-settings') return 'Cấu hình thanh toán'
  if (pathname === '/audit-logs') return 'Lịch sử chỉnh sửa'
  if (pathname === '/home-page') return 'Trang Home'
  if (pathname === '/waitlist/coach') return 'Danh sách chờ Coach'
  if (pathname === '/cases') return 'Case cá nhân'
  if (pathname === '/team-cases') return 'Case nhóm'
  if (pathname === '/team-cases/new') return 'Thêm case nhóm'
  if (pathname.startsWith('/team-cases/')) return 'Sửa case nhóm'
  if (pathname === '/cases/new') return 'Thêm case cá nhân'
  if (pathname.startsWith('/cases/')) return 'Sửa case'
  if (pathname === '/case-taxonomies') return 'Danh mục case'
  if (pathname === '/submissions') return 'Bài nộp'
  if (pathname.startsWith('/submissions/')) return 'Chi tiết bài nộp'
  if (pathname === '/competitions') return 'Cuộc thi'
  if (pathname === '/competition-suggestions') return 'Gợi ý cuộc thi'
  if (pathname === '/competitions/new') return 'Thêm cuộc thi'
  if (pathname.startsWith('/competitions/')) return 'Sửa cuộc thi'
  if (pathname === '/team-posts') return 'Tìm Đồng Gà'
  if (pathname === '/approval-settings') return 'Cấu hình duyệt'
  if (pathname.startsWith('/approval-settings/')) return 'Cấu hình duyệt'
  if (pathname === '/skills') return 'Kỹ năng & lộ trình'
  if (pathname === '/xp-rules') return 'Luật điểm XP'
  if (pathname === '/team-match') return 'Ghép nhóm giải case'
  if (pathname === '/learner-profiles') return 'Hồ sơ rèn luyện'
  if (pathname.startsWith('/learner-profiles/')) return 'Chi tiết hồ sơ rèn luyện'
  if (pathname === '/skill-overview') return 'Kỹ năng người học'
  if (pathname === '/support-reports') return 'Báo cáo & góp ý'
  if (pathname === '/ai-reviews') return 'Duyệt bài AI'
  if (pathname === '/materials') return 'Kho tài liệu'
  if (pathname === '/materials/categories') return 'Danh mục tài liệu'
  if (pathname === '/materials/new') return 'Thêm tài liệu'
  if (pathname.startsWith('/materials/')) return 'Sửa tài liệu'
  if (pathname === '/ai-connection') return 'Kết nối AI'
  if (pathname === '/ai-rubrics') return 'Rubric chấm AI'
  if (pathname.startsWith('/ai-rubrics/')) return 'Sửa rubric'
  if (pathname === '/profile') return 'Hồ sơ của tôi'
  return 'Không tìm thấy trang'
}
